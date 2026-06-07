import { useEffect, useMemo, useState } from "react";
import { HeroBanner } from "./HeroBanner";
import { FloatingDecorations } from "./FloatingDecorations";
import { ProductGrid } from "./ProductGrid";
import { ProductDetailModal } from "./ProductDetailModal";
import { QrPaymentModal } from "./QrPaymentModal";
import { MobileOrderModal } from "./MobileOrderModal";
import { RegisterKioskPage } from "./RegisterKioskPage";
import { products as fallbackProducts, type Product } from "@/data/products";
import { useMachineSlots } from "@/hooks/useMachineSlots";
import { usePaymentFlow } from "@/hooks/usePaymentFlow";
import { getKioskSecret, getMachineId } from "@/lib/device";
import { slotsToKioskProducts } from "@/lib/slots";
import { kioskLogin } from "@/lib/api/client";

const envMachineUuid = import.meta.env.VITE_MACHINE_UUID?.trim() || null;

export function HomePage() {
  const [selected, setSelected] = useState<Product | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [registeredMachineUuid] = useState(() => getMachineId());
  const [storedKioskSecret] = useState(() => getKioskSecret());
  const [authState, setAuthState] = useState<"checking" | "ready" | "register">("checking");
  const [authError, setAuthError] = useState<string | null>(null);
  const machineUuid = envMachineUuid ?? registeredMachineUuid;
  const activeMachineUuid = authState === "ready" ? machineUuid : null;
  const slots = useMachineSlots(activeMachineUuid);
  const pay = usePaymentFlow(activeMachineUuid);

  const products = useMemo<Product[]>(() => {
    if (!slots.data?.slots.length) return fallbackProducts;
    return slotsToKioskProducts(slots.data.slots);
  }, [slots.data]);

  const mobileProduct = products.find((p) => p.available) ?? null;

  useEffect(() => {
    let cancelled = false;

    async function login() {
      if (!machineUuid || !storedKioskSecret) {
        setAuthState("register");
        return;
      }

      try {
        setAuthError(null);
        await kioskLogin(machineUuid, storedKioskSecret);
        if (!cancelled) setAuthState("ready");
      } catch (err) {
        if (!cancelled) {
          setAuthError(err instanceof Error ? err.message : "เข้าสู่ระบบตู้ไม่สำเร็จ");
          setAuthState("register");
        }
      }
    }

    void login();
    return () => {
      cancelled = true;
    };
  }, [machineUuid, storedKioskSecret]);

  if (authState === "checking") {
    return (
      <main className="flex h-screen w-screen items-center justify-center bg-background text-lg font-bold text-foreground">
        กำลังตรวจสอบการลงทะเบียนตู้...
      </main>
    );
  }

  if (authState === "register") {
    return (
      <RegisterKioskPage
        machineUuid={machineUuid}
        onSuccess={() => window.location.reload()}
      />
    );
  }

  return (
    <main className="relative flex h-screen w-screen flex-col overflow-hidden">
      <FloatingDecorations />
      <HeroBanner onMobileOrder={() => setMobileOpen(true)} />
      <ProductGrid products={products} onSelect={setSelected} />

      <footer className="shrink-0 px-8 pb-3 pt-1 text-center text-xs font-medium text-muted-foreground">
        {authError
          ? `สถานะการลงทะเบียน: ${authError}`
          : slots.error
            ? `ซิงก์สต็อกไม่สำเร็จ: ${slots.error}`
            : "แตะสินค้าเพื่อดูรายละเอียด"}
        {" · "}
        {machineUuid ? "ตู้พร้อมใช้งาน" : "ยังไม่ได้เลือกตู้"}
      </footer>

      <ProductDetailModal
        product={selected}
        onClose={() => setSelected(null)}
        onBuy={(p) => {
          setSelected(null);
          void pay.start(p);
        }}
      />

      <MobileOrderModal
        open={mobileOpen}
        machineUuid={machineUuid}
        product={mobileProduct}
        onClose={() => setMobileOpen(false)}
        onPayAtKiosk={(product, checkout) => {
          setMobileOpen(false);
          pay.startFromCheckout(product, checkout);
        }}
        onMobilePaid={(product, checkout) => {
          setMobileOpen(false);
          pay.startFromCheckout(product, checkout);
          pay.simulatePaid();
        }}
      />

      <QrPaymentModal
        product={pay.product}
        checkout={pay.checkout}
        state={pay.state}
        starting={pay.starting}
        error={pay.error}
        connectionError={pay.connectionError}
        onClose={pay.cancel}
        onCancel={pay.cancel}
        onRefresh={pay.refresh}
      />
    </main>
  );
}
