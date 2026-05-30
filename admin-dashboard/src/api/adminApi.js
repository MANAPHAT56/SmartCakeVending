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

  // 💡 แก้ไขตรงนี้: ถ้า API ตอบกลับมาโดยมีตัวแปร meta อยู่ด้วย ให้ส่งกลับไปทั้งก้อน
  if (payload.meta !== undefined) {
    return payload; // จะได้ทั้ง { success, data, meta }
  }

  // ถ้าไม่มี meta ก็ดึงเฉพาะ data กลับไปตามเดิม (เพื่อไม่ให้กระทบระบบอื่น)
  return payload.data !== undefined ? payload.data : payload;
}
export async function apiFetch(endpoint, options = {}) {
  const fetchOnce = () => fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache, no-store',
      'Pragma': 'no-cache',
      ...options.headers,
    },
    cache: 'no-store',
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
// 2. Machines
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

// ─────────────────────────────────────────────
// 3. Uploads
// ─────────────────────────────────────────────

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
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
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

// ─────────────────────────────────────────────
// 4. Transactions
// ─────────────────────────────────────────────

export function getTransactionStatus(transactionId) {
  return apiFetch(`/api/transactions/${transactionId}`);
}

/**
 * @param {number} page
 * @param {number} limit
 * @param {{
 *   paymentStatus?: string,
 *   machineId?: string | number,
 *   startDate?: string,
 *   endDate?: string,
 *   minAmount?: number,
 *   maxAmount?: number,
 *   slotNumber?: number,
 *   productId?: number,
 * }} filters
 */
export function getTransactions(page = 1, limit = 15, filters = {}) {
  const params = new URLSearchParams();

  params.set('page',  String(page));
  params.set('limit', String(limit));

  if (filters.paymentStatus) params.set('payment_status', filters.paymentStatus);

  if (filters.machineId !== undefined && filters.machineId !== '') {
    const mid = Number.parseInt(filters.machineId, 10);
    if (!Number.isNaN(mid)) params.set('machine_id', String(mid));
  }

  if (filters.startDate) params.set('start_date', filters.startDate);
  if (filters.endDate)   params.set('end_date',   filters.endDate);

  if (filters.slotNumber !== undefined && filters.slotNumber !== '') {
    const slot = Number.parseInt(filters.slotNumber, 10);
    if (!Number.isNaN(slot)) params.set('slot_number', String(slot));
  }

  if (filters.productId !== undefined && filters.productId !== '') {
    const pid = Number.parseInt(filters.productId, 10);
    if (!Number.isNaN(pid)) params.set('product_id', String(pid));
  }

  if (filters.minAmount !== undefined && filters.minAmount !== '')
    params.set('min_amount', String(filters.minAmount));
  if (filters.maxAmount !== undefined && filters.maxAmount !== '')
    params.set('max_amount', String(filters.maxAmount));

  return apiFetch(`/api/transactions?${params.toString()}`);
}

// ─────────────────────────────────────────────
// 5. Notifications
// ─────────────────────────────────────────────

/**
 * GET /api/admin/notifications
 * @param {{
 *   type?: 'OUT_OF_STOCK' | 'DOOR_OPEN' | 'ERROR',
 *   unreadOnly?: boolean,
 *   includeResolved?: boolean,
 * }} filters
 */
export function fetchNotifications({ type, unreadOnly, includeResolved, searchQuery, page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams();
  params.set('page',  String(page));
  params.set('limit', String(limit));
  if (type && type !== 'ALL')  params.set('type',            type);
  if (unreadOnly)              params.set('unreadOnly',       'true');
  if (includeResolved)         params.set('includeResolved',  'true');
  if (searchQuery?.trim())     params.set('search',           searchQuery.trim());
  return apiFetch(`/api/notifications?${params.toString()}`);
}
export function fetchNotification(id) {
  return apiFetch(`/api/notifications/${id}`);
}

export function markNotificationRead(id) {
  return apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
}

/**
 * @param {string} [type]
 */
export function markAllNotificationsRead(type) {
  const params = new URLSearchParams();
  if (type && type !== 'ALL') params.set('type', type);
  return apiFetch(`/api/notifications/read-all?${params.toString()}`, { method: 'PATCH' });
}

export function resolveNotification(id) {
  return apiFetch(`/api/notifications/${id}/resolve`, { method: 'PATCH' });
}

// ─────────────────────────────────────────────
// 6. Admin Logs
// ─────────────────────────────────────────────

/**
 * @param {{
 *   page?: number,
 *   limit?: number,
 *   action?: string,
 *   machineId?: number | string,
 * }} params
 */
export function fetchAdminLogs({ page = 1, limit = 50, action, machineId } = {}) {
  const params = new URLSearchParams();

  params.set('page',  String(page));
  params.set('limit', String(limit));

  if (action)    params.set('action',    action);
  if (machineId) params.set('machineId', String(machineId));

  return apiFetch(`/api/admin/logs?${params.toString()}`);
}

// ─────────────────────────────────────────────
// 7. Products
// ─────────────────────────────────────────────

/**
 * GET /api/products
 * @param {number} page
 * @param {number} limit
 * @param {string} search
 * @param {boolean} includeDeleted - true = ดึงสินค้าที่ถูกลบมาด้วย (สำหรับ restore)
 */
export function fetchProducts(page = 1, limit = 9, search = '', includeDeleted = false) {
  const params = new URLSearchParams();
  params.set('page',  String(page));
  params.set('limit', String(limit));
  if (search)          params.set('search',          search);
  if (includeDeleted)  params.set('include_deleted',  'true');

  return apiFetch(`/api/products?${params.toString()}`);
}

/**
 * GET /api/products/:id
 */
export function fetchProductById(id) {
  return apiFetch(`/api/products/${id}`);
}

/**
 * POST /api/products
 */
export function createProduct(data) {
  return apiFetch('/api/products', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * PUT /api/products/:id
 */
export function updateProduct(id, data) {
  return apiFetch(`/api/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * DELETE /api/products/:id  (soft delete)
 */
export function deleteProduct(id) {
  return apiFetch(`/api/products/${id}`, {
    method: 'DELETE',
  });
}

/**
 * PATCH /api/products/:id/restore
 */
export function restoreProduct(id) {
  return apiFetch(`/api/products/${id}/restore`, {
    method: 'PATCH',
  });
}