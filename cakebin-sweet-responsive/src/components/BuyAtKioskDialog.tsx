import { AnimatePresence, motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { MapPin, MessageCircle, ShoppingBag, X } from "lucide-react";
import { useEffect } from "react";
import type { Cake } from "@/types/cake";

const FACEBOOK_URL = import.meta.env.VITE_CONTACT_FACEBOOK_URL?.trim() || "";
const LINE_URL = import.meta.env.VITE_CONTACT_LINE_URL?.trim() || "";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function LineIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.039 1.085l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}

export function BuyAtKioskDialog({
  cake,
  open,
  onClose,
}: {
  cake: Cake | null;
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && cake && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-center p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="วิธีซื้อที่ตู้"
        >
          <motion.div
            initial={{ scale: 0.92, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-3xl w-full max-w-md shadow-bubble border-4 border-secondary overflow-hidden"
          >
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-secondary/60">
              <h3 className="font-display font-bold text-lg">ซื้อที่หน้าตู้ บ้านกล่องเค้ก</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิด"
                className="size-10 grid place-items-center rounded-full hover:bg-secondary text-foreground/60"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              <div className="flex items-center gap-3 rounded-2xl bg-secondary/40 p-4">
                <div className="size-12 rounded-2xl bg-gradient-pink text-primary-foreground grid place-items-center shrink-0">
                  <ShoppingBag className="size-6" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold truncate">{cake.name}</p>
                  <p className="text-accent font-bold text-lg">฿{cake.price}</p>
                </div>
              </div>

              <p className="text-center text-foreground/80 leading-relaxed">
                โปรด<strong className="text-foreground"> สแกนและชำระเงินที่หน้าตู้ </strong>
                บ้านกล่องเค้ก เท่านั้น
                <br />
                <span className="text-sm text-foreground/60">เว็บไซต์นี้ใช้ดูเมนูและรายละเอียดสินค้า</span>
              </p>

              <Link to="/locations" onClick={onClose} className="bubble-btn w-full justify-center">
                <MapPin className="size-4" />
                ค้นหาตู้ใกล้คุณ
              </Link>

              <div className="text-center space-y-3">
                <p className="text-sm font-bold text-foreground/70">ติดต่อผู้ขาย</p>
                <div className="flex justify-center gap-4">
                  {FACEBOOK_URL ? (
                    <a
                      href={FACEBOOK_URL}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Facebook"
                      className="size-14 rounded-2xl bg-[#1877F2] text-white grid place-items-center shadow-card hover:scale-105 transition-transform"
                    >
                      <FacebookIcon className="size-7" />
                    </a>
                  ) : null}
                  {LINE_URL ? (
                    <a
                      href={LINE_URL}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="LINE"
                      className="size-14 rounded-2xl bg-[#06C755] text-white grid place-items-center shadow-card hover:scale-105 transition-transform"
                    >
                      <LineIcon className="size-7" />
                    </a>
                  ) : null}
                  {!FACEBOOK_URL && !LINE_URL ? (
                    <p className="text-xs text-foreground/50 flex items-center gap-1">
                      <MessageCircle className="size-4" />
                      ตั้งค่า VITE_CONTACT_FACEBOOK_URL / VITE_CONTACT_LINE_URL
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
