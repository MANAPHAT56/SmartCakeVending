import { motion } from "framer-motion";
import { Clock, Smartphone, Sparkles } from "lucide-react";

export function HeroBanner({ onMobileOrder }: { onMobileOrder?: () => void }) {
  return (
    <header className="relative flex h-[20vh] min-h-[140px] items-center justify-between px-8 py-4">
      {/* Logo + mascot */}
      <div className="flex items-center gap-4">
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 12 }}
          className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-primary shadow-[var(--shadow-glow)]"
        >
          {/* teddy bear face */}
          <span className="absolute -left-2 -top-2 h-6 w-6 rounded-full bg-gradient-primary" />
          <span className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-gradient-primary" />
          <div className="relative z-10 text-2xl">🧸</div>
          <motion.div
            className="absolute -right-1 -top-1"
            animate={{ rotate: [0, 15, -15, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles size={14} className="text-cream" fill="currentColor" />
          </motion.div>
        </motion.div>

        <div>
          <h1 className="font-display text-3xl leading-none text-foreground">
            Cake <span className="text-accent">Bin</span>
          </h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            Fresh Cake Anytime, Anywhere
          </p>
        </div>
      </div>

      {/* Promo banner pills */}
      <div className="flex items-center gap-3">
        {onMobileOrder && (
          <motion.button
            type="button"
            onClick={onMobileOrder}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
            className="flex h-12 items-center gap-2 rounded-full bg-card px-5 text-sm font-bold text-foreground shadow-[var(--shadow-soft)] transition hover:bg-secondary active:scale-95"
          >
            <Smartphone size={18} className="text-accent" />
            Order by phone
          </motion.button>
        )}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-[var(--shadow-soft)]"
        >
          <span className="text-lg">🍓</span>
          <span className="text-sm font-bold text-foreground">Freshly Made Daily</span>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-2 rounded-full bg-gradient-primary px-4 py-2 text-primary-foreground shadow-[var(--shadow-soft)]"
        >
          <Clock size={16} />
          <span className="text-sm font-bold">Available 24 Hours</span>
        </motion.div>
      </div>
    </header>
  );
}
