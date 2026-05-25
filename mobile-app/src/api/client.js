import Constants from 'expo-constants';

const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  Constants.expoConfig?.extra?.apiBaseUrl ??
  'http://localhost:3000';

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
    const error = new Error(message);
    error.code = payload.error?.code;
    error.status = response.status;
    throw error;
  }

  return payload.data;
}

export function getApiBaseUrl() {
  return API_BASE.replace(/\/$/, '');
}

/** WebSocket URL for payment updates pushed after Stripe webhooks. */
export function getPaymentWebSocketUrl() {
  const base = getApiBaseUrl();
  if (base.startsWith('https://')) {
    return `${base.replace('https://', 'wss://')}/api/payments/ws`;
  }
  if (base.startsWith('http://')) {
    return `${base.replace('http://', 'ws://')}/api/payments/ws`;
  }
  return `ws://${base}/api/payments/ws`;
}

export function fetchMachines() {
  return request('/api/machines');
}

export function fetchMachineSlots(machineId) {
  return request(`/api/machines/${machineId}/slots`);
}

export function createCheckout(machineId, slotNumber) {
  return request('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({
      machine_id: machineId,
      slot_number: slotNumber,
    }),
  });
}
