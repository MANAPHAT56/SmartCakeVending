import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { KioskProduct } from "@/types/kiosk";
import { ProductCard } from "./ProductCard";

const PAGE_SIZE = 8;

export function ProductGrid({
  products,
  onSelect,
}: {
  products: KioskProduct[];
  onSelect: (p: KioskProduct) => void;
}) {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(products.length / PAGE_SIZE);
  const start = page * PAGE_SIZE;
  const visible = products.slice(start, start + PAGE_SIZE);

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-y-4 px-6 pt-1">
      <div className="relative mb-4 flex min-h-0 flex-1">
        <PagerButton
          dir="left"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
        />

        <div className="min-h-0 flex-1 px-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="grid h-full min-h-0 grid-cols-4 grid-rows-2 gap-4 pb-2"
            >
              {visible.map((p, i) => (
                <ProductCard key={`${p.slotNumber}-${p.id}`} product={p} onSelect={onSelect} index={i} />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <PagerButton
          dir="right"
          disabled={page >= totalPages - 1}
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
        />
      </div>

      <div className="mb-8 flex shrink-0 items-center justify-center gap-2 pt-4">
        {Array.from({ length: totalPages }).map((_, i) => (
          <button
            key={i}
            onClick={() => setPage(i)}
            aria-label={`Page ${i + 1}`}
            className={`h-2.5 rounded-full transition-all ${
              i === page ? "w-8 bg-accent" : "w-2.5 bg-secondary"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

function PagerButton({
  dir,
  disabled,
  onClick,
}: {
  dir: "left" | "right";
  disabled?: boolean;
  onClick: () => void;
}) {
  const Icon = dir === "left" ? ChevronLeft : ChevronRight;
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "left" ? "Previous" : "Next"}
      className="z-10 flex h-[72px] w-[72px] shrink-0 self-center items-center justify-center rounded-full bg-card text-foreground shadow-[var(--shadow-card)] transition disabled:opacity-30"
    >
      <Icon size={32} strokeWidth={2.5} />
    </motion.button>
  );
}
