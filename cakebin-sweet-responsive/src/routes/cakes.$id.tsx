import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, Star, Leaf, Snowflake, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CakeCard } from "@/components/CakeCard";
import { QRPaymentModal } from "@/components/QRPaymentModal";
import { cakes, getCake } from "@/data/cakes";

export const Route = createFileRoute("/cakes/$id")({
  loader: ({ params }) => {
    const cake = getCake(params.id);
    if (!cake) throw notFound();
    return cake;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} — Cake Bin` },
          { name: "description", content: loaderData.description },
          { property: "og:title", content: `${loaderData.name} — Cake Bin` },
          { property: "og:description", content: loaderData.description },
          { property: "og:image", content: loaderData.image },
          { property: "twitter:image", content: loaderData.image },
        ]
      : [],
  }),
  component: CakeDetail,
  notFoundComponent: () => (
    <div className="min-h-screen grid place-items-center p-6 text-center">
      <div>
        <h1 className="font-display font-bold text-3xl">Cake not found 🍰</h1>
        <Link to="/cakes" className="bubble-btn mt-6">Back to menu</Link>
      </div>
    </div>
  ),
});

const reviews = [
  { name: "Mai", rating: 5, body: "Sooo soft! Tastes exactly like the kiosk one. My fave 3am snack." },
  { name: "Pim", rating: 5, body: "Mascot is the cutest. Cake melts in your mouth — worth every baht." },
  { name: "Ken", rating: 4, body: "Great cake, sometimes sold out at my local bin. Restock faster please!" },
];

function CakeDetail() {
  const cake = Route.useLoaderData();
  const [showQR, setShowQR] = useState(false);
  const related = cakes.filter((c) => c.id !== cake.id && c.category === cake.category).slice(0, 4);

  return (
    <>
      <SiteHeader />

      <article className="px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10">
        <div className="mx-auto max-w-7xl">
          <Link to="/cakes" className="inline-flex items-center gap-2 text-foreground/60 hover:text-accent font-semibold text-sm">
            <ArrowLeft className="size-4" /> All cakes
          </Link>

          <div className="mt-6 grid lg:grid-cols-2 gap-8 lg:gap-14">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              <div className="aspect-square rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden bg-secondary/40 shadow-bubble border-4 border-card">
                <img src={cake.image} alt={cake.name} width={800} height={800} fetchPriority="high" className="size-full object-cover" />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <button key={i} className="aspect-square rounded-2xl overflow-hidden bg-secondary/40 border-2 border-secondary hover:border-primary transition-colors">
                    <img src={cake.image} alt="" loading="lazy" width={160} height={160} className="size-full object-cover" />
                  </button>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <span className="sticker-chip">{cake.category}</span>
              <h1 className="mt-3 font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-balance">
                {cake.name}
              </h1>
              <p className="mt-2 text-lg text-foreground/70">{cake.tagline}</p>

              <div className="mt-5 flex items-center gap-3">
                <p className="font-display font-bold text-3xl sm:text-4xl text-accent">฿{cake.price}</p>
                <span className="text-sm font-semibold text-success inline-flex items-center gap-1">
                  <span className="size-2 rounded-full bg-success animate-pulse" />
                  {cake.available} available now
                </span>
              </div>

              <p className="mt-5 text-foreground/75 leading-relaxed">{cake.description}</p>

              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <button onClick={() => setShowQR(true)} className="bubble-btn flex-1 justify-center">
                  <ShoppingBag className="size-4" /> Buy now — ฿{cake.price}
                </button>
                <Link to="/locations" className="bubble-btn-soft justify-center">
                  Find a Bin
                </Link>
              </div>

              <div className="mt-8 grid sm:grid-cols-2 gap-4">
                <InfoCard icon={Leaf} title="Ingredients">
                  <ul className="text-sm text-foreground/70 space-y-1">
                    {cake.ingredients.map((ing: string) => <li key={ing}>• {ing}</li>)}
                  </ul>
                </InfoCard>
                <InfoCard icon={Snowflake} title="Storage">
                  <p className="text-sm text-foreground/70">{cake.storage}</p>
                </InfoCard>
              </div>

              <div className="mt-4 bg-card rounded-3xl p-5 border-2 border-secondary/50 shadow-card">
                <h3 className="font-display font-bold mb-3">Nutrition (per slice)</h3>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { l: "Calories", v: cake.nutrition.calories },
                    { l: "Protein", v: `${cake.nutrition.protein}g` },
                    { l: "Sugar", v: `${cake.nutrition.sugar}g` },
                    { l: "Fat", v: `${cake.nutrition.fat}g` },
                  ].map((n) => (
                    <div key={n.l} className="bg-secondary/40 rounded-2xl py-3">
                      <p className="font-display font-bold text-accent text-lg">{n.v}</p>
                      <p className="text-xs text-foreground/60">{n.l}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* REVIEWS */}
          <section className="mt-20">
            <h2 className="font-display font-bold text-3xl sm:text-4xl">Sweet reviews</h2>
            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {reviews.map((r) => (
                <div key={r.name} className="bg-card rounded-3xl p-5 border-2 border-secondary/50 shadow-card">
                  <div className="flex items-center justify-between">
                    <p className="font-display font-bold">{r.name}</p>
                    <div className="flex">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`size-4 ${i < r.rating ? "fill-accent text-accent" : "text-secondary"}`} />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-foreground/70 leading-relaxed">"{r.body}"</p>
                </div>
              ))}
            </div>
          </section>

          {/* RELATED */}
          {related.length > 0 && (
            <section className="mt-20 mb-10">
              <h2 className="font-display font-bold text-3xl sm:text-4xl">You'll also love</h2>
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {related.map((c, i) => <CakeCard key={c.id} cake={c} index={i} />)}
              </div>
            </section>
          )}
        </div>
      </article>

      <SiteFooter />

      {showQR && <QRPaymentModal cake={cake} onClose={() => setShowQR(false)} />}
    </>
  );
}

function InfoCard({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-3xl p-5 border-2 border-secondary/50 shadow-card">
      <div className="flex items-center gap-2 mb-2">
        <div className="size-9 rounded-xl bg-secondary text-accent grid place-items-center">
          <Icon className="size-4" />
        </div>
        <h3 className="font-display font-bold">{title}</h3>
      </div>
      {children}
    </div>
  );
}
