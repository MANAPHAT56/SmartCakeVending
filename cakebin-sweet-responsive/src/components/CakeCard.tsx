import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { Cake } from "@/data/cakes";

export function CakeCard({ cake, index = 0 }: { cake: Cake; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.45, delay: (index % 8) * 0.05 }}
    >
      <Link
        to="/cakes/$id"
        params={{ id: cake.id }}
        className="group block bg-card rounded-3xl overflow-hidden shadow-card border-2 border-secondary/40 hover:border-primary/50 transition-all hover:-translate-y-1 hover:shadow-bubble focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
      >
        <div className="relative aspect-square overflow-hidden bg-secondary/40">
          <img
            src={cake.image}
            alt={cake.name}
            loading="lazy"
            width={400}
            height={400}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          {cake.promo && (
            <span className="absolute top-3 left-3 sticker-chip">
              <Sparkles className="size-3" /> {cake.promo}
            </span>
          )}
          {cake.available <= 5 && (
            <span className="absolute top-3 right-3 sticker-chip !bg-accent !text-accent-foreground">
              Only {cake.available} left
            </span>
          )}
        </div>
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base sm:text-lg truncate">{cake.name}</h3>
              <p className="text-xs sm:text-sm text-foreground/60 truncate">{cake.tagline}</p>
            </div>
            <p className="font-display font-bold text-accent text-base sm:text-lg whitespace-nowrap">฿{cake.price}</p>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-success inline-flex items-center gap-1">
              <span className="size-2 rounded-full bg-success animate-pulse" />
              In stock
            </span>
            <span className="text-xs font-semibold text-accent group-hover:underline">View →</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
