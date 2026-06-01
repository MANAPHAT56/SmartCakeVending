import { Link } from "@tanstack/react-router";
import { Instagram, Facebook, Twitter, Heart } from "lucide-react";
import mascot from "@/assets/mascot.png";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-gradient-to-b from-transparent to-secondary/60 border-t border-secondary/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-14 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <img src={mascot} alt="" width={56} height={56} className="size-14" />
            <span className="font-display font-bold text-2xl">Cake <span className="text-accent">Bin</span></span>
          </div>
          <p className="mt-4 max-w-sm text-foreground/70">
            Fresh cake anytime, anywhere. From our pastry kitchen to your nearest Cake Bin — open 24/7.
          </p>
          <div className="mt-5 flex gap-2">
            {[Instagram, Facebook, Twitter].map((Icon, i) => (
              <a key={i} href="#" aria-label="social" className="size-11 grid place-items-center rounded-full bg-card shadow-card text-accent hover:scale-110 transition-transform">
                <Icon className="size-5" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="font-display font-bold mb-3">Shop</h4>
          <ul className="space-y-2 text-foreground/70">
            <li><Link to="/cakes" className="hover:text-accent">All Cakes</Link></li>
            <li><Link to="/cakes" className="hover:text-accent">Bestsellers</Link></li>
            <li><Link to="/cakes" className="hover:text-accent">Seasonal</Link></li>
            <li><Link to="/cakes" className="hover:text-accent">Gift Boxes</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-display font-bold mb-3">Brand</h4>
          <ul className="space-y-2 text-foreground/70">
            <li><Link to="/about" className="hover:text-accent">Our Story</Link></li>
            <li><Link to="/locations" className="hover:text-accent">Find a Bin</Link></li>
            <li><a href="#faq" className="hover:text-accent">FAQ</a></li>
            <li><a href="#" className="hover:text-accent">Contact</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-secondary/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-5 text-sm text-foreground/60 flex flex-wrap gap-2 justify-between items-center">
          <p>© {new Date().getFullYear()} Cake Bin. All rights reserved.</p>
          <p className="inline-flex items-center gap-1">Baked with <Heart className="size-4 fill-accent text-accent" /> in Bangkok</p>
        </div>
      </div>
    </footer>
  );
}
