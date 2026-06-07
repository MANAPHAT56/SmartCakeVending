import { useState } from "react";
import { Loader2, MonitorSmartphone, KeySquare } from "lucide-react";
import { useDeviceRegistration } from "../hooks/useDeviceRegistration";
import { FloatingDecorations } from "./FloatingDecorations";

interface RegisterKioskPageProps {
  machineUuid: string | null;
  onSuccess: (machineId: string) => void;
}

export function RegisterKioskPage({ machineUuid, onSuccess }: RegisterKioskPageProps) {
  const [code, setCode] = useState("");
  const { state, error, requestId, register } = useDeviceRegistration(machineUuid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void register(code, onSuccess);
  };

  return (
    <main className="kiosk-safe-bottom relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-background">
      <FloatingDecorations />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-6 rounded-3xl bg-card/95 p-10 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MonitorSmartphone className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            ลงทะเบียนตู้
          </h1>
          <p className="text-sm text-muted-foreground">
            ตู้นี้ยังไม่ได้ลงทะเบียน กรุณากรอก Registration Code จากระบบ Admin
          </p>
          {machineUuid && (
            <p className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
              Machine UUID: {machineUuid}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex w-full flex-col gap-5">
          {error && (
            <div className="rounded-xl bg-destructive/10 p-4 text-center text-sm font-semibold text-destructive">
              {error}
            </div>
          )}

          {state === "pending" && (
            <div className="rounded-xl bg-primary/10 p-4 text-center text-sm font-semibold text-primary">
              ส่งคำขอแล้ว รอ Admin อนุมัติ{requestId ? ` #${requestId}` : ""}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">
              Registration Code
            </label>
            <div className="relative">
              <KeySquare className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABCD-1234"
                className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-center text-2xl font-bold tracking-widest transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={state === "verifying" || state === "pending" || state === "success"}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!code.trim() || state === "verifying" || state === "pending" || state === "success"}
            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-md transition-all hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
          >
            {state === "verifying" ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                กำลังส่งคำขอ...
              </>
            ) : state === "success" ? (
              "ลงทะเบียนสำเร็จ"
            ) : state === "pending" ? (
              "รอการอนุมัติ"
            ) : (
              "ส่งคำขอลงทะเบียน"
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
