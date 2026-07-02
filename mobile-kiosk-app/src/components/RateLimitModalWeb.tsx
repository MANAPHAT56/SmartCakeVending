/**
 * RateLimitModalWeb
 * ──────────────────
 * Responsive modal for iPhone, Android, iPad, and desktop browsers.
 * Portrait-first: stacks vertically, safe-area aware.
 * Uses the same CSS variable tokens as the rest of the UI
 * (--accent, --shadow-glow, bg-card, bg-gradient-soft, etc.)
 */

import { motion, AnimatePresence } from "framer-motion";
import { Clock, ShoppingBag, X } from "lucide-react";
import { useRateLimitCountdown } from "../hooks/useRateLimitCountdown";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Called when the user clicks "ลองใหม่อีกครั้ง" after countdown ends */
  onRetry?: () => void;
  /** Seconds to count down before re-enabling the retry button. Default: 30 */
  cooldownSeconds?: number;
};

export function RateLimitModalWeb({ open, onClose, onRetry, cooldownSeconds = 30 }: Props) {
  const { remaining, progress } = useRateLimitCountdown(open, cooldownSeconds);

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * progress;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center backdrop-blur-lg px-4 pb-safe-bottom"
          style={{ background: "color-mix(in oklab, var(--accent) 28%, transparent)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="relative w-full max-w-sm overflow-hidden rounded-t-[2rem] rounded-b-[2rem] sm:rounded-[2rem] bg-card shadow-[var(--shadow-glow)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── close ── */}
            <button
              onClick={onClose}
              aria-label="ปิด"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground shadow-[var(--shadow-soft)] transition active:scale-95"
            >
              <X size={20} strokeWidth={2.5} />
            </button>

            {/* ── top: gradient + ring ── */}
            <div className="bg-gradient-soft flex flex-col items-center gap-4 px-6 pb-7 pt-8">
              {/* countdown ring */}
              <div className="relative flex h-[104px] w-[104px] items-center justify-center">
                <svg
                  className="absolute inset-0 -rotate-90"
                  width="104"
                  height="104"
                  viewBox="0 0 104 104"
                >
                  <circle
                    cx="52" cy="52" r={radius}
                    fill="none"
                    stroke="var(--secondary)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="52" cy="52" r={radius}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: "stroke-dashoffset 1s linear" }}
                  />
                </svg>
                <div className="flex flex-col items-center">
                  <span className="font-display text-[2.25rem] font-bold text-accent leading-none">
                    {remaining}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    วินาที
                  </span>
                </div>
              </div>

              {/* badge */}
              <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-[var(--shadow-soft)]">
                <ShoppingBag size={15} className="text-accent" />
                <span className="text-xs font-bold text-foreground">คำสั่งซื้อถี่เกินไป</span>
              </div>
            </div>

            {/* ── bottom: text + action ── */}
            <div className="flex flex-col gap-4 px-6 py-6">
              <div>
                <h2 className="font-display text-2xl text-foreground leading-snug">
                  มีการส่งคำสั่งซื้อ<br />ถี่เกินไป
                </h2>
                <p className="mt-2.5 text-sm font-semibold leading-6 text-muted-foreground">
                  เพื่อป้องกันความผิดพลาดและรักษาความเสถียรของระบบ
                  กรุณารอสักครู่ก่อนทำรายการใหม่อีกครั้ง
                </p>
              </div>

              {/* status */}
              <div className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-border bg-secondary/50 px-4 py-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blush">
                  <Clock size={15} className="text-accent" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {remaining > 0 ? (
                    <>
                      สั่งซื้อได้อีกครั้งใน{" "}
                      <span className="text-accent font-bold">{remaining} วินาที</span>
                    </>
                  ) : (
                    <span className="text-accent font-bold">พร้อมสั่งซื้อแล้ว!</span>
                  )}
                </p>
              </div>

              {/* action */}
              <button
                onClick={onRetry ?? onClose}
                disabled={remaining > 0}
                className="h-14 w-full rounded-2xl bg-accent text-sm font-bold text-white shadow-[var(--shadow-glow)] transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {remaining > 0 ? `รอ ${remaining} วินาที...` : "ลองใหม่อีกครั้ง"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}