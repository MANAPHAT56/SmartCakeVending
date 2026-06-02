import { createFileRoute } from "@tanstack/react-router";
import { Loader2, RefreshCw } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MachineCard } from "@/components/MachineCard";
import { useMachines } from "@/hooks/useMachines";

export const Route = createFileRoute("/locations/")({
  head: () => ({
    meta: [
      { title: "ค้นหาตู้ Cake Bin — จุดตั้งตู้" },
      {
        name: "description",
        content: "ค้นหาตู้ Cake Bin ทุกจุด ดูสต็อกสินค้าในตู้ก่อนไปซื้อ",
      },
      { property: "og:title", content: "ค้นหาตู้ Cake Bin" },
      { property: "og:description", content: "ดูตู้ทั้งหมดและสต็อกสินค้าในแต่ละตู้" },
    ],
  }),
  component: LocationsPage,
});

function LocationsPage() {
  const { machines, loading, error, reload } = useMachines();

  return (
    <>
      <SiteHeader />
      <section className="px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-accent font-bold text-sm uppercase tracking-wider">ค้นหาตู้</p>
            <h1 className="mt-2 font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-balance">
              เลือกตู้ที่อยากไป
            </h1>
            <p className="mt-3 text-foreground/70">
              แตะดูรายละเอียดตู้เพื่อเช็กว่ามีสินค้าอะไร เหลือเท่าไหร่ หรือหมดแล้วหรือยัง
              <br />
              <span className="text-sm">ชำระเงินได้ที่หน้าจอตู้เท่านั้น</span>
            </p>
          </div>

          {error && (
            <div className="mt-10 text-center">
              <p className="text-destructive font-semibold">{error}</p>
              <button type="button" onClick={reload} className="bubble-btn-soft mt-4 inline-flex items-center gap-2">
                <RefreshCw className="size-4" /> ลองใหม่
              </button>
            </div>
          )}

          {loading ? (
            <div className="mt-14 flex justify-center">
              <Loader2 className="size-10 animate-spin text-accent" />
            </div>
          ) : machines.length === 0 ? (
            <p className="mt-14 text-center text-foreground/60">ยังไม่มีตู้ในระบบ</p>
          ) : (
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {machines.map((m, i) => (
                <MachineCard key={m.machine_uuid} machine={m} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
