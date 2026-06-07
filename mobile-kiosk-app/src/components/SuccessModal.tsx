import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, PackageCheck } from "lucide-react";
import { useEffect } from "react";
import type { MachineProduct } from "@/data/machines";
import { th } from "@/i18n/th";

type Props = {
  product: MachineProduct;
  machineId: string;
  timestamp: Date;
  onClose: () => void;
};

export function SuccessModal({ product, machineId, timestamp, onClose }: Props) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const time = timestamp.toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <motion.div
          initial={{ scale: 0.85, y: 30, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: "spring", damping: 18, stiffness: 240 }}
          className="bg-card rounded-3xl w-full max-w-md shadow-bubble border-4 border-success/40 overflow-hidden"
        >
          <div className="p-6 sm:p-7 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 12, stiffness: 220, delay: 0.1 }}
              className="mx-auto size-20 rounded-full bg-success grid place-items-center text-success-foreground shadow-bubble"
            >
              <CheckCircle2 className="size-11" strokeWidth={2.5} />
            </motion.div>

            <h3 className="mt-4 font-display font-bold text-2xl">ชำระเงินสำเร็จ</h3>
            <p className="text-foreground/60 text-sm mt-1">{th.thankYou}</p>

            <div className="mt-5 rounded-2xl bg-secondary/40 p-4 text-left grid grid-cols-2 gap-y-2 gap-x-3 text-sm">
              <span className="text-foreground/60">{th.product}</span>
              <span className="font-bold text-right truncate">{product.name}</span>
              <span className="text-foreground/60">{th.price}</span>
              <span className="font-bold text-right text-accent">฿{product.price}</span>
              <span className="text-foreground/60">{th.machineId}</span>
              <span className="font-bold text-right">#{machineId}</span>
              <span className="text-foreground/60">{th.productSlot}</span>
              <span className="font-bold text-right">{product.slot}</span>
              <span className="text-foreground/60">{th.transactionTime}</span>
              <span className="font-bold text-right">{time}</span>
            </div>

            <div className="mt-5 rounded-2xl bg-primary/10 border-2 border-primary/30 p-4 flex items-center gap-3 text-left">
              <PackageCheck className="size-6 text-accent shrink-0" />
              <p className="text-sm font-semibold text-foreground/80">
                {th.dispensing}
              </p>
            </div>

            <button onClick={onClose} className="bubble-btn justify-center w-full mt-5">
              {th.backToProducts}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
