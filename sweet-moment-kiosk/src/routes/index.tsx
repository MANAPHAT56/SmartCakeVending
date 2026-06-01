import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/HomePage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cake Bin · Fresh Cake Anytime, Anywhere" },
      {
        name: "description",
        content:
          "Cake Bin premium cake vending kiosk. Pick a cake, scan, and enjoy — freshly made daily, available 24 hours.",
      },
      { property: "og:title", content: "Cake Bin · Premium Cake Vending" },
      {
        property: "og:description",
        content: "Fresh cake anytime, anywhere — premium vending kiosk experience.",
      },
    ],
  }),
  component: HomePage,
});
