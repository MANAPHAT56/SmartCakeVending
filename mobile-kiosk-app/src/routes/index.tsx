import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, MapPin, Package, ScanLine } from "lucide-react";
import { useMemo, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import { PaymentModal } from "@/components/PaymentModal";
import { SuccessModal } from "@/components/SuccessModal";
import { getMachine, statusLabel, type MachineProduct } from "@/data/machines";

export const Route = createFileRoute("/")({
  head: ({ params }) => ({
    meta: [
      { title: `ตู้ #${params.machineId} — Cake Bin` },
      { name: "description", content: `เลือกซื้อสินค้าจากตู้ Cake Bin หมายเลข ${params.machineId}` },
    ],
  }),
  component: MachinePage,
});

const PAGE_SIZE = 12;

function MachinePage() {
  // const { machineId } = useParams({ from: "/" });
    const  machineId  = "cb0bb3f1-dacb-49ca-a600-84eea5389749";
  const machine = useMemo(() => getMachine(machineId), [machineId]);

  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<MachineProduct | null>(null);
  const [paying, setPaying] = useState<MachineProduct | null>(null);
  const [success, setSuccess] = useState<{ product: MachineProduct; at: Date } | null>(null);

  if (!machine) {
    return (
      <>
        <SiteHeader />
        <section className="px-4 py-20 text-center">
          <h1 className="font-display font-bold text-2xl">ไม่พบตู้ #{machineId}</h1>
          <p className="text-foreground/60 mt-2">ลองสแกน QR ใหม่อีกครั้ง</p>
          <Link to="/scan" className="bubble-btn mt-6 inline-flex">
            <ScanLine className="size-4" /> กลับไปสแกน
          </Link>
        </section>
        <SiteFooter />
      </>
    );
  }

  const status = statusLabel[machine.status];
  const totalPages = Math.max(1, Math.ceil(machine.products.length / PAGE_SIZE));
  const visible = machine.products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <SiteHeader />
      <section className="px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-16">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/scan"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground/70 hover:text-accent"
          >
            <ArrowLeft className="size-4" /> สแกนตู้อื่น
          </Link>

          <div className="mt-4 rounded-3xl bg-card border-4 border-secondary shadow-card p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="font-display font-bold text-2xl sm:text-3xl">{machine.name}</h1>
                <p className="text-foreground/60 text-sm mt-1 inline-flex items-center gap-1.5">
                  <MapPin className="size-4" /> {machine.location} · Machine #{machine.id}
                </p>
              </div>
              <span
                className={`inline-flex w-fit items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border ${status.cls}`}
              >
                <span className="size-2 rounded-full bg-current animate-pulse" />
                สถานะ: {status.th}
              </span>
            </div>
          </div>

          {machine.products.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {visible.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} onClick={() => setSelected(p)} />
                ))}
              </div>

              {totalPages > 1 && (
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              )}
            </>
          )}
        </div>
      </section>
      <SiteFooter />

      {selected && (
        <ProductDetailModal
          product={selected}
          onClose={() => setSelected(null)}
          onBuy={() => {
            setPaying(selected);
            setSelected(null);
          }}
        />
      )}

      {paying && (
        <PaymentModal
          product={paying}
          machineId={machine.id}
          onClose={() => setPaying(null)}
          onSuccess={() => {
            setSuccess({ product: paying, at: new Date() });
            setPaying(null);
          }}
        />
      )}

      {success && (
        <SuccessModal
          product={success.product}
          machineId={machine.id}
          timestamp={success.at}
          onClose={() => setSuccess(null)}
        />
      )}
    </>
  );
}

function ProductCard({
  product,
  index,
  onClick,
}: {
  product: MachineProduct;
  index: number;
  onClick: () => void;
}) {
  const out = product.stock <= 0;
  return (
    <motion.button
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="text-left bg-card rounded-3xl border-2 border-secondary/60 hover:border-primary/60 shadow-card overflow-hidden transition-colors disabled:opacity-60"
      disabled={out}
    >
      <div className="relative aspect-square overflow-hidden bg-secondary/30">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="size-full object-cover"
        />
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-card/90 backdrop-blur text-[10px] font-bold text-foreground/70">
          {product.slot}
        </span>
        {out && (
          <span className="absolute inset-0 grid place-items-center bg-foreground/40 text-white font-display font-bold">
            สินค้าหมด
          </span>
        )}
      </div>
      <div className="p-3 sm:p-4">
        <p className="font-display font-bold text-sm sm:text-base line-clamp-2 leading-snug">
          {product.name}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-display font-bold text-accent text-lg">฿{product.price}</span>
          <span className="text-[11px] text-foreground/60 inline-flex items-center gap-1">
            <Package className="size-3" />
            {out ? "หมด" : `เหลือ ${product.stock}`}
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="size-10 rounded-full border-2 border-secondary bg-card font-bold disabled:opacity-40"
      >
        ‹
      </button>
      {Array.from({ length: totalPages }).map((_, i) => {
        const n = i + 1;
        const active = n === page;
        return (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={`size-10 rounded-full font-bold ${
              active
                ? "bg-gradient-pink text-primary-foreground shadow-bubble"
                : "bg-card border-2 border-secondary text-foreground/70 hover:border-primary/60"
            }`}
          >
            {n}
          </button>
        );
      })}
      <button
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="size-10 rounded-full border-2 border-secondary bg-card font-bold disabled:opacity-40"
      >
        ›
      </button>
    </nav>
  );
}

function EmptyState() {
  return (
    <div className="mt-10 text-center rounded-3xl bg-card border-2 border-dashed border-secondary p-12">
      <div className="mx-auto size-16 rounded-full bg-secondary text-accent grid place-items-center mb-3">
        <Package className="size-7" />
      </div>
      <p className="font-display font-bold text-lg">ตู้นี้ยังไม่มีสินค้า</p>
      <p className="text-foreground/60 text-sm mt-1">กรุณาลองตู้อื่นในบริเวณใกล้เคียง</p>
    </div>
  );
}
