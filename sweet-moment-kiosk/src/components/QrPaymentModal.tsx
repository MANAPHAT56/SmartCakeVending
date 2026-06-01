import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, RefreshCw, Loader2, Check } from "lucide-react";
import type { Product } from "@/data/products";

export type PayState = "waiting" | "success" | "dispensing" | "complete";

type Props = {
  product: Product | null;
  state: PayState;
  onClose: () => void;
  onCancel: () => void;
  onRefresh: () => void;
  onSimulatePaid: () => void;
};

export function QrPaymentModal({
  product,
  state,
  onClose,
  onCancel,
  onRefresh,
  onSimulatePaid,
}: Props) {
  const [seconds, setSeconds] = useState(300);

  useEffect(() => {
    if (!product || state !== "waiting") return;
    setSeconds(300);
    const id = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          clearInterval(id);
          onCancel();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [product, state, onCancel]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  // Generate a QR placeholder via public API
  const qrData = product
    ? encodeURIComponent(`cakebin://pay?pid=${product.id}&amt=${product.price}`)
    : "";
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=10&data=${qrData}&color=FF5C93&bgcolor=FFFFFF`;

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center backdrop-blur-lg"
          style={{ background: "color-mix(in oklab, var(--accent) 35%, transparent)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }}
            className="relative grid h-[92%] w-[92%] grid-cols-[0.9fr_1.1fr] overflow-hidden rounded-[2rem] bg-card shadow-[var(--shadow-glow)]"
          >
            <button
              onClick={onClose}
              aria-label="Close payment"
              className="absolute right-5 top-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-card text-foreground shadow-[var(--shadow-card)] transition hover:bg-secondary active:scale-95"
            >
              <X size={28} strokeWidth={2.5} />
            </button>

            {/* Left: product summary */}
            <div className="flex flex-col gap-4 bg-gradient-soft p-7">
              <div className="overflow-hidden rounded-3xl bg-card shadow-[var(--shadow-card)]">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="aspect-square w-full object-cover"
                />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-accent">
                  Your order
                </p>
                <h3 className="mt-1 font-display text-2xl text-foreground">{product.name}</h3>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Total</span>
                  <span className="text-3xl font-bold text-accent">฿{product.price}</span>
                </div>
              </div>
            </div>

            {/* Right: state area */}
            <div className="flex flex-col items-center justify-center p-7 text-center">
              <AnimatePresence mode="wait">
                {state === "waiting" && (
                  <motion.div
                    key="waiting"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex w-full flex-col items-center"
                  >
                    <p className="font-display text-xl text-foreground">
                      กรุณาสแกน QR เพื่อชำระเงิน
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Scan with your bank app
                    </p>

                    <div className="relative mt-5 rounded-3xl bg-card p-4 shadow-[var(--shadow-glow)]">
                      <img
                        src={qrUrl}
                        alt="QR code"
                        width={350}
                        height={350}
                        className="h-[300px] w-[300px] rounded-2xl"
                      />
                      <motion.span
                        className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-lg"
                        animate={{ rotate: [0, 12, -12, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        🎀
                      </motion.span>
                    </div>

                    <div className="mt-4 flex items-center gap-2 rounded-full bg-blush px-4 py-2">
                      <Loader2 size={16} className="animate-spin text-accent" />
                      <span className="text-sm font-semibold text-foreground">
                        Waiting for payment · {mm}:{ss}
                      </span>
                    </div>

                    <div className="mt-5 flex gap-3">
                      <ActionButton onClick={onRefresh} icon={<RefreshCw size={18} />}>
                        Refresh QR
                      </ActionButton>
                      <ActionButton onClick={onCancel} variant="ghost">
                        Cancel
                      </ActionButton>
                      <ActionButton onClick={onSimulatePaid} variant="primary">
                        Simulate paid
                      </ActionButton>
                    </div>
                  </motion.div>
                )}

                {state === "success" && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 200, damping: 12 }}
                      className="flex h-32 w-32 items-center justify-center rounded-full bg-success text-success-foreground shadow-[var(--shadow-glow)]"
                    >
                      <Check size={64} strokeWidth={3} />
                    </motion.div>
                    <h3 className="mt-6 font-display text-3xl text-foreground">
                      ชำระเงินสำเร็จ
                    </h3>
                    <p className="mt-2 text-base font-medium text-muted-foreground">
                      กำลังจ่ายสินค้า
                    </p>
                  </motion.div>
                )}

                {state === "dispensing" && (
                  <motion.div
                    key="dispensing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                      className="text-8xl"
                    >
                      🧸
                    </motion.div>
                    <h3 className="mt-6 font-display text-2xl text-foreground">
                      กรุณารอรับสินค้า
                    </h3>
                    <div className="mt-5 h-2.5 w-72 overflow-hidden rounded-full bg-secondary">
                      <motion.div
                        className="h-full rounded-full bg-gradient-primary"
                        initial={{ width: "10%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 2.5, ease: "easeInOut" }}
                      />
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">Dispensing your cake…</p>
                  </motion.div>
                )}

                {state === "complete" && (
                  <motion.div
                    key="complete"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                      className="text-7xl"
                    >
                      🎂
                    </motion.div>
                    <h3 className="mt-6 font-display text-2xl text-foreground">
                      รับสินค้าได้ที่ช่องรับสินค้า
                    </h3>
                    <p className="mt-2 text-base text-muted-foreground">
                      Thank you · Enjoy your cake!
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ActionButton({
  children,
  onClick,
  icon,
  variant = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  icon?: React.ReactNode;
  variant?: "default" | "ghost" | "primary";
}) {
  const styles =
    variant === "primary"
      ? "bg-gradient-primary text-primary-foreground shadow-[var(--shadow-soft)]"
      : variant === "ghost"
        ? "bg-transparent text-muted-foreground hover:bg-secondary"
        : "bg-card text-foreground shadow-[var(--shadow-soft)]";
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`flex h-14 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold transition ${styles}`}
    >
      {icon}
      {children}
    </motion.button>
  );
}
