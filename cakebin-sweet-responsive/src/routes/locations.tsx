import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { MapPin, Navigation, Clock } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/locations")({
  head: () => ({
    meta: [
      { title: "Find a Cake Bin — Locations" },
      { name: "description", content: "Find your nearest Cake Bin kiosk. Open 24/7, all year round across Bangkok." },
      { property: "og:title", content: "Find a Cake Bin" },
      { property: "og:description", content: "All Cake Bin locations across Bangkok — open 24/7." },
    ],
  }),
  component: LocationsPage,
});

const locations = [
  { name: "Siam Square Bin", area: "Pathum Wan", address: "Siam Sq Soi 7, Bangkok 10330", hours: "24/7" },
  { name: "Thonglor Bin", area: "Watthana", address: "Thonglor 10, Sukhumvit 55, Bangkok 10110", hours: "24/7" },
  { name: "Asoke Bin", area: "Watthana", address: "BTS Asoke exit 2, Bangkok 10110", hours: "24/7" },
  { name: "Chatuchak Bin", area: "Chatuchak", address: "JJ Section 3, near gate 1, Bangkok 10900", hours: "Fri–Sun" },
  { name: "Ari Bin", area: "Phaya Thai", address: "Phaholyothin Soi 7, Bangkok 10400", hours: "24/7" },
  { name: "Ekkamai Bin", area: "Watthana", address: "Ekkamai 21 community mall, Bangkok 10110", hours: "24/7" },
];

function LocationsPage() {
  return (
    <>
      <SiteHeader />
      <section className="px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-accent font-bold text-sm uppercase tracking-wider">Find a Bin</p>
            <h1 className="mt-2 font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-balance">
              A pink corner near you.
            </h1>
            <p className="mt-3 text-foreground/70">
              All Cake Bins are open 24/7 with fresh restocks every morning.
            </p>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {locations.map((l, i) => (
              <motion.div
                key={l.name}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="bg-card rounded-3xl p-6 border-2 border-secondary/50 shadow-card hover:border-primary/50 transition-colors"
              >
                <div className="size-12 rounded-2xl bg-gradient-pink text-primary-foreground grid place-items-center shadow-bubble">
                  <MapPin className="size-5" />
                </div>
                <h3 className="mt-4 font-display font-bold text-xl">{l.name}</h3>
                <p className="text-sm text-foreground/60">{l.area}</p>
                <p className="mt-3 text-sm text-foreground/70">{l.address}</p>
                <p className="mt-2 text-xs font-bold text-success inline-flex items-center gap-1">
                  <Clock className="size-3.5" /> {l.hours}
                </p>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(l.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 text-accent font-bold text-sm hover:underline"
                >
                  <Navigation className="size-4" /> Directions
                </a>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
