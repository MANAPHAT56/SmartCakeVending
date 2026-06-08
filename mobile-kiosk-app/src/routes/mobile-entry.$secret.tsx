import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronRight,
  Home,
  Loader2,
  Package,
  Smartphone,
  Store,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MobileShell } from "@/components/MobileShell";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import { StatusBlock } from "@/components/StatusBlock";
import { CakeImage } from "@/components/CakeImage";
import { fetchMobileSessionBySecret, switchSessionToKiosk, cancelSessionKioskSwitch, createMobileCheckout } from "@/lib/api";
import { usePaymentWebSocket } from "@/hooks/usePaymentWebSocket";
import { useMachineSlots } from "@/hooks/useMachineSlots";
import { th } from "@/i18n/th";
import type { ApiSlot, MobileSessionResponse } from "@/types/api";

export const Route = createFileRoute("/mobile-entry/$secret")({
  head: () => ({
    meta: [
      { title: `${th.brand} · ชำระเงินผ่านมือถือ` },
      {
        name: "description",
        content: `เลือกวิธีชำระเงินสำหรับคำสั่งซื้อจากตู้ ${th.brand}`,
      },
    ],
  }),
  component: MobileEntryPage,
});

type ViewState =
  | "loading"
  | "catalog"
  | "detail"
  | "checkout"
  | "switching"
  | "paying"
  | "success"
  | "expired";

function MobileEntryPage() {
  const { secret } = Route.useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<MobileSessionResponse | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<ApiSlot | null>(null);
  const [view, setView] = useState<ViewState>("loading");
  const [error, setError] = useState<string | null>(null);
  const [successSeconds, setSuccessSeconds] = useState(10);

  const machineUuid = session?.machine?.machine_uuid ?? null;
  const slots = useMachineSlots(machineUuid);
  const isMachineUnavailable =
    slots.data != null &&
    (slots.data.machine.status !== "ACTIVE" || !slots.data.machine.is_online);

  const transactionId = session?.transaction_id;
  const { paymentStatus, connectionError } = usePaymentWebSocket(
    session?.machine?.machine_uuid,
    transactionId,
    Boolean(session && view !== "expired" && view !== "success"),
  );

  const activeSlots = useMemo(
    () => session?.slots.filter((slot) => slot.product && slot.stock_quantity > 0) ?? [],
    [session],
  );

  const load = useCallback(async () => {
    setView((prev) => (prev === "catalog" || prev === "expired" ? "loading" : prev));
    setError(null);

    try {
      const result = await fetchMobileSessionBySecret(secret);
      const transactionSlot =
        result.slots.find((slot) => slot.slot_number === result.transaction.slot_number) ??
        result.slots.find((slot) => slot.product && slot.stock_quantity > 0) ??
        null;

      setSession(result);
      setSelectedSlot((prev) => prev ?? transactionSlot);
      setView((prev) => (prev === "loading" ? "catalog" : prev));
    } catch (err) {
      const apiError = err as Error & { status?: number; code?: string };
      if (apiError.status === 410 || apiError.code === "MOBILE_SESSION_EXPIRED") {
        setView("expired");
        return;
      }
      setError(apiError.message);
      setView("expired");
    }
  }, [secret]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (paymentStatus === "SUCCEEDED") {
      setView((prev) => (prev !== "success" ? "success" : prev));
    } else if (paymentStatus === "FAILED" || paymentStatus === "CANCELLED") {
      setView((prev) => {
        if (prev === "switching" || prev === "paying" || prev === "checkout") {
          setError(th.paymentNotCompleted);
          return "checkout";
        }
        return prev;
      });
    } else if (paymentStatus === "INVALIDATED") {
      setError("ขออภัย สินค้าในตู้อาจมีการเปลี่ยนแปลง กรุณาสแกน QR ใหม่ที่หน้าตู้");
      setView("expired");
    }
  }, [paymentStatus]);

  useEffect(() => {
    if (view !== "success") return;

    setSuccessSeconds(10);
    const countdown = window.setInterval(() => {
      setSuccessSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    const reset = window.setTimeout(() => {
      setView("expired");
      setSession(null);
      setSelectedSlot(null);
    }, 10000);

    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(reset);
    };
  }, [view]);

  useEffect(() => {
    const currentSessionId = session?.session_id;
    const isSwitching = view === "switching";

    const handleUnload = () => {
      if (currentSessionId && isSwitching) {
        navigator.sendBeacon(`/api/mobile/sessions/${encodeURIComponent(currentSessionId)}/cancel-switch-to-kiosk`);
      }
    };

    window.addEventListener("beforeunload", handleUnload);

    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      if (currentSessionId && isSwitching) {
        fetch(`/api/mobile/sessions/${encodeURIComponent(currentSessionId)}/cancel-switch-to-kiosk`, {
          method: "POST",
          keepalive: true,
        }).catch(() => {});
      }
    };
  }, [session, view]);

  function handleBack() {
    if (view === "checkout" || view === "switching" || view === "paying") {
      if (session && (view === "switching" || view === "paying" || view === "checkout")) {
        cancelSessionKioskSwitch(session.session_id).catch(() => {});
      }
      setView("catalog");
      return;
    }
    if (view === "detail") {
      setView("catalog");
    }
  }

  async function handleSwitchToKiosk() {
    if (!session || !selectedSlot) return;
    setView("switching");
    setError(null);

    try {
      const isOriginalSlot = selectedSlot.slot_number === session.transaction.slot_number;
      let targetSessionId = session.session_id;
      let newSecret = null;

      if (!isOriginalSlot) {
        const result = await createMobileCheckout(session.machine.machine_uuid, selectedSlot.slot_number);
        if (result.mobile_session?.session_id) {
          targetSessionId = result.mobile_session.session_id;
          newSecret = result.mobile_session.secret;
        }
      }

      const response = await switchSessionToKiosk(targetSessionId);
      if (!response.delivered) {
        throw new Error(th.paymentNotCompleted || "ตู้ไม่พร้อมรับคำสั่งซื้อ กรุณาสแกน QR ใหม่ที่หน้าตู้");
      }

      if (newSecret) {
        navigate({ to: "/mobile-entry/$secret", params: { secret: newSecret }, replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : th.switchToKioskFailed);
      if (err instanceof Error && (err.message === th.paymentNotCompleted || err.message.includes("กรุณาสแกน"))) {
        setView("expired");
      } else {
        setView("checkout");
      }
    }
  }

  async function handlePayOnline() {
    if (!session || !selectedSlot) return;
    setError(null);

    const isOriginalSlot = selectedSlot.slot_number === session.transaction.slot_number;

    if (!isOriginalSlot) {
      setView("switching");
      try {
        const result = await createMobileCheckout(session.machine.machine_uuid, selectedSlot.slot_number);
        if (result.mobile_session?.secret) {
          navigate({ to: "/mobile-entry/$secret", params: { secret: result.mobile_session.secret }, replace: true });
          setView("paying");
          return;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "ไม่สามารถสร้างคำสั่งซื้อใหม่ได้");
        setView("checkout");
        return;
      }
    }

    if (!session.payment?.promptpay?.image_url_png && !session.payment?.promptpay?.image_url_svg) {
      setError(th.promptPayUnavailable);
      return;
    }

    setView("paying");
  }

  if (view === "loading") {
    return (
      <MobileShell page={{ name: "catalog" }}>
        <StatusBlock state="loading" message={th.loadingSession} />
      </MobileShell>
    );
  }

  if (view === "expired" || !session) {
    return (
      <MobileShell page={{ name: "catalog" }}>
        <ExpiredState message={error} />
      </MobileShell>
    );
  }

  const selectedProduct = selectedSlot?.product;
  const isOriginalSlot = selectedSlot?.slot_number === session.transaction.slot_number;
  const amount = isOriginalSlot ? (session.transaction.amount ?? selectedProduct?.price ?? 0) : (selectedProduct?.price ?? 0);

  const shellPage =
    view === "catalog"
      ? { name: "catalog" as const }
      : {
          name: "detail" as const,
          slotNumber: selectedSlot?.slot_number ?? session.transaction.slot_number,
        };

  return (
    <MobileShell
      machine={session.machine}
      page={shellPage}
      onBack={view !== "catalog" && view !== "success" ? handleBack : undefined}
    >
      {view === "success" ? (
        <SuccessState seconds={successSeconds} onHome={() => setView("expired")} />
      ) : view === "paying" ? (
        <section className="flex flex-1 flex-col gap-4">
          <OrderSummary slot={selectedSlot} amount={amount} />
          <PromptPayPaymentState session={session} connectionError={connectionError} />
        </section>
      ) : view === "checkout" || view === "switching" ? (
        <section className="flex flex-1 flex-col gap-4">
          <OrderSummary slot={selectedSlot} amount={amount} />

          <div className="mt-auto rounded-3xl border-2 border-secondary bg-card p-4 shadow-card">
            <p className="text-xs font-bold uppercase tracking-wide text-accent">
              {th.checkoutAction}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-foreground">
              {th.choosePayment}
            </h2>

            <div className="mt-5 grid gap-3">
              <button
                type="button"
                disabled={view === "switching"}
                onClick={handlePayOnline}
                className="bubble-btn flex items-center justify-center gap-2 px-5 text-base disabled:opacity-60"
              >
                <Smartphone size={20} />
                {th.payOnMobile}
              </button>

              <button
                type="button"
                disabled={view === "switching"}
                onClick={handleSwitchToKiosk}
                className="bubble-btn-soft flex items-center justify-center gap-2 px-5 text-base disabled:opacity-60"
              >
                {view === "switching" ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Store size={20} />
                )}
                {th.payAtKiosk}
              </button>
            </div>

            {(error || connectionError) && (
              <p className="mt-4 text-sm font-bold text-destructive">
                {error ?? connectionError}
              </p>
            )}
          </div>
        </section>
      ) : (
        /* ── catalog view ── */
        <section className="flex flex-1 flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-accent">
                {th.availableAtKiosk}
              </p>
              <h2 className="font-display text-xl font-bold text-foreground">{th.products}</h2>
            </div>
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-accent">
              {th.inStock(activeSlots.length)}
            </span>
          </div>

          {/* 2-column slot grid */}
          <div className="grid grid-cols-2 gap-3">
            {activeSlots.map((slot) => (
              <SlotCard
                key={slot.slot_number}
                slot={slot}
                onClick={() => {
                  setSelectedSlot(slot);
                  setView("detail");
                }}
              />
            ))}
          </div>

          <p className="mt-auto text-center text-xs font-semibold text-foreground/50">
            {th.tapToViewBeforeBuy}
          </p>
        </section>
      )}

      <ProductDetailModal
        slot={view === "detail" ? selectedSlot : null}
        onClose={() => setView("catalog")}
        onBuy={() => setView("checkout")}
      />

      {/* ── Machine unavailable blocking overlay ── */}
      {isMachineUnavailable && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-md">
          <div className="mx-8 w-full max-w-sm rounded-3xl border-2 border-secondary bg-card px-8 py-12 text-center shadow-card">
            <div className="mx-auto grid size-20 place-items-center rounded-full bg-destructive/10 text-destructive">
              <XCircle size={48} strokeWidth={1.5} />
            </div>
            <h2 className="mt-6 font-display text-3xl font-bold text-foreground">
              ขออภัย
            </h2>
            <p className="mt-3 text-base font-semibold text-foreground/70 leading-relaxed">
              ขณะนี้ตู้อยู่ในสถานะ
              <br />
              ไม่พร้อมให้บริการ
            </p>
            <div className="mt-5 h-px bg-secondary" />
            <p className="mt-5 text-sm font-medium text-foreground/40">
              กรุณารอสักครู่ ระบบกำลังตรวจสอบ...
            </p>
          </div>
        </div>
      )}
    </MobileShell>
  );
}

/* ── SlotCard: square image + info below ── */
function SlotCard({ slot, onClick }: { slot: ApiSlot; onClick: () => void }) {
  const product = slot.product;
  const outOfStock = product != null && slot.stock_quantity === 0;

  const borderCls = !product
    ? "border-dashed border-secondary/60 bg-secondary/20"
    : outOfStock
      ? "border-destructive/30 bg-destructive/5"
      : slot.stock_quantity <= 2
        ? "border-accent/40 bg-accent/5"
        : "border-secondary/50 bg-card";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col rounded-2xl border-2 text-left transition active:scale-[0.98] overflow-hidden ${borderCls}`}
    >
      {/* ── square image area ── */}
      {product ? (
        <div className="relative w-full aspect-square">
          <CakeImage
            src={product.image_url ?? ""}
            alt={product.name}
            className="absolute inset-0 w-full h-full rounded-none"
          />
          {/* slot number badge overlaid on image */}
          <span className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-lg bg-white/80 backdrop-blur-sm font-display text-xs font-bold text-accent shadow-sm">
            {slot.slot_number}
          </span>
        </div>
      ) : (
        <div className="relative w-full aspect-square bg-secondary/30 grid place-items-center">
          <span className="text-foreground/30 text-xs font-semibold">ช่องว่าง</span>
          <span className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-lg bg-secondary font-display text-xs font-bold text-accent">
            {slot.slot_number}
          </span>
        </div>
      )}

      {/* ── product info ── */}
      {product && (
        <div className="p-3 flex flex-col gap-0.5">
          <p className="truncate font-display text-sm font-bold text-foreground leading-tight">
            {product.name}
          </p>
          <p className="font-display text-base font-bold text-accent">฿{product.price}</p>
          <p className="text-xs font-semibold mt-0.5">
            {outOfStock ? (
              <span className="text-destructive">หมดแล้ว</span>
            ) : slot.stock_quantity <= 2 ? (
              <span className="text-accent">เหลือ {slot.stock_quantity} ชิ้น</span>
            ) : (
              <span className="text-success">มี {slot.stock_quantity} ชิ้น</span>
            )}
          </p>
        </div>
      )}
    </button>
  );
}

function PromptPayPaymentState({
  session,
  connectionError,
}: {
  session: MobileSessionResponse;
  connectionError?: string | null;
}) {
  const promptPayImage =
    session.payment?.promptpay?.image_url_png ?? session.payment?.promptpay?.image_url_svg;

  return (
    <div className="mt-auto rounded-3xl border-2 border-secondary bg-card p-5 text-center shadow-card">
      <p className="text-xs font-bold uppercase tracking-wide text-accent">
        {th.promptPayPayment}
      </p>
      <h2 className="mt-1 font-display text-2xl font-bold text-foreground">
        {th.scanBankingApp}
      </h2>
      <div className="mx-auto mt-5 w-fit rounded-3xl bg-secondary/50 p-3">
        {promptPayImage ? (
          <img
            src={promptPayImage}
            alt={th.promptPayQr}
            width={260}
            height={260}
            className="size-64 rounded-2xl bg-white"
          />
        ) : (
          <div className="grid size-64 place-items-center rounded-2xl bg-white text-sm font-bold text-destructive">
            {th.qrUnavailable}
          </div>
        )}
      </div>
      <p className="mt-4 text-sm font-semibold text-foreground/60">{th.waitingConfirmation}</p>
      <p className="mt-2 text-xs font-bold text-foreground/50">
        {th.transaction(
          session.transaction_id,
          session.payment?.status ?? session.transaction.payment_status,
        )}
      </p>
      {connectionError && (
        <p className="mt-3 text-sm font-bold text-destructive">{connectionError}</p>
      )}
    </div>
  );
}

function OrderSummary({ slot, amount }: { slot: ApiSlot | null; amount: number }) {
  const product = slot?.product;
  const outOfStock = product != null && (slot?.stock_quantity ?? 0) === 0;
  const lowStock = product != null && !outOfStock && (slot?.stock_quantity ?? 0) <= 2;

  const borderCls = outOfStock
    ? "border-destructive/30 bg-destructive/5"
    : lowStock
      ? "border-accent/40 bg-accent/5"
      : "border-secondary/50 bg-card";

  return (
    <div className={`rounded-3xl border-2 p-4 shadow-card ${borderCls}`}>
      <div className="flex items-center gap-4">
        <ProductImage slot={slot} large />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-accent">{th.currentOrder}</p>
          <h2 className="mt-1 truncate font-display text-xl font-bold text-foreground">
            {slot?.product?.name ?? th.selectedProduct}
          </h2>
          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-foreground/60">
            <Package size={14} />
            {th.slot(slot?.slot_number ?? "-")}
          </p>
        </div>
        <p className="font-display text-2xl font-bold text-accent">฿{amount}</p>
      </div>
    </div>
  );
}

function ProductImage({ slot, large = false }: { slot: ApiSlot | null; large?: boolean }) {
  const size = large ? "size-20 rounded-2xl" : "size-14 rounded-xl";
  const image = slot?.product?.image_url;

  if (!image) {
    return (
      <div className={`${size} grid shrink-0 place-items-center bg-secondary text-accent`}>
        <Package size={large ? 28 : 22} />
      </div>
    );
  }

  return (
    <CakeImage
      src={image}
      alt={slot?.product?.name ?? ""}
      className={`${size} shrink-0`}
    />
  );
}

function SuccessState({ seconds, onHome }: { seconds: number; onHome: () => void }) {
  return (
    <section className="grid flex-1 place-items-center text-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border-2 border-success/40 bg-card p-6 shadow-card"
      >
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-success text-success-foreground shadow-bubble">
          <CheckCircle2 size={42} />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold text-foreground">
          {th.paymentSuccess}
        </h2>
        <p className="mt-2 text-sm font-semibold text-foreground/60">
          {th.kioskOpening(seconds)}
        </p>
        <button
          type="button"
          onClick={onHome}
          className="bubble-btn mt-6 inline-flex items-center justify-center gap-2 px-5"
        >
          <Home size={18} />
          {th.backHome}
        </button>
      </motion.div>
    </section>
  );
}

function ExpiredState({ message }: { message?: string | null }) {
  return (
    <div className="grid flex-1 place-items-center py-16 text-center">
      <div className="rounded-3xl border-2 border-secondary/50 bg-card p-6 shadow-card">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
          <XCircle size={30} />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-foreground">
          {th.sessionExpired}
        </h1>
        <p className="mt-2 text-sm font-bold text-foreground/70">{th.sessionExpiredDesc}</p>
        {message && <p className="mt-3 text-xs font-semibold text-destructive">{message}</p>}
      </div>
    </div>
  );
}