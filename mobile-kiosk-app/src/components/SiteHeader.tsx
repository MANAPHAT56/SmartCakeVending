import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import mascot from "@/assets/mascot.png";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/75 border-b border-secondary/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 h-16 sm:h-20 flex items-center">
        <Link to="/" className="flex items-center gap-2 group">
          <motion.img
            src={mascot}
            alt="มาสคอต บ้านกล่องเค้ก"
            width={48}
            height={48}
            className="size-10 sm:size-12 drop-shadow-[0_4px_10px_rgba(255,92,147,0.35)]"
            whileHover={{ rotate: [-5, 5, -5, 0], transition: { duration: 0.6 } }}
          />
          <span className="font-display font-bold text-xl sm:text-2xl tracking-tight">
            บ้านกล่อง<span className="text-accent">เค้ก</span>
          </span>
        </Link>
      </div>
    </header>
  );
}