import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Heart, Sparkles, Cookie, Award } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Our Story — Cake Bin" },
      { name: "description", content: "From a single pink kiosk to a city full of Cake Bins. Meet the team baking fresh cake for Bangkok 24/7." },
      { property: "og:title", content: "Our Story — Cake Bin" },
      { property: "og:description", content: "From a single pink kiosk to a city full of Cake Bins." },
    ],
  }),
  component: AboutPage,
});

const values = [
  { icon: Heart, title: "Made with love", body: "Every cake is hand-finished by our pastry team — never machine-piped." },
  { icon: Cookie, title: "Always fresh", body: "Restocked daily before sunrise. Nothing stays in a Bin past 24 hours." },
  { icon: Sparkles, title: "Kawaii at heart", body: "Sweetness should feel like a hug. Our brand follows that rule." },
  { icon: Award, title: "Premium ingredients", body: "Hokkaido cream, Uji matcha, Alphonso mango. We don't cut corners." },
];

function AboutPage() {
  return (
    <>
      <SiteHeader />
      <section className="px-4 sm:px-6 lg:px-10 pt-10 sm:pt-16">
        <div className="mx-auto max-w-5xl text-center">
          <motion.img
            src={mascot}
            alt="Cake Bin mascot"
            width={240}
            height={240}
            className="mx-auto size-40 sm:size-56"
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          <h1 className="mt-6 font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-balance">
            A little bin of joy for every craving.
          </h1>
          <p className="mt-5 text-foreground/70 text-lg max-w-2xl mx-auto">
            We believe pastry shouldn't keep banker's hours. So we built the cutest little vending
            kiosk and stocked it with the prettiest cakes in town.
          </p>
        </div>

        <div className="mx-auto max-w-7xl mt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {values.map(({ icon: Icon, title, body }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="bg-card rounded-3xl p-6 border-2 border-secondary/50 shadow-card text-center"
            >
              <div className="mx-auto size-14 rounded-2xl bg-gradient-pink grid place-items-center text-primary-foreground shadow-bubble">
                <Icon className="size-6" />
              </div>
              <h3 className="mt-4 font-display font-bold text-lg">{title}</h3>
              <p className="mt-1 text-sm text-foreground/70">{body}</p>
            </motion.div>
          ))}
        </div>

        <div className="mx-auto max-w-3xl mt-20 bg-gradient-pink rounded-3xl p-10 text-center text-primary-foreground shadow-bubble">
          <h2 className="font-display font-bold text-3xl sm:text-4xl">Come say hi 🍓</h2>
          <p className="mt-3 max-w-xl mx-auto">Find your nearest Cake Bin and meet our mascot in real life.</p>
          <Link to="/locations" className="bubble-btn-soft mt-6">Find a Bin</Link>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
