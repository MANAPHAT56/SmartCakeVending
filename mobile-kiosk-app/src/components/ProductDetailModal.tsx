import { AnimatePresence, motion } from "framer-motion";
import { X, ShoppingBag, Package } from "lucide-react";
import { useEffect } from "react";
import type { MachineProduct } from "@/data/machines";

type Props = {
  product: MachineProduct;
  onClose: () => void;
  onBuy: () => void;
};

export function ProductDetailModal({ product, onClose, onBuy }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const out = product.stock <= 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-center p-4"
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
          className="bg-card rounded-3xl w-full max-w-md shadow-bubble border-4 border-secondary overflow-hidden"
        >
          <div className="relative">
            <img
              src={product.image}
              alt={product.name}
              className="w-full aspect-[4/3] object-cover"
            />
            <button
              onClick={onClose}
              aria-label="ปิด"
              className="absolute top-3 right-3 size-10 grid place-items-center rounded-full bg-card/90 backdrop-blur hover:bg-card text-foreground"
            >
              <X className="size-5" />
            </button>
            <span className="absolute top-3 left-3 sticker-chip">
              ช่อง {product.slot}
            </span>
          </div>

          <div className="p-5 sm:p-6">
            <h3 className="font-display font-bold text-2xl">{product.name}</h3>
            <p className="mt-2 text-foreground/70 text-sm leading-relaxed">
              {product.description}
            </p>

            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="font-display font-bold text-3xl text-accent">฿{product.price}</p>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                  out
                    ? "bg-destructive/10 text-destructive border-destructive/30"
                    : "bg-success/10 text-success border-success/30"
                }`}
              >
                <Package className="size-3.5" />
                {out ? "สินค้าหมด" : `เหลือ ${product.stock} ชิ้น`}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                onClick={onClose}
                className="py-3 rounded-full font-bold border-2 border-secondary text-foreground/80 hover:bg-secondary/50"
              >
                ปิด
              </button>
              <button
                onClick={onBuy}
                disabled={out}
                className="bubble-btn justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="size-4" /> ซื้อสินค้า
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
