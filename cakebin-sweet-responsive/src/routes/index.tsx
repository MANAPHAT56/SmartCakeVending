import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, MapPin, Clock, Heart, ShieldCheck, ChevronDown } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CakeCard } from "@/components/CakeCard";
import { cakes } from "@/data/cakes";
import mascot from "@/assets/mascot.png";
import sticker from "@/assets/sticker-strawberry.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cake Bin — Fresh Cake Anytime, Anywhere" },
      { name: "description", content: "Kawaii premium dessert vending. Strawberry, chocolate, matcha and more — open 24/7 at a Cake Bin near you." },
      { property: "og:title", content: "Cake Bin — Fresh Cake Anytime, Anywhere" },
      { property: "og:description", content: "Kawaii premium dessert vending. Strawberry, chocolate, matcha and more — open 24/7." },
    ],
  }),
  component: HomePage,
});

const faqs = [
  { q: "How fresh are the cakes?", a: "Every cake is hand-finished in our central kitchen and restocked daily — no cake stays in a Bin for more than 24 hours." },
  { q: "How do I pay at a Cake Bin?", a: "Just tap your favorite, scan the QR code with any bank app, and the door pops open. No app, no account." },
  { q: "Do you do custom orders?", a: "Yes! Birthday and event cakes can be pre-ordered via DM. Pick up at any Bin within 48 hours." },
  { q: "Are your ingredients allergen-friendly?", a: "Each product page lists ingredients and allergens. We bake in a shared kitchen — please check before ordering." },
];

function HomePage() {
  const bestsellers = cakes.filter((c) => c.bestseller);
  const featured = cakes.slice(0, 8);

  return (
    <>
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-hero">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pt-10 sm:pt-16 lg:pt-24 pb-16 sm:pb-24 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="text-center lg:text-left order-2 lg:order-1">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="sticker-chip mx-auto lg:mx-0"
            >
              <Sparkles className="size-3.5" /> Fresh daily • Open 24/7
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-5 font-display font-bold text-4xl sm:text-5xl lg:text-6xl xl:text-7xl leading-[1.05] text-balance"
            >
              Fresh Cake
              <br />
              <span className="bg-gradient-pink bg-clip-text text-transparent">Anytime,</span>{" "}
              Anywhere.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-5 text-base sm:text-lg text-foreground/70 max-w-xl mx-auto lg:mx-0"
            >
              The cutest little dessert kiosk in town — premium handmade cakes from our pastry chefs,
              delivered to your nearest Cake Bin every morning.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-8 flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start"
            >
              <Link to="/cakes" className="bubble-btn">
                Browse Cakes <ArrowRight className="size-4" />
              </Link>
              <a href="#promotions" className="bubble-btn-soft">
                See Promotions
              </a>
            </motion.div>

            <div className="mt-10 grid grid-cols-3 gap-4 max-w-md mx-auto lg:mx-0">
              {[
                { icon: Heart, label: "Hand-baked" },
                { icon: Clock, label: "Daily fresh" },
                { icon: ShieldCheck, label: "100% real" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="text-center">
                  <div className="mx-auto size-12 rounded-2xl bg-card shadow-card grid place-items-center text-accent">
                    <Icon className="size-5" />
                  </div>
                  <p className="mt-2 text-xs sm:text-sm font-semibold text-foreground/70">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative order-1 lg:order-2 flex justify-center">
            <motion.div
              className="absolute -top-4 -left-2 sm:left-6 z-10"
              animate={{ y: [0, -10, 0], rotate: [-6, 6, -6] }}
              transition={{ duration: 5, repeat: Infinity }}
            >
              <img src={sticker} alt="" width={88} height={88} className="size-16 sm:size-24 drop-shadow-lg" />
            </motion.div>
            <motion.div
              className="absolute bottom-6 -right-2 sm:right-4 z-10"
              animate={{ y: [0, -14, 0], rotate: [8, -8, 8] }}
              transition={{ duration: 6, repeat: Infinity, delay: 0.5 }}
            >
              <img src={sticker} alt="" width={64} height={64} className="size-12 sm:size-20 drop-shadow-lg" />
            </motion.div>

            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 16, delay: 0.1 }}
              className="relative"
            >
              <div className="absolute inset-0 -z-10 blur-3xl rounded-full bg-primary/40 scale-90" aria-hidden />
              <motion.img
                src={mascot}
                alt="Cake Bin mascot bear"
                width={520}
                height={520}
                fetchPriority="high"
                className="w-64 sm:w-80 md:w-96 lg:w-[28rem] xl:w-[32rem] drop-shadow-[0_30px_50px_rgba(255,92,147,0.35)]"
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* BESTSELLERS */}
      <Section
        eyebrow="Most loved"
        title="Bestsellers"
        subtitle="Cakes our customers keep coming back for."
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {bestsellers.map((c, i) => <CakeCard key={c.id} cake={c} index={i} />)}
        </div>
      </Section>

      {/* PROMOTIONS */}
      <section id="promotions" className="px-4 sm:px-6 lg:px-10 mt-20">
        <div className="mx-auto max-w-7xl grid md:grid-cols-2 gap-6">
          {[
            { title: "Pink Hour", body: "Every day 3–5pm: 20% off all minis at any Cake Bin.", tag: "Daily" },
            { title: "Bestie Box", body: "Grab 2 signature slices, save ฿40 — share or don't 🤫", tag: "Limited" },
          ].map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="relative overflow-hidden rounded-3xl p-7 sm:p-9 bg-gradient-pink text-primary-foreground shadow-bubble"
            >
              <span className="sticker-chip !bg-card/95 !text-accent">{p.tag}</span>
              <h3 className="mt-4 font-display font-bold text-2xl sm:text-3xl">{p.title}</h3>
              <p className="mt-2 text-primary-foreground/90 max-w-sm">{p.body}</p>
              <Link to="/cakes" className="mt-5 inline-flex items-center gap-1 font-bold underline-offset-4 hover:underline">
                Shop now <ArrowRight className="size-4" />
              </Link>
              <div className="absolute -right-6 -bottom-6 size-40 rounded-full bg-white/15" />
              <div className="absolute -right-16 -bottom-16 size-56 rounded-full bg-white/10" />
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURED CATALOG */}
      <Section
        eyebrow="The menu"
        title="Featured Cakes"
        subtitle="Eight little jewels from the Cake Bin pastry kitchen."
        action={<Link to="/cakes" className="bubble-btn-soft text-sm">See all →</Link>}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
          {featured.map((c, i) => <CakeCard key={c.id} cake={c} index={i} />)}
        </div>
      </Section>

      {/* BRAND STORY */}
      <Section eyebrow="Our story" title="A little bin of joy">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4 text-foreground/75 text-base sm:text-lg leading-relaxed">
            <p>
              Cake Bin started as a single pink kiosk on a Bangkok side street — a sleepy
              corner that needed a little sweetness at 2 a.m.
            </p>
            <p>
              Today, our pastry team bakes every cake by hand each morning and quietly restocks
              every Bin before the city wakes up. Same recipes. Same fluffy sponge. Just easier to find.
            </p>
            <p className="font-display text-accent font-bold text-xl">
              Open 24/7. Always fresh. Always pink. 🍓
            </p>
          </div>
          <div className="relative">
            <motion.img
              src={mascot}
              alt=""
              width={400}
              height={400}
              className="size-64 sm:size-80 mx-auto"
              animate={{ rotate: [-3, 3, -3] }}
              transition={{ duration: 4, repeat: Infinity }}
            />
          </div>
        </div>
      </Section>

      {/* LOCATIONS */}
      <Section eyebrow="Find a Bin" title="Open 24/7, all year round" subtitle="More pink corners every month.">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { name: "Siam Square Bin", area: "Bangkok", note: "Inside Siam Sq Soi 7" },
            { name: "Thonglor Bin", area: "Bangkok", note: "Ground floor, Thonglor 10" },
            { name: "Asoke Bin", area: "Bangkok", note: "BTS Asoke exit 2" },
            { name: "Chatuchak Bin", area: "Bangkok", note: "Section 3, near gate 1" },
            { name: "Ari Bin", area: "Bangkok", note: "Phaholyothin Soi 7" },
            { name: "Ekkamai Bin", area: "Bangkok", note: "Ekkamai 21 community mall" },
          ].map((l) => (
            <motion.div
              key={l.name}
              whileHover={{ y: -4 }}
              className="bg-card rounded-3xl p-5 border-2 border-secondary/50 shadow-card flex items-start gap-3"
            >
              <div className="size-11 rounded-2xl bg-secondary text-accent grid place-items-center shrink-0">
                <MapPin className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold">{l.name}</p>
                <p className="text-sm text-foreground/60">{l.area}</p>
                <p className="text-xs text-foreground/50 mt-1">{l.note}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq" eyebrow="Sweet questions" title="FAQ">
        <div className="max-w-3xl mx-auto space-y-3">
          {faqs.map((f, i) => (
            <details
              key={f.q}
              className="group bg-card rounded-3xl p-5 sm:p-6 border-2 border-secondary/50 shadow-card open:border-primary/40"
              {...(i === 0 && { open: true })}
            >
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none">
                <span className="font-display font-bold text-base sm:text-lg">{f.q}</span>
                <ChevronDown className="size-5 text-accent transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-foreground/70 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <SiteFooter />
    </>
  );
}

function Section({
  id, eyebrow, title, subtitle, action, children,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="px-4 sm:px-6 lg:px-10 mt-20 sm:mt-28">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            {eyebrow && <p className="text-accent font-bold text-sm uppercase tracking-wider">{eyebrow}</p>}
            <h2 className="mt-1 font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-balance">{title}</h2>
            {subtitle && <p className="mt-2 text-foreground/70 max-w-xl">{subtitle}</p>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}
