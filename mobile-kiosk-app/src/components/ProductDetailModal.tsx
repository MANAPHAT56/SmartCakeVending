import { AnimatePresence, motion } from "framer-motion";
import { X, ShoppingBag, Package } from "lucide-react";
import { useEffect } from "react";
import type { ApiSlot } from "@/types/api";
import { th } from "@/i18n/th";

type Props = {
  slot: ApiSlot | null;
  onClose: () => void;
  onBuy: () => void;
};

export function ProductDetailModal({ slot, onClose, onBuy }: Props) {
  useEffect(() => {
    if (!slot) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [onClose, slot]);

  const product = slot?.product;
  const out = !slot || slot.stock_quantity <= 0;

  return (
    <AnimatePresence>
      {slot && product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ scale: 0.92, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 30, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border-4 border-secondary bg-card shadow-bubble"
          >
            <div className="relative">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="grid aspect-[4/3] w-full place-items-center bg-secondary text-accent">
                  <Package size={48} />
                </div>
              )}
              <button
                onClick={onClose}
                aria-label={th.close}
                className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-card/90 text-foreground backdrop-blur hover:bg-card"
              >
                <X className="size-5" />
              </button>
              <span className="absolute left-3 top-3 sticker-chip">
                {th.slot(slot.slot_number)}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-accent">
                {th.productDetail}
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold">{product.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                {product.description?.trim() || th.defaultDescription}
              </p>

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="font-display text-3xl font-bold text-accent">฿{product.price}</p>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                    out
                      ? "border-destructive/30 bg-destructive/10 text-destructive"
                      : "border-success/30 bg-success/10 text-success"
                  }`}
                >
                  <Package className="size-3.5" />
                  {out ? th.soldOut : th.slotLeft(slot.stock_quantity)}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  onClick={onClose}
                  className="rounded-full border-2 border-secondary py-3 font-bold text-foreground/80 hover:bg-secondary/50"
                >
                  {th.close}
                </button>
                <button
                  onClick={onBuy}
                  disabled={out}
                  className="bubble-btn justify-center disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag className="size-4" /> {th.buyProduct}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
