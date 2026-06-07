import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Smartphone, Wifi, QrCode, Loader2 } from "lucide-react";
import type { Product } from "@/data/products";
import type { CheckoutResult } from "@/types/kiosk";
import { createMobileSession } from "@/lib/api/client";
import { usePaymentWebSocket } from "@/hooks/usePaymentWebSocket";

type Props = {
  open: boolean;
  machineUuid: string | null;
  product: Product | null;
  onClose: () => void;
  onPayAtKiosk: (product: Product, checkout: CheckoutResult) => void;
  onMobilePaid: (product: Product, checkout: CheckoutResult) => void;
};

export function MobileOrderModal({
  open,
  machineUuid,
  product,
  onClose,
  onPayAtKiosk,
  onMobilePaid,
}: Props) {
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handledStatusRef = useRef<string | null>(null);
  const transactionId = checkout?.transaction_id;
  const { paymentStatus, connectionError } = usePaymentWebSocket(transactionId, Boolean(open && transactionId));

  useEffect(() => {
    if (!open) {
      setCheckout(null);
      setError(null);
      handledStatusRef.current = null;
      return;
    }

    if (!machineUuid || !product) {
      setError("No available product or machine UUID for mobile order");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    handledStatusRef.current = null;

    createMobileSession(machineUuid, product.slotNumber ?? product.id)
      .then((result) => {
        if (!cancelled) setCheckout(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to create mobile session");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, machineUuid, product]);

  useEffect(() => {
    if (!open || !product || !checkout || !paymentStatus) return;
    if (handledStatusRef.current === paymentStatus) return;

    if (paymentStatus === "SWITCH_TO_KIOSK") {
      handledStatusRef.current = paymentStatus;
      onPayAtKiosk(product, checkout);
      return;
    }

    if (paymentStatus === "SUCCEEDED") {
      handledStatusRef.current = paymentStatus;
      onMobilePaid(product, checkout);
    }
  }, [checkout, onMobilePaid, onPayAtKiosk, open, paymentStatus, product]);

  const mobileUrl = checkout?.qr_url ?? "";
  const qrUrl = mobileUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=10&data=${encodeURIComponent(
        mobileUrl,
      )}&color=FF5C93&bgcolor=FFFFFF`
    : "";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[55] flex items-center justify-center backdrop-blur-lg"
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
            className="relative grid h-[92%] w-[92%] grid-cols-[1.1fr_0.9fr] overflow-hidden rounded-[2rem] bg-card shadow-[var(--shadow-glow)]"
          >
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute right-5 top-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-card text-foreground shadow-[var(--shadow-card)] transition hover:bg-secondary active:scale-95"
            >
              <X size={28} strokeWidth={2.5} />
            </button>

            <div className="flex flex-col items-center justify-center gap-5 bg-gradient-soft p-7 text-center">
              <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-[var(--shadow-soft)]">
                <Smartphone size={18} className="text-accent" />
                <span className="text-sm font-bold text-foreground">Order on your phone</span>
              </div>

              <p className="font-display text-2xl text-foreground">
                Scan to open the mobile order page
              </p>

              <div className="relative rounded-3xl bg-card p-4 shadow-[var(--shadow-glow)]">
                {loading ? (
                  <div className="flex h-[280px] w-[280px] items-center justify-center rounded-2xl bg-secondary">
                    <Loader2 size={56} className="animate-spin text-accent" />
                  </div>
                ) : qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="Mobile order QR"
                    width={350}
                    height={350}
                    className="h-[280px] w-[280px] rounded-2xl"
                  />
                ) : (
                  <div className="flex h-[280px] w-[280px] items-center justify-center rounded-2xl bg-secondary">
                    <QrCode size={64} className="text-muted-foreground" />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 rounded-full bg-blush px-4 py-2">
                <Wifi size={16} className="text-accent" />
                <span className="text-xs font-semibold text-foreground">
                  Session {transactionId ? `#${transactionId}` : "pending"} · valid 24h
                </span>
              </div>

              {(error || connectionError) && (
                <p className="max-w-md text-sm font-semibold text-destructive">
                  {error ?? connectionError}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-center gap-5 p-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-accent">
                  Live mobile session
                </p>
                <h2 className="mt-2 font-display text-3xl text-foreground">
                  Waiting for the customer
                </h2>
                <p className="mt-3 text-sm font-semibold leading-6 text-muted-foreground">
                  This kiosk will update automatically after the mobile checkout action.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-dashed border-border bg-secondary/50 p-4">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Session status
                </p>
                <div className="mt-3 rounded-2xl bg-card px-4 py-3 shadow-[var(--shadow-soft)]">
                  <p className="text-sm font-bold text-foreground">
                    {transactionId ? `Transaction #${transactionId}` : "Creating secure link"}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-muted-foreground">
                    {paymentStatus
                      ? `Last event: ${paymentStatus}`
                      : "No mobile action yet"}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
