import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Home, Loader2, X } from "lucide-react";
import type { Product } from "@/data/products";
import type { CheckoutResult } from "@/types/kiosk";
import { th } from "@/i18n/th";

export type PayState = "waiting" | "success" | "dispensing" | "complete";

type Props = {
  product: Product | null;
  checkout: CheckoutResult | null;
  state: PayState;
  starting?: boolean;
  error?: string | null;
  connectionError?: string | null;
  onClose: () => void;
  onCancel: () => void;
  onRefresh: () => void;
};

export function QrPaymentModal({
  product,
  checkout,
  state,
  starting = false,
  error,
  connectionError,
  onClose,
  onCancel,
  onRefresh,
}: Props) {
  const [seconds, setSeconds] = useState(900);
  const [successSeconds, setSuccessSeconds] = useState(10);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!product || state !== "success") return;
    setSuccessSeconds(10);
    const id = window.setInterval(() => {
      setSuccessSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [product, state]);

  function handleClose() {
    if (closing) return;
    setClosing(true);
    onClose();
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const amount = checkout?.amount ?? product?.price ?? 0;
  const promptPayImage =
    checkout?.promptpay?.image_url_png ?? checkout?.promptpay?.image_url_svg;

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center p-8 backdrop-blur-lg"
          style={{
            background:
              "color-mix(in oklab, var(--accent) 35%, transparent)",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }}
            className="relative grid h-full max-h-[960px] w-full max-w-[1280px] grid-cols-[1fr_1.2fr] overflow-hidden rounded-[2.5rem] bg-card shadow-[var(--shadow-glow)]"
          >
            {/* ── close button ── */}
            <button
              onClick={handleClose}
              disabled={closing}
              aria-label={th.closePayment}
              className="absolute right-6 top-6 z-20 flex h-16 w-16 items-center justify-center rounded-full bg-card text-foreground shadow-[var(--shadow-card)] transition hover:bg-secondary active:scale-95 disabled:opacity-60"
            >
              {closing ? (
                <Loader2 size={28} className="animate-spin text-accent" />
              ) : (
                <X size={32} strokeWidth={2.5} />
              )}
            </button>

            {/* ── closing toast ── */}
            {closing && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center pb-10">
                <div className="rounded-2xl bg-card/90 px-6 py-4 shadow-[var(--shadow-card)] backdrop-blur-sm">
                  <p className="text-base font-bold text-foreground/70">
                    กำลังยกเลิก...
                  </p>
                </div>
              </div>
            )}

            {/* ── left: product ── */}
            <div className="flex min-h-0 flex-col gap-6 bg-gradient-soft p-10">
              <div className="min-h-0 overflow-hidden rounded-[2rem] bg-card shadow-[var(--shadow-card)]">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="aspect-square h-full w-full object-cover"
                />
              </div>
              <div className="shrink-0">
                <p className="text-sm font-bold text-accent">
                  {th.selectedItem}
                </p>
                <h3 className="mt-2 line-clamp-2 font-display text-3xl text-foreground">
                  {product.name}
                </h3>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-base font-medium text-muted-foreground">
                    {th.paymentAmount}
                  </span>
                  <span className="text-4xl font-bold text-accent">
                    ฿{amount}
                  </span>
                </div>
              </div>
            </div>

            {/* ── right: payment state ── */}
            <div className="flex min-h-0 flex-col items-center justify-center p-10 text-center">
              <AnimatePresence mode="wait">
                {state === "waiting" && (
                  <motion.div
                    key="waiting"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex w-full flex-col items-center"
                  >
                    <p className="font-display text-3xl text-foreground">
                      {th.scanPromptPay}
                    </p>
                    <p className="mt-2 text-base text-muted-foreground">
                      {th.autoUpdateOnPay}
                    </p>

                    <div className="relative mt-8 rounded-[2rem] bg-card p-5 shadow-[var(--shadow-glow)]">
                      {starting ? (
                        <div className="flex h-[380px] w-[380px] items-center justify-center rounded-[1.5rem] bg-secondary">
                          <Loader2
                            size={72}
                            className="animate-spin text-accent"
                          />
                        </div>
                      ) : promptPayImage ? (
                        <img
                          src={promptPayImage}
                          alt={th.promptPayQr}
                          width={380}
                          height={380}
                          className="h-[380px] w-[380px] rounded-[1.5rem] bg-white"
                        />
                      ) : (
                        <div className="flex h-[380px] w-[380px] items-center justify-center rounded-[1.5rem] bg-secondary p-8 text-base font-bold text-destructive">
                          {th.noPromptPayQr}
                        </div>
                      )}
                    </div>

                    {(error || connectionError) && (
                      <p className="mt-4 text-base font-semibold text-destructive">
                        {error ?? connectionError}
                      </p>
                    )}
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
                      transition={{
                        type: "spring",
                        stiffness: 200,
                        damping: 12,
                      }}
                      className="flex h-40 w-40 items-center justify-center rounded-full bg-success text-success-foreground shadow-[var(--shadow-glow)]"
                    >
                      <Check size={80} strokeWidth={3} />
                    </motion.div>
                    <h3 className="mt-8 font-display text-4xl text-foreground">
                      {th.paymentSuccess}
                    </h3>
                    <p className="mt-3 text-lg font-medium text-muted-foreground">
                      {th.dispensingReturn(successSeconds)}
                    </p>
                    <ActionButton
                      onClick={onClose}
                      icon={<Home size={24} />}
                      variant="primary"
                    >
                      {th.backHome}
                    </ActionButton>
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
      className={`mt-6 flex h-16 items-center justify-center gap-3 rounded-2xl px-8 text-base font-bold transition ${styles}`}
    >
      {icon}
      {children}
    </motion.button>
  );
}
