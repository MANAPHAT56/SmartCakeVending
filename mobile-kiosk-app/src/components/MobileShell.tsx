import { ArrowLeft, MapPin,CakeSlice } from "lucide-react";
import type { MobileMachine } from "@/types/api";
import type { Page } from "@/lib/navigation";
import { th } from "@/i18n/th";

type Props = {
  machine?: MobileMachine | null;
  page: Page;
  onBack?: () => void;
  children: React.ReactNode;
};

export function MobileShell({ machine, page, onBack, children }: Props) {
  const showBack = page.name !== "catalog";

  return (
    <main className="mobile-shell bg-gradient-hero">
      <div className="mx-auto flex min-h-[calc(100svh-2rem)] w-full max-w-md flex-col">
        <header className="flex shrink-0 items-center gap-3 pb-4">
          {showBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={th.back}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-accent shadow-card active:scale-95"
            >
              <ArrowLeft size={20} />
            </button>
          ) : (
            <div className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-pink text-lg shadow-bubble">
              <CakeSlice size={24} />
            </div>
          )}

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-accent">
              {th.brandMobile}
            </p>
            <h1 className="truncate font-display text-xl font-bold text-foreground">
              {machine?.name ?? th.kioskOrder}
            </h1>
            {machine?.location && (
              <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs font-semibold text-foreground/60">
                <MapPin size={12} className="shrink-0" />
                <span className="truncate">{machine.location}</span>
              </p>
            )}
          </div>
        </header>

        {children}
      </div>
    </main>
  );
}
