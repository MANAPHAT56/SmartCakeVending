import { useState } from "react";
import { setMachineId } from "../lib/device";

type RegistrationState = "idle" | "verifying" | "success" | "error";

export function useDeviceRegistration() {
  const [state, setState] = useState<RegistrationState>("idle");
  const [error, setError] = useState<string | null>(null);

  const register = async (token: string, onSuccess: (machineId: string) => void) => {
    setState("verifying");
    setError(null);

    // Mock API call to verify the token and get the machine ID
    try {
      // Simulate network latency (2 seconds)
      await new Promise((resolve) => setTimeout(resolve, 2000));

      if (!token.trim()) {
        throw new Error("กรุณากรอก Token หรือสแกน QR Code");
      }

      // In a real scenario, this would be returned by the backend after Admin confirmation.
      // For now, we simulate success and use the token as the machine UUID (or a mock UUID).
      const simulatedMachineId = token.startsWith("MOCK-") ? token : `machine-${Date.now()}`;
      
      setMachineId(simulatedMachineId);
      setState("success");
      onSuccess(simulatedMachineId);
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "การลงทะเบียนล้มเหลว");
    }
  };

  return { state, error, register };
}
