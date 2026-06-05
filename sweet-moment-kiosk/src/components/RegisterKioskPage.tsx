import { useState } from "react";
import { Loader2, QrCode, MonitorSmartphone, KeySquare } from "lucide-react";
import { useDeviceRegistration } from "../hooks/useDeviceRegistration";
import { FloatingDecorations } from "./FloatingDecorations";

interface RegisterKioskPageProps {
  onSuccess: (machineId: string) => void;
}

export function RegisterKioskPage({ onSuccess }: RegisterKioskPageProps) {
  const [token, setToken] = useState("");
  const { state, error, register } = useDeviceRegistration();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    register(token, onSuccess);
  };

  return (
    <main className="kiosk-safe-bottom relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-background">
      <FloatingDecorations />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-6 rounded-3xl bg-card/95 p-10 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
            <MonitorSmartphone className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            กรุณาลงทะเบียนตู้
          </h1>
          <p className="text-sm text-muted-foreground">
            ตู้นี้ยังไม่ได้ถูกผูกกับระบบหลังบ้าน
            กรุณาใส่ Token หรือสแกน QR Code จากระบบ Admin
          </p>
        </div>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-5 mt-4">
          {error && (
            <div className="rounded-xl bg-destructive/10 p-4 text-center text-sm font-semibold text-destructive">
              {error}
            </div>
          )}

          <div className="relative flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-border p-8">
            <QrCode className="h-24 w-24 text-muted-foreground opacity-50" />
            <p className="text-xs font-medium text-muted-foreground">
              สแกน QR Code (Mockup)
            </p>
          </div>

          <div className="flex items-center gap-3 w-full">
            <div className="h-px flex-1 bg-border"></div>
            <span className="text-xs font-semibold text-muted-foreground">หรือ</span>
            <div className="h-px flex-1 bg-border"></div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">
              ระบุ Token แบบกำหนดเอง
            </label>
            <div className="relative">
              <KeySquare className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="กรอก Token ของตู้"
                className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-sm font-medium transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={state === "verifying" || state === "success"}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!token.trim() || state === "verifying" || state === "success"}
            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-md transition-all hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
          >
            {state === "verifying" ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                กำลังรอการยืนยันจากระบบหลังบ้าน...
              </>
            ) : state === "success" ? (
              "ลงทะเบียนสำเร็จ!"
            ) : (
              "ยืนยัน Token"
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
