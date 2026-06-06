import { useMemo, useState } from "react";
import { HeroBanner } from "./HeroBanner";
import { FloatingDecorations } from "./FloatingDecorations";
import { ProductGrid } from "./ProductGrid";
import { ProductDetailModal } from "./ProductDetailModal";
import { QrPaymentModal } from "./QrPaymentModal";
import { MobileOrderModal } from "./MobileOrderModal";
import { products as fallbackProducts, type Product } from "@/data/products";
import { useMachineSlots } from "@/hooks/useMachineSlots";
import { usePaymentFlow } from "@/hooks/usePaymentFlow";
import { getMachineId } from "@/lib/device";
import { slotsToKioskProducts } from "@/lib/slots";

const envMachineUuid = import.meta.env.VITE_MACHINE_UUID?.trim() || null;

export function HomePage() {
  const [selected, setSelected] = useState<Product | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [registeredMachineUuid] = useState(() => getMachineId());
  const machineUuid = envMachineUuid ?? registeredMachineUuid;
  const slots = useMachineSlots(machineUuid);
  const pay = usePaymentFlow(machineUuid);

  const products = useMemo<Product[]>(() => {
    if (!slots.data?.slots.length) return fallbackProducts;
    return slotsToKioskProducts(slots.data.slots);
  }, [slots.data]);

  const mobileProduct = products.find((p) => p.available) ?? null;

  return (
    <main className="relative flex h-screen w-screen flex-col overflow-hidden">
      <FloatingDecorations />
      <HeroBanner onMobileOrder={() => setMobileOpen(true)} />
      <ProductGrid products={products} onSelect={setSelected} />

      <footer className="px-8 py-2 text-center text-xs font-medium text-muted-foreground">
        {slots.error ? `Stock sync error: ${slots.error}` : "Tap a cake to view details"}
        {" · "}
        {machineUuid ? "Kiosk connected" : "Missing machine UUID"}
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
        onSimulatePaid={pay.simulatePaid}
      />
    </main>
  );
}
