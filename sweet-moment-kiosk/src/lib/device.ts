const MACHINE_ID_KEY = "kiosk_machine_id";

export function getMachineId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(MACHINE_ID_KEY);
}

export function setMachineId(id: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(MACHINE_ID_KEY, id);
}

export function clearMachineId(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(MACHINE_ID_KEY);
}
