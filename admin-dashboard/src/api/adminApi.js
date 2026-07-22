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

export function fetchMachines(params = null) {
  const q = new URLSearchParams();
  if (!params) q.set('limit', '100');
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '' && value !== 'ALL') {
        q.set(key, String(value));
      }
    }
  }
  const query = q.toString();
  return apiFetch(`/api/admin/machines${query ? `?${query}` : ''}`).then((data) => {
    if (params) return data;
    return data.machines ?? data.data ?? [];
  });
}

function machinePath(machineRef) {
  return encodeURIComponent(String(machineRef));
}

export function fetchMachineSlots(machineUuid) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}/slots`);
}

export function fetchAdminProductOptions(search = '', limit = 20) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (search?.trim()) params.set('search', search.trim());
  return apiFetch(`/api/admin/products?${params.toString()}`).then((data) => data.data ?? data.products ?? []);
}

export function fetchMachine(machineUuid, { includeDeleted = false } = {}) {
  const params = new URLSearchParams();
  if (includeDeleted) params.set('include_deleted', 'true');
  const query = params.toString();
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}${query ? `?${query}` : ''}`)
    .then((data) => data.machine ?? data);
}

export function createMachine(body) {
  return apiFetch('/api/admin/machines', {
    method: 'POST',
    body: JSON.stringify(body),
  }).then((data) => data.machine ?? data);
}

export function updateMachine(machineUuid, body) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  }).then((data) => data.machine ?? data);
}

export function deleteMachine(machineUuid) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}`, {
    method: 'DELETE',
  }).then((data) => data.machine ?? data);
}

export function restoreMachine(machineUuid) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}/restore`, {
    method: 'POST',
  }).then((data) => data.machine ?? data);
}

export function updateMachineSlot(machineUuid, slotNumber, body) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}/slots/${slotNumber}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function updateMachineStatusApi(machineUuid, status) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export function openSlotApi(machineUuid, slotNumber) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}/open-slot`, {
    method: 'POST',
    body: JSON.stringify({
      slot: slotNumber,
      request_id: crypto.randomUUID(),
    }),
  });
}

export function openSlotsApi(machineUuid, slotNumbers) {
  return apiFetch(`/api/admin/machines/${machinePath(machineUuid)}/open-slots`, {
    method: 'POST',
    body: JSON.stringify({
      slots: slotNumbers,
      request_id: crypto.randomUUID(),
    }),
  });
}


export function fetchRegistrationCodes({ status = '', page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.set('status', status);
  params.set('page', page);
  params.set('limit', limit);
  return apiFetch(`/api/admin/registration-codes?${params.toString()}`);
}


export function createRegistrationCode() {
  return apiFetch('/api/admin/registration-codes', { method: 'POST' })
    .then((data) => data.code ?? data);
}

export function deleteRegistrationCode(id) {
  return apiFetch(`/api/admin/registration-codes/${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  });
}

export function fetchRegistrationRequests(status = '') {
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.set('status', status);
  return apiFetch(`/api/admin/registration-requests${params.toString() ? `?${params.toString()}` : ''}`)
    .then((data) => data.data ?? []);
}

export function approveRegistrationRequest(id) {
  return apiFetch(`/api/admin/registration-requests/${encodeURIComponent(String(id))}/approve`, {
    method: 'POST',
  }).then((data) => data.request ?? data);
}

export function rejectRegistrationRequest(id) {
  return apiFetch(`/api/admin/registration-requests/${encodeURIComponent(String(id))}/reject`, {
    method: 'POST',
  }).then((data) => data.request ?? data);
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
 *   machineUuid?: string,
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

  const machineRef = filters.machineUuid ?? filters.machineId;
  if (machineRef !== undefined && machineRef !== '') {
    params.set('machine_id', String(machineRef));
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

export function downloadStripePayoutReport() {
  const token = document.cookie
    .split('; ')
    .find((row) => row.startsWith('authToken='))
    ?.split('=')[1];

  const url = `${API_BASE}/api/admin/reports/stripe-payouts/download`;
  return fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}` // Or rely on cookie if backend is configured for it
    },
    credentials: 'include'
  });
}

export function fetchStripePayoutsReport() {
  return apiFetch('/api/admin/reports/stripe-payouts/view');
}

// ─────────────────────────────────────────────
// 5. Notifications
// ─────────────────────────────────────────────

/**
 * GET /api/admin/notifications
 * @param {{
 *   type?: 'OUT_OF_STOCK' | 'ERROR',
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
 *   machineUuid?: string,
 *   machineId?: number | string,
 * }} params
 */
export function fetchAdminLogs({ page = 1, limit = 50, action, machineUuid, machineId } = {}) {
  const params = new URLSearchParams();

  params.set('page',  String(page));
  params.set('limit', String(limit));

  if (action) params.set('action', action);
  const machineRef = machineUuid ?? machineId;
  if (machineRef) params.set('machine_id', String(machineRef));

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
export function fetchProducts(
  page = 1,
  limit = 9,
  search = '',
  includeDeleted = false,
  { sortBy, sortOrder } = {},
) {
  const params = new URLSearchParams();
  params.set('page',  String(page));
  params.set('limit', String(limit));
  if (search) params.set('search', search);
  if (includeDeleted) params.set('include_deleted', 'true');
  if (sortBy) params.set('sort_by', sortBy);
  if (sortOrder) params.set('sort_order', sortOrder);

  return apiFetch(`/api/products?${params.toString()}`);
}

export function fetchTopProducts(limit = 10) {
  return apiFetch(`/api/analytics/top-products?limit=${limit}`);
}

export function fetchRevenueAnalytics(params = {}) {
  const q = new URLSearchParams();
  if (params.startDate) q.set('start_date', params.startDate);
  if (params.endDate) q.set('end_date', params.endDate);
  if (params.groupBy) q.set('group_by', params.groupBy);
  return apiFetch(`/api/analytics/revenue?${q.toString()}`);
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
