import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CakeCard } from "@/components/CakeCard";
import { cakes } from "@/data/cakes";

export const Route = createFileRoute("/cakes/")({
  head: () => ({
    meta: [
      { title: "All Cakes — Cake Bin" },
      { name: "description", content: "Browse every cake at Cake Bin — strawberry, chocolate, matcha, mango and more. Fresh daily, open 24/7." },
      { property: "og:title", content: "All Cakes — Cake Bin" },
      { property: "og:description", content: "Browse every cake at Cake Bin — fresh daily, open 24/7." },
    ],
  }),
  component: CakesPage,
});

const categories = ["All", "Signature", "Classic", "Seasonal", "Mini"] as const;

function CakesPage() {
  const [cat, setCat] = useState<(typeof categories)[number]>("All");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    return cakes.filter((c) => {
      const matchCat = cat === "All" || c.category === cat;
      const matchQ = !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.tagline.toLowerCase().includes(q.toLowerCase());
      return matchCat && matchQ;
    });
  }, [cat, q]);

  return (
    <>
      <SiteHeader />
      <section className="px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14">
        <div className="mx-auto max-w-7xl">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-2xl mx-auto">
            <p className="text-accent font-bold text-sm uppercase tracking-wider">The menu</p>
            <h1 className="mt-2 font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-balance">
              Every cake. Always fresh.
            </h1>
            <p className="mt-3 text-foreground/70">
              Hand-baked daily and stocked at your nearest Cake Bin.
            </p>
          </motion.div>

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={`shrink-0 px-4 py-2 rounded-full font-bold text-sm border-2 transition-all ${
                    cat === c
                      ? "bg-accent text-accent-foreground border-accent shadow-card"
                      : "bg-card text-foreground/70 border-secondary hover:border-primary"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <label className="relative shrink-0 sm:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-foreground/40" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search cakes..."
                className="w-full pl-11 pr-4 py-3 rounded-full bg-card border-2 border-secondary focus:border-primary focus:outline-none text-sm font-medium"
              />
            </label>
          </div>

          <div className="mt-8 sm:mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
            {filtered.map((c, i) => <CakeCard key={c.id} cake={c} index={i} />)}
          </div>

          {filtered.length === 0 && (
            <p className="text-center text-foreground/60 mt-16">No cakes match. Try another flavor 🍓</p>
          )}
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
