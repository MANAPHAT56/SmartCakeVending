import { useMemo, useState, useEffect } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { HeroBanner } from "./HeroBanner";
import { FloatingDecorations } from "./FloatingDecorations";
import { ProductGrid } from "./ProductGrid";
import { ProductDetailModal } from "./ProductDetailModal";
import { QrPaymentModal } from "./QrPaymentModal";
import { RegisterKioskPage } from "./RegisterKioskPage";
import type { KioskProduct } from "@/types/kiosk";
import { useMachineSlots } from "@/hooks/useMachineSlots";
import { usePaymentFlow } from "@/hooks/usePaymentFlow";
import { slotsToKioskProducts } from "@/lib/slots";
import { getMachineId } from "@/lib/device";

function KioskMain({ machineUuid }: { machineUuid: string }) {
  const [selected, setSelected] = useState<KioskProduct | null>(null);
  const { data, loading, error, reload } = useMachineSlots(machineUuid);
  const pay = usePaymentFlow(machineUuid);

  const products = useMemo(
    () => (data ? slotsToKioskProducts(data.slots) : []),
    [data],
  );

  return (
    <main className="kiosk-safe-bottom relative flex h-screen w-screen flex-col overflow-hidden">
      <FloatingDecorations />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-y-6 px-0 pb-2 pt-4">
        <HeroBanner machineName={data?.machine.name} isOnline={data?.machine.is_online} />

        {loading && products.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-10 w-10 animate-spin text-accent" />
            <p className="text-sm font-semibold">กำลังโหลดสินค้า…</p>
          </div>
        ) : error && products.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="text-base font-semibold text-destructive">{error}</p>
            <button
              type="button"
              onClick={() => reload()}
              className="inline-flex items-center gap-2 rounded-2xl bg-card px-5 py-3 text-sm font-bold shadow-[var(--shadow-card)]"
            >
              <RefreshCw size={18} />
              ลองใหม่
            </button>
          </div>
        ) : (
          <ProductGrid products={products} onSelect={setSelected} />
        )}
      </div>

      <footer className="relative z-10 shrink-0 px-8 pb-3 pt-2 text-center text-xs font-medium text-muted-foreground">
        © บ้านกล่องเค้ก · Tap a cake to view details · Need help? Press the assist button
      </footer>

      <ProductDetailModal
        product={selected}
        onClose={() => setSelected(null)}
        onBuy={(p) => {
          setSelected(null);
          pay.start(p);
        }}
      />

      <QrPaymentModal
        product={pay.product}
        state={pay.state}
        checkout={pay.checkout}
        checkoutError={pay.checkoutError}
        connectionError={pay.connectionError}
        onClose={pay.cancel}
        onCancel={pay.cancel}
        onRefresh={pay.refresh}
      />
    </main>
  );
}

export function HomePage() {
  const [machineId, setMachineIdState] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    // Check for registered machine on mount
    const savedId = getMachineId();
    if (savedId) {
      setMachineIdState(savedId);
    }
    setIsInitializing(false);
  }, []);

  if (isInitializing) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!machineId) {
    return <RegisterKioskPage onSuccess={setMachineIdState} />;
  }

  return <KioskMain machineUuid={machineId} />;
}
