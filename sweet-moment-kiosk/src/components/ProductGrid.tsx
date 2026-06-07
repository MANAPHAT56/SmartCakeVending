import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/data/products";
import { ProductCard } from "./ProductCard";

const PAGE_SIZE = 8;

export function ProductGrid({
  products,
  onSelect,
}: {
  products: Product[];
  onSelect: (p: Product) => void;
}) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const start = page * PAGE_SIZE;
  const visible = products.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages - 1));
  }, [totalPages]);

  return (
    <section className="relative z-10 flex min-h-0 flex-1 flex-col px-8 pb-4 pt-2">
      <div className="flex min-h-0 flex-1 items-stretch gap-4">
        <PagerButton
          dir="left"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
        />

        <div className="min-w-0 flex-1 overflow-hidden px-1 py-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="grid h-full min-h-0 auto-rows-fr grid-cols-[repeat(auto-fit,minmax(clamp(150px,18vw,230px),1fr))] gap-6"
            >
              {visible.map((p, i) => (
                <ProductCard key={p.id} product={p} onSelect={onSelect} index={i} />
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

      {totalPages > 1 && (
        <div className="flex h-10 shrink-0 items-center justify-center gap-2 pt-3">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i)}
              aria-label={`หน้าที่ ${i + 1}`}
              className={`h-2.5 rounded-full transition-all ${
                i === page ? "w-8 bg-accent" : "w-2.5 bg-secondary"
              }`}
            />
          ))}
        </div>
      )}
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
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "left" ? "หน้าก่อนหน้า" : "หน้าถัดไป"}
      className="my-auto flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-card text-foreground shadow-[var(--shadow-card)] transition hover:bg-secondary disabled:pointer-events-none disabled:opacity-25"
    >
      <Icon size={30} strokeWidth={2.5} />
    </motion.button>
  );
}
