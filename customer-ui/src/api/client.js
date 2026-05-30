const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

function resolveHttpBase() {
  if (API_BASE) {
    return API_BASE.replace(/\/$/, '');
  }
  return window.location.origin;
}

export function getPaymentWebSocketUrl() {
  const base = resolveHttpBase();
  if (base.startsWith('https://')) {
    return `${base.replace('https://', 'wss://')}/api/payments/ws`;
  }
  if (base.startsWith('http://')) {
    return `${base.replace('http://', 'ws://')}/api/payments/ws`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/api/payments/ws`;
}

async function request(path, options = {}) {  const response = await fetch(`${resolveHttpBase()}${path}`, {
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
