import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShoppingBag, Clock, AlignLeft } from "lucide-react";
import type { KioskProduct } from "@/types/kiosk";
import { ProductImage } from "./ProductImage";

type Props = {
  product: KioskProduct | null;
  onClose: () => void;
  onBuy: (p: KioskProduct) => void;
};

export function ProductDetailModal({ product, onClose, onBuy }: Props) {
  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-md"
          style={{ background: "color-mix(in oklab, var(--accent) 25%, transparent)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }}
            className="relative grid h-[85%] w-[85%] grid-cols-[1.1fr_1fr] overflow-hidden rounded-[2rem] bg-card shadow-[var(--shadow-glow)]"
          >
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute right-5 top-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-card text-foreground shadow-[var(--shadow-card)] transition hover:bg-secondary active:scale-95"
            >
              <X size={28} strokeWidth={2.5} />
            </button>

            <div className="relative min-h-0 overflow-hidden">
              <ProductImage src={product.imageUrl} alt={product.name} className="h-full min-h-[280px] w-full" />
              <span className="absolute left-5 top-5 z-10 rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-accent-foreground shadow-lg">
                Slot #{product.slotNumber}
              </span>
            </div>

            <div className="flex min-h-0 flex-col gap-4 p-7">
              <div className="min-h-0 flex-1 overflow-y-auto pr-2 scrollbar-hide">
                <p className="text-sm font-semibold uppercase tracking-wider text-accent">
                  บ้านกล่องเค้ก · Premium
                </p>
                <h2 className="mt-1 font-display text-3xl text-foreground">{product.name}</h2>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-accent">฿{product.price}</span>
                  <span className="text-sm font-medium text-muted-foreground">per piece</span>
                </div>

                <div className="mt-5 rounded-2xl bg-blush/50 p-4">
                  <div className="flex items-center gap-2">
                    <AlignLeft size={18} className="text-accent" />
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Description
                    </p>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-foreground/85">
                    {product.description || "ไม่มีรายละเอียดเพิ่มเติมสำหรับสินค้านี้"}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2.5">
                  <InfoRow
                    icon={<Clock size={18} />}
                    label="Stock"
                    value={
                      product.available
                        ? `${product.stockQuantity} available in slot ${product.slotNumber}`
                        : "Out of stock"
                    }
                  />
                </div>

                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-success/15 px-3 py-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${product.available ? "bg-success" : "bg-destructive"}`}
                  />
                  <span
                    className={`text-sm font-semibold ${product.available ? "text-success" : "text-destructive"}`}
                  >
                    {product.available ? "Available now" : "Sold out"}
                  </span>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={!product.available}
                onClick={() => onBuy(product)}
                className="flex h-[72px] w-full shrink-0 items-center justify-center gap-3 rounded-2xl bg-gradient-primary text-lg font-bold text-primary-foreground shadow-[var(--shadow-glow)] transition disabled:opacity-50"
              >
                <ShoppingBag size={24} />
                ซื้อสินค้า · Buy ฿{product.price}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-blush/60 p-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-card text-accent">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}
