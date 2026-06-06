import { AnimatePresence, motion } from "framer-motion";
import { X, Clock, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { MachineProduct } from "@/data/machines";

type Status = "waiting" | "checking" | "paid" | "expired";

type Props = {
  product: MachineProduct;
  machineId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export function PaymentModal({ product, machineId, onClose, onSuccess }: Props) {
  const [seconds, setSeconds] = useState(5 * 60);
  const [status, setStatus] = useState<Status>("waiting");

  // Countdown
  useEffect(() => {
    if (status === "paid" || status === "expired") return;
    if (seconds <= 0) {
      setStatus("expired");
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, status]);

  // Poll every 3s — simulated success after ~9s
  useEffect(() => {
    if (status === "paid" || status === "expired") return;
    const start = Date.now();
    const id = setInterval(() => {
      setStatus("checking");
      setTimeout(() => {
        if (Date.now() - start >= 9000) {
          clearInterval(id);
          setStatus("paid");
          setTimeout(onSuccess, 900);
        } else {
          setStatus((s) => (s === "checking" ? "waiting" : s));
        }
      }, 600);
    }, 3000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=cakebin-pay-${machineId}-${product.id}-${product.price}&color=FF5C93&bgcolor=FFFFFF&margin=10`;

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
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-secondary/60">
            <h3 className="font-display font-bold text-lg">สแกน QR เพื่อชำระเงิน</h3>
            <button
              onClick={onClose}
              aria-label="ปิด"
              className="size-10 grid place-items-center rounded-full hover:bg-secondary text-foreground/60"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6">
            <div className="rounded-2xl bg-secondary/40 p-4 grid grid-cols-2 gap-y-2 gap-x-3 text-sm">
              <span className="text-foreground/60">สินค้า</span>
              <span className="font-bold text-right truncate">{product.name}</span>
              <span className="text-foreground/60">ราคา</span>
              <span className="font-bold text-right text-accent">฿{product.price}</span>
              <span className="text-foreground/60">หมายเลขตู้</span>
              <span className="font-bold text-right">#{machineId}</span>
              <span className="text-foreground/60">ช่องสินค้า</span>
              <span className="font-bold text-right">{product.slot}</span>
            </div>

            {status !== "expired" && status !== "paid" && (
              <div className="mt-5">
                <div className="mx-auto w-fit p-3 rounded-3xl bg-secondary/50 border-2 border-secondary">
                  <img
                    src={qrUrl}
                    alt="QR ชำระเงิน"
                    width={240}
                    height={240}
                    className="size-60 rounded-2xl bg-white"
                  />
                </div>
                <div className="mt-4 flex items-center justify-center gap-2 text-foreground/70 text-sm">
                  <Clock className="size-4" />
                  เหลือเวลา{" "}
                  <span className="font-bold text-accent tabular-nums">
                    {mm}:{ss} นาที
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-center gap-2 text-sm">
                  {status === "checking" ? (
                    <>
                      <Loader2 className="size-4 animate-spin text-accent" />
                      <span className="text-accent font-semibold">กำลังตรวจสอบ…</span>
                    </>
                  ) : (
                    <>
                      <span className="size-2 rounded-full bg-primary animate-pulse" />
                      <span className="text-foreground/60 font-semibold">รอชำระเงิน</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {status === "paid" && (
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", damping: 14, stiffness: 220 }}
                className="text-center py-8"
              >
                <div className="mx-auto size-20 rounded-full bg-success grid place-items-center text-success-foreground shadow-bubble">
                  <CheckCircle2 className="size-10" strokeWidth={2.5} />
                </div>
                <p className="font-display font-bold text-xl mt-4">ชำระเงินสำเร็จ</p>
              </motion.div>
            )}

            {status === "expired" && (
              <div className="text-center py-8">
                <div className="mx-auto size-20 rounded-full bg-destructive/15 grid place-items-center text-destructive">
                  <XCircle className="size-10" strokeWidth={2.5} />
                </div>
                <p className="font-display font-bold text-xl mt-4">หมดเวลาชำระเงิน</p>
                <p className="text-foreground/60 text-sm mt-1">กรุณาลองทำรายการใหม่อีกครั้ง</p>
                <button onClick={onClose} className="bubble-btn mt-5 !py-2.5 !px-5 text-sm">
                  ปิด
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
