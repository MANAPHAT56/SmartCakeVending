import type { CheckoutResult, MobileSessionResponse } from "@/types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

function resolveHttpBase() {
  if (API_BASE) return API_BASE.replace(/\/$/, "");
  return typeof window !== "undefined" ? window.location.origin : "";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${resolveHttpBase()}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    const message = payload.error?.message ?? payload.message ?? `Request failed (${response.status})`;
    const error = new Error(message) as Error & { status?: number; code?: string };
    error.status = response.status;
    error.code = payload.error?.code;
    throw error;
  }

  return payload.data as T;
}

export function fetchMobileSession(transactionId: number) {
  return request<MobileSessionResponse>(
    `/api/mobile/${encodeURIComponent(String(transactionId))}/session`,
  );
}

export function createMobileCheckout(machineUuid: string, slotNumber: number) {
  return request<CheckoutResult>("/api/mobile", {
    method: "POST",
    body: JSON.stringify({
      machine_uuid: machineUuid,
      slot_number: slotNumber,
    }),
  });
}

export function payMobileSuccess(transactionId: number) {
  return request<unknown>(`/api/mobile/${encodeURIComponent(String(transactionId))}/pay-success`, {
    method: "POST",
  });
}

export function switchToKiosk(transactionId: number) {
  return request<{ delivered: boolean }>(
    `/api/mobile/${encodeURIComponent(String(transactionId))}/switch-to-kiosk`,
    { method: "POST" },
  );
}
