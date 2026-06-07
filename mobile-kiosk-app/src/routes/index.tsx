import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileShell } from "@/components/MobileShell";
import { StatusBlock } from "@/components/StatusBlock";
import { fetchCurrentMobileSession } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cake Bin Mobile Session" },
      {
        name: "description",
        content: "Mobile checkout session for Cake Bin kiosk orders.",
      },
    ],
  }),
  component: MobileSessionGate,
});

function MobileSessionGate() {
  const navigate = useNavigate();
  const [state, setState] = useState<"loading" | "expired">("loading");

  useEffect(() => {
    let cancelled = false;

    async function validateCookieSession() {
      try {
        const session = await fetchCurrentMobileSession();
        if (cancelled) return;

        await navigate({
          to: "/mobile-entry/$secret",
          params: { secret: session.secret },
          replace: true,
        });
      } catch {
        if (!cancelled) {
          setState("expired");
        }
      }
    }

    void validateCookieSession();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <MobileShell page={{ name: "catalog" }}>
      <StatusBlock
        state={state === "loading" ? "loading" : "empty"}
        message={
          state === "loading"
            ? "Checking mobile session..."
            : "Session Expired. Please scan a new QR code at the Kiosk via the mobile menu."
        }
      />
    </MobileShell>
  );
}
