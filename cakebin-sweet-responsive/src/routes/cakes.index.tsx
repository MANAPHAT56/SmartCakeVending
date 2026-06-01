import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, Loader2, RefreshCw } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CakeCard } from "@/components/CakeCard";
import { useProducts } from "@/hooks/useProducts";

export const Route = createFileRoute("/cakes/")({
  head: () => ({
    meta: [
      { title: "เค้กทั้งหมด — Cake Bin" },
      {
        name: "description",
        content: "เลือกดูเมนูเค้กจาก Cake Bin อัปเดตจากระบบสินค้าจริง",
      },
      { property: "og:title", content: "เค้กทั้งหมด — Cake Bin" },
      { property: "og:description", content: "เมนูเค้ก Cake Bin" },
    ],
  }),
  component: CakesPage,
});

function CakesPage() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const { cakes, loading, error, reload } = useProducts(search);

  const filtered = useMemo(() => {
    if (!q.trim()) return cakes;
    const term = q.toLowerCase();
    return cakes.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.tagline.toLowerCase().includes(term) ||
        c.description.toLowerCase().includes(term),
    );
  }, [cakes, q]);

  return (
    <>
      <SiteHeader />
      <section className="px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14">
        <div className="mx-auto max-w-7xl">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-2xl mx-auto">
            <p className="text-accent font-bold text-sm uppercase tracking-wider">เมนู</p>
            <h1 className="mt-2 font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-balance">
              เค้กทุกแบบ สดใหม่ทุกวัน
            </h1>
            <p className="mt-3 text-foreground/70">ซื้อและชำระเงินได้ที่หน้าตู้ Cake Bin เท่านั้น</p>
          </motion.div>

          {error && (
            <div className="mt-8 text-center">
              <p className="text-destructive font-semibold">{error}</p>
              <button type="button" onClick={reload} className="bubble-btn-soft mt-4 inline-flex items-center gap-2">
                <RefreshCw className="size-4" /> ลองใหม่
              </button>
            </div>
          )}

          <form
            className="mt-8 sm:mt-10 max-w-xl mx-auto"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q.trim());
            }}
          >
            <label className="relative block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-foreground/40" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ค้นหาเค้ก..."
                className="w-full pl-11 pr-4 py-3 rounded-full bg-card border-2 border-secondary focus:border-primary focus:outline-none text-sm font-medium"
              />
            </label>
          </form>

          {loading && cakes.length === 0 ? (
            <div className="mt-16 flex flex-col items-center gap-3 text-foreground/60">
              <Loader2 className="size-10 animate-spin text-accent" />
              <p>กำลังโหลดเมนู…</p>
            </div>
          ) : (
            <>
              <div className="mt-8 sm:mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                {filtered.map((c, i) => (
                  <CakeCard key={c.id} cake={c} index={i} />
                ))}
              </div>
              {filtered.length === 0 && !loading && (
                <p className="text-center text-foreground/60 mt-16">ไม่พบเค้กที่ค้นหา ลองคำอื่นดูนะ 🍓</p>
              )}
            </>
          )}
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
