import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
};

export function ProductImage({ src, alt, className, imageClassName }: Props) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  const trimmed = src?.trim() ?? "";
  const showImage = Boolean(trimmed) && !failed;

  return (
    <div className={cn("relative overflow-hidden bg-secondary", className)}>
      <div
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-secondary via-blush to-cream text-center",
          showImage && loaded ? "opacity-0" : "opacity-100",
        )}
        aria-hidden={showImage}
      >
        <span className="rounded-full bg-card/75 px-3 py-1 text-xs font-bold text-muted-foreground shadow-sm">
          Cake Bin
        </span>
        <span className="text-[11px] font-semibold text-muted-foreground/80">
          No image
        </span>
      </div>

      {showImage && (
        <img
          src={trimmed}
          alt={alt}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-200",
            loaded ? "opacity-100" : "opacity-0",
            imageClassName,
          )}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          loading="lazy"
          draggable={false}
        />
      )}
    </div>
  );
}
