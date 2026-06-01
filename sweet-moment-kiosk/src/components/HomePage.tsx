import { useState } from "react";
import { HeroBanner } from "./HeroBanner";
import { FloatingDecorations } from "./FloatingDecorations";
import { ProductGrid } from "./ProductGrid";
import { ProductDetailModal } from "./ProductDetailModal";
import { QrPaymentModal } from "./QrPaymentModal";
import { products, type Product } from "@/data/products";
import { usePaymentFlow } from "@/hooks/usePaymentFlow";

export function HomePage() {
  const [selected, setSelected] = useState<Product | null>(null);
  const pay = usePaymentFlow();

  return (
    <main className="relative flex h-screen w-screen flex-col overflow-hidden">
      <FloatingDecorations />
      <HeroBanner />
      <ProductGrid products={products} onSelect={setSelected} />

      <footer className="px-8 py-2 text-center text-xs font-medium text-muted-foreground">
        © Cake Bin · Tap a cake to view details · Need help? Press the assist button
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
        onClose={pay.cancel}
        onCancel={pay.cancel}
        onRefresh={pay.refresh}
        onSimulatePaid={pay.simulatePaid}
      />
    </main>
  );
}
