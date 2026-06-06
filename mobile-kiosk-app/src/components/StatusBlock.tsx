import { Loader2, RefreshCw } from "lucide-react";

type Props = {
  state: "loading" | "error" | "empty";
  message: string;
  onRetry?: () => void;
};

export function StatusBlock({ state, message, onRetry }: Props) {
  return (
    <div className="grid flex-1 place-items-center py-16 text-center">
      <div className="rounded-3xl border-2 border-secondary/50 bg-card p-6 shadow-card">
        {state === "loading" ? (
          <Loader2 className="mx-auto size-10 animate-spin text-accent" />
        ) : (
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-2xl">
            🍓
          </div>
        )}
        <p className="mt-4 text-sm font-bold text-foreground/70">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="bubble-btn-soft mt-5 inline-flex items-center justify-center gap-2 px-5"
          >
            <RefreshCw size={16} />
            ลองใหม่
          </button>
        )}
      </div>
    </div>
  );
}
