// api/adminApi.js — ไม่เปลี่ยนแปลง
import { triggerGlobalLogout } from '../AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

let isRefreshing = false;
let refreshPromise = null;

// ─────────────────────────────────────────────
// 1. Core Fetch & Auth Logic
// ─────────────────────────────────────────────

async function tryRefresh() {
  if (isRefreshing) return refreshPromise;
  isRefreshing = true;
  refreshPromise = fetch(`${API_BASE}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
    .then(res => res.ok)
    .catch(() => false)
    .finally(() => { isRefreshing = false; });

  return refreshPromise;
}

async function handleResponse(res, retryFn = null) {
  if (res.status === 401) {
    if (retryFn) {
      const refreshed = await tryRefresh();
      if (refreshed) return retryFn();
    }
    triggerGlobalLogout();
    throw new Error('SESSION_EXPIRED');
  }

  let payload = {};
  try { payload = await res.json(); } catch (_) {}

  if (!res.ok || payload.success === false) {
    throw new Error(payload.message || payload.error?.message || payload.error || `Error ${res.status}`);
  }

  return payload.data !== undefined ? payload.data : payload;
}

export async function apiFetch(endpoint, options = {}) {
  const fetchOnce = () => fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include',
    ...options,
  });

  const res = await fetchOnce();

  return handleResponse(res, async () => {
    const retried = await fetchOnce();
    return handleResponse(retried);
  });
}

// ─────────────────────────────────────────────
// 2. Specific API Endpoints
// ─────────────────────────────────────────────

export function fetchMachines() {
  return apiFetch('/api/admin/machines').then((data) => data.machines);
}

export function fetchMachineSlots(machineId) {
  return apiFetch(`/api/admin/machines/${machineId}/slots`);
}

export function updateMachineSlot(machineId, slotNumber, body) {
  return apiFetch(`/api/admin/machines/${machineId}/slots/${slotNumber}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function updateMachineStatusApi(machineId, status) {
  return apiFetch(`/api/admin/machines/${machineId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export function openSlotApi(machineId, slotNumber) {
  return apiFetch(`/api/admin/machines/${machineId}/open-slot`, {
    method: 'POST',
    body: JSON.stringify({
      slot: slotNumber,
      request_id: crypto.randomUUID(),
    }),
  });
}

export function createUploadPresign(fileName, contentType) {
  return apiFetch('/api/admin/uploads/presign', {
    method: 'POST',
    body: JSON.stringify({
      file_name: fileName,
      content_type: contentType,
    }),
  });
}

export async function uploadFileToS3(file) {
  const presign = await createUploadPresign(file.name, file.type || 'application/octet-stream');

  const uploadResponse = await fetch(presign.upload_url, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });

  if (!uploadResponse.ok) {
    const hint = uploadResponse.status === 403
      ? ' Check the S3 bucket CORS policy allows PUT from this admin dashboard origin.'
      : '';
    throw new Error(`S3 upload failed (${uploadResponse.status}).${hint}`);
  }

  return presign.public_url;
}