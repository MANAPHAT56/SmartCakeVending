import type { CheckoutResult, MobileSessionResponse } from "@/types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

function resolveHttpBase() {
  if (API_BASE) return API_BASE.replace(/\/$/, "");
  return typeof window !== "undefined" ? window.location.origin : "";
}

export function getPaymentWebSocketUrl() {
  const base = resolveHttpBase();
  if (base.startsWith("https://")) {
    return `${base.replace("https://", "wss://")}/api/payments/ws`;
  }
  if (base.startsWith("http://")) {
    return `${base.replace("http://", "ws://")}/api/payments/ws`;
  }
  const protocol =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = typeof window !== "undefined" ? window.location.host : "localhost";
  return `${protocol}//${host}/api/payments/ws`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${resolveHttpBase()}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
    credentials: "include",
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

export function fetchMobileSessionBySecret(secret: string) {
  return request<MobileSessionResponse>(
    `/api/mobile/entry/${encodeURIComponent(secret)}`,
  );
}

export function fetchCurrentMobileSession() {
  return request<MobileSessionResponse>("/api/mobile/sessions/current");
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

export function switchToKiosk(transactionId: number) {
  return request<{ delivered: boolean }>(
    `/api/mobile/${encodeURIComponent(String(transactionId))}/switch-to-kiosk`,
    { method: "POST" },
  );
}

export function switchSessionToKiosk(sessionId: string) {
  return request<{ delivered: boolean }>(
    `/api/mobile/sessions/${encodeURIComponent(sessionId)}/switch-to-kiosk`,
    { method: "POST" },
  );
}

export function cancelSessionKioskSwitch(sessionId: string) {
  return request<{ delivered: boolean }>(
    `/api/mobile/sessions/${encodeURIComponent(sessionId)}/cancel-switch-to-kiosk`,
    { method: "POST" },
  );
}
