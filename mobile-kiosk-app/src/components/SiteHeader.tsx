import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import mascot from "@/assets/mascot.png";
import { useTransactionCountdown } from "@/hooks/useTransactionCountdown";
import { Clock } from "lucide-react";

interface SiteHeaderProps {
  expiresAt?: string | null;
}

export function SiteHeader({ expiresAt }: SiteHeaderProps) {
  const countdown = useTransactionCountdown(expiresAt);

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/75 border-b border-secondary/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 h-16 sm:h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <motion.img
            src={mascot}
            alt="มาสคอต บ้านกล่องเค้ก"
            width={48}
            height={48}
            className="size-10 sm:size-12 drop-shadow-[0_4px_10px_rgba(255,92,147,0.35)]"
            whileHover={{ rotate: [-5, 5, -5, 0], transition: { duration: 0.6 } }}
          />
          <span className="font-display font-bold text-xl sm:text-2xl tracking-tight">
            บ้านกล่อง<span className="text-accent">เค้ก</span>
          </span>
        </Link>

        {countdown && !countdown.isExpired && (
          <div
            className={`flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs font-bold transition-colors ${
              countdown.isCritical
                ? "border-destructive/40 bg-destructive/10 text-destructive"
                : countdown.isWarning
                  ? "border-warning/40 bg-warning/10 text-warning"
                  : "border-secondary bg-secondary/50 text-foreground/60"
            }`}
          >
            <Clock size={13} />
            <span className="hidden sm:inline">กรุณาทำรายการให้เสร็จภายใน</span>
            <span className="font-display text-sm tabular-nums">{countdown.label}</span>
          </div>
        )}
      </div>
    </header>
  );
}