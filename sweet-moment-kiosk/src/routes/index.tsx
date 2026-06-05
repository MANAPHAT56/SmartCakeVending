import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/HomePage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "บ้านกล่องเค้ก · Fresh Cake Anytime, Anywhere" },
      {
        name: "description",
        content:
          "บ้านกล่องเค้ก premium cake vending kiosk. Pick a cake, scan, and enjoy — freshly made daily, available 24 hours.",
      },
      { property: "og:title", content: "บ้านกล่องเค้ก · Premium Cake Vending" },
      {
        property: "og:description",
        content: "Fresh cake anytime, anywhere — premium vending kiosk experience.",
      },
    ],
  }),
  component: HomePage,
});
