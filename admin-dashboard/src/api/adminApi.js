const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    const message = payload.error?.message ?? `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload.data;
}

export function fetchMachines() {
  return request('/api/admin/machines').then((data) => data.machines);
}

export function fetchMachineSlots(machineId) {
  return request(`/api/admin/machines/${machineId}/slots`);
}

export function updateMachineSlot(machineId, slotNumber, body) {
  return request(`/api/admin/machines/${machineId}/slots/${slotNumber}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

// 🟢 [เพิ่มใหม่] ฟังก์ชันสำหรับเปลี่ยนสถานะตู้ ACTIVE / INACTIVE
export function updateMachineStatusApi(machineId, status) {
  return request(`/api/admin/machines/${machineId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export function createUploadPresign(fileName, contentType) {
  return request('/api/admin/uploads/presign', {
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