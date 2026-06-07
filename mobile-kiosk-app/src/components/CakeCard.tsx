import { motion } from "framer-motion";
import type { Cake } from "@/types/api";
import { th } from "@/i18n/th";
import { CakeImage } from "./CakeImage";

type Props = {
  cake: Cake;
  index?: number;
  onSelect: (cake: Cake) => void;
};

export function CakeCard({ cake, index = 0, onSelect }: Props) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: (index % 8) * 0.04 }}
      onClick={() => cake.available && onSelect(cake)}
      disabled={!cake.available}
      className="group block h-full w-full overflow-hidden rounded-3xl border-2 border-secondary/40 bg-card text-left shadow-card transition-all active:scale-[0.98] disabled:opacity-60"
    >
      <div className="relative">
        <CakeImage src={cake.image} alt={cake.name} className="aspect-square w-full" />
        {!cake.available && (
          <span className="absolute right-3 top-3 rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground">
            {th.soldOut}
          </span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1 text-xs font-bold text-accent shadow-soft">
          {th.slot(cake.slotNumber)}
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold">{cake.name}</h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground/60">
              {cake.tagline}
            </p>
          </div>
          <p className="whitespace-nowrap font-display text-lg font-bold text-accent">
            ฿{cake.price}
          </p>
        </div>
        <p className="mt-3 text-right text-xs font-bold text-accent">{th.viewDetails}</p>
      </div>
    </motion.button>
  );
}
