import { AnimatePresence, motion } from "framer-motion";
import { X, Check, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import type { Cake } from "@/data/cakes";

export function QRPaymentModal({ cake, onClose }: { cake: Cake; onClose: () => void }) {
  const [seconds, setSeconds] = useState(120);
  const [status, setStatus] = useState<"waiting" | "paid">("waiting");

  useEffect(() => {
    if (status === "paid") return;
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, status]);

  // Simulated payment success after ~6s for demo
  useEffect(() => {
    const t = setTimeout(() => setStatus("paid"), 6000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=cakebin-pay-${cake.id}-${cake.price}&color=FF5C93&bgcolor=FFFFFF&margin=10`;

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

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
        aria-label="QR Payment"
      >
        <motion.div
          initial={{ scale: 0.9, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 280 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-card rounded-3xl w-full max-w-md shadow-bubble border-4 border-secondary overflow-hidden"
        >
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-secondary/60">
            <h3 className="font-display font-bold text-lg">
              {status === "paid" ? "Payment received 🎉" : "Scan to pay"}
            </h3>
            <button
              onClick={onClose}
              aria-label="Close"
              className="size-10 grid place-items-center rounded-full hover:bg-secondary text-foreground/60"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="p-5 sm:p-7">
            <div className="flex items-center gap-4 mb-5">
              <img src={cake.image} alt="" width={64} height={64} className="size-16 rounded-2xl object-cover" />
              <div className="min-w-0">
                <p className="font-display font-bold truncate">{cake.name}</p>
                <p className="text-sm text-foreground/60 truncate">{cake.tagline}</p>
              </div>
              <p className="ml-auto font-display font-bold text-accent text-xl">฿{cake.price}</p>
            </div>

            {status === "waiting" ? (
              <motion.div
                key="waiting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                <div className="mx-auto w-fit p-3 rounded-3xl bg-secondary/50 border-2 border-secondary">
                  <img src={qrUrl} alt="Payment QR" width={240} height={240} className="size-60 rounded-2xl bg-white" />
                </div>
                <div className="flex items-center justify-center gap-2 text-foreground/70 text-sm">
                  <Clock className="size-4" />
                  QR expires in <span className="font-bold text-accent tabular-nums">{mm}:{ss}</span>
                </div>
                <p className="text-center text-xs text-foreground/60">
                  Open your bank app and scan to confirm payment
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="paid"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", damping: 14, stiffness: 220 }}
                className="text-center py-6"
              >
                <div className="mx-auto size-24 rounded-full bg-success grid place-items-center text-success-foreground shadow-bubble">
                  <Check className="size-12" strokeWidth={3} />
                </div>
                <h4 className="font-display font-bold text-2xl mt-5">Thank you! 🍰</h4>
                <p className="text-foreground/60 mt-1">Your {cake.name} is ready at the nearest Bin.</p>
                <button onClick={onClose} className="bubble-btn mt-6">Sweet, close</button>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
