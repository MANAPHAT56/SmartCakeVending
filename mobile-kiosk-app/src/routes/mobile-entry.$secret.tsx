import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Home,
  Loader2,
  Package,
  Smartphone,
  Store,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MobileShell } from "@/components/MobileShell";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import { StatusBlock } from "@/components/StatusBlock";
import { CakeImage } from "@/components/CakeImage";
import {
  fetchCurrentMobileSession,
  fetchMobileSessionBySecret,
  selectPaymentChannel,
  payCheckout,
  updateCheckoutSlot,
} from "@/lib/api";
import { usePaymentWebSocket } from "@/hooks/usePaymentWebSocket";
import type { PaymentEvent } from "@/hooks/usePaymentWebSocket";
import { useMachineSlots } from "@/hooks/useMachineSlots";
import { th } from "@/i18n/th";
import type { ApiSlot, CheckoutResult, MobileSessionResponse } from "@/types/api";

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

// ─── types ────────────────────────────────────────────────────────────────────

type ViewState =
  | "loading"
  | "catalog"
  | "detail"
  | "checkout"
  | "switching"
  | "paying"
  | "dispensing"
  | "complete"
  | "success"
  | "expired";

// ─── constants ────────────────────────────────────────────────────────────────

const PAYMENT_STATUS_POLL_MS = Math.max(
  1000,
  Number.parseInt(import.meta.env.VITE_PAYMENT_STATUS_POLL_MS ?? "3000", 10),
);

// ─── helpers ──────────────────────────────────────────────────────────────────

function normalizePaymentStatus(status: string | null | undefined) {
  if (!status) return null;
  const normalized = status.toUpperCase();
  if (normalized === "SUCCEEDED" || normalized === "SUCCESS" || normalized === "PAID")
    return "SUCCEEDED";
  if (normalized === "FAILED" || normalized === "PAYMENT_FAILED") return "FAILED";
  if (normalized === "CANCELED") return "CANCELLED";
  if (normalized === "EXPIRED") return "EXPIRED";
  return normalized;
}

function applyCheckoutUpdate(
  current: MobileSessionResponse,
  checkout: CheckoutResult,
  slotNumber: number,
): MobileSessionResponse {
  return {
    ...current,
    transaction: {
      ...current.transaction,
      amount: checkout.amount,
      payment_status: checkout.payment_status ?? current.transaction.payment_status,
      product_id: checkout.product.id,
      product_name: checkout.product.name,
      product_image_url: checkout.product.image_url,
      slot_number: slotNumber,
      unit_price: checkout.product.price,
    },
  };
}

// ─── page component ───────────────────────────────────────────────────────────

function MobileEntryPage() {
  const { secret } = Route.useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState<MobileSessionResponse | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<ApiSlot | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);
  const [view, setView] = useState<ViewState>("loading");
  const [error, setError] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [successSeconds, setSuccessSeconds] = useState(10);
  const [paymentPollingEnabled, setPaymentPollingEnabled] = useState(false);
  const [realtimeUnavailable, setRealtimeUnavailable] = useState(false);
  const openedRequestRef = useRef<number | null>(null);
  const sendOpenLockerRequestRef = useRef<(requestTransactionId: number) => boolean>(() => false);

  const machineUuid = session?.machine?.machine_uuid ?? null;
  const slots = useMachineSlots(machineUuid);
  const isMachineUnavailable =
    slots.data != null &&
    (slots.data.machine.status !== "ACTIVE" || !slots.data.machine.is_online);

  const transactionId = session?.transaction_id;

  // ─── WebSocket event handler ─────────────────────────────────────────────

  const handlePaymentEvent = useCallback(
    (event: PaymentEvent) => {
      if (event.type !== "CONNECTION_ERROR") {
        setConnectionError(null);
      }

      if (event.type === "CONNECTION_ERROR") {
        setConnectionError(event.message);
        setRealtimeUnavailable(true);
        return;
      }

      if (event.type === "CONNECTION_RESTORED") {
        setRealtimeUnavailable(false);
        setPaymentPollingEnabled(false);
        void slots.reload();
        return;
      }

      if (event.type === "KIOSK_CHECKOUT") {
        if (view !== "paying" && view !== "checkout") return;
        void slots.reload();
        setPaymentPollingEnabled(false);
        setError(null);
        setCheckoutResult(null);
        setView("catalog");
        return;
      }

      const { status } = event;

      if (status === "CART_UPDATED") {
        void slots.reload();
        return;
      }

      if (status === "SUCCEEDED") {
        void slots.reload();
        setPaymentPollingEnabled(false);
        setView((prev) => (prev !== "dispensing" && prev !== "complete" ? "dispensing" : prev));
        if (transactionId && openedRequestRef.current !== transactionId) {
          openedRequestRef.current = transactionId;
          window.setTimeout(() => {
            sendOpenLockerRequestRef.current(transactionId);
          }, 1000);
        }
        return;
      }

      if (status === "LOCKER_OPENED") {
        void slots.reload();
        setPaymentPollingEnabled(false);
        setView("complete");
        return;
      }

      if (status === "LOCKER_OPEN_FAILED") {
        setPaymentPollingEnabled(false);
        setError(event.message ?? th.wsError);
        setView("checkout");
        return;
      }

      if (status === "FAILED" || status === "CANCELLED") {
        setView((prev) => {
          if (prev === "switching" || prev === "paying" || prev === "checkout") {
            setPaymentPollingEnabled(false);
            setError(th.paymentNotCompleted);
            return "checkout";
          }
          return prev;
        });
        return;
      }

      if (status === "INVALIDATED") {
        setPaymentPollingEnabled(false);
        setError("Session ถูกยกเลิกจากตู้ กรุณาสแกน QR ใหม่");
        setView("expired");
        return;
      }

      if (status === "KIOSK_SWITCH_CANCELLED") {
        if (view === "checkout" && paymentPollingEnabled) {
          setPaymentPollingEnabled(false);
          setError(null);
        }
        return;
      }

      if (status === "EXPIRED") {
        setPaymentPollingEnabled(false);
        setError(th.sessionExpired);
        setView("expired");
        return;
      }
    },
    [paymentPollingEnabled, slots, transactionId, view],
  );

  const paymentWs = usePaymentWebSocket(
    machineUuid,
    transactionId,
    Boolean(session && view !== "expired"),
    handlePaymentEvent,
  );

  useEffect(() => {
    sendOpenLockerRequestRef.current = paymentWs.sendOpenLockerRequest;
  }, [paymentWs.sendOpenLockerRequest]);

  // ─── load session ────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    setView((prev) => (prev === "catalog" || prev === "expired" ? "loading" : prev));
    setError(null);

    try {
      const result = await fetchMobileSessionBySecret(secret);
      const transactionSlot =
        result.slots.find(
          (slot) =>
            Number(slot.slot_number) === Number(result.transaction?.slot_number),
        ) ??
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
    if (!selectedSlot || !slots.data?.slots.length) return;
    const freshSlot = slots.data.slots.find(
      (slot) => Number(slot.slot_number) === Number(selectedSlot.slot_number),
    );
    if (freshSlot && freshSlot !== selectedSlot) {
      setSelectedSlot(freshSlot);
    }
  }, [selectedSlot, slots.data]);

  // ─── session expiry timer ────────────────────────────────────────────────

  const expiresAt = session?.transaction?.expires_at ?? null;

  useEffect(() => {
    if (!expiresAt || view === "expired" || view === "success") return;

    const ms = new Date(expiresAt).getTime() - Date.now();
    if (ms <= 0) {
      setError(th.sessionExpired);
      setView("expired");
      return;
    }

    const timeout = window.setTimeout(() => {
      setError(th.sessionExpired);
      setView("expired");
    }, ms);

    return () => window.clearTimeout(timeout);
  }, [expiresAt, view]);

  // ─── sync session (HTTP polling fallback) ────────────────────────────────

  const syncCurrentSession = useCallback(async () => {
    if (!session || view === "loading" || view === "success" || view === "expired")
      return;

    try {
      const current = await fetchCurrentMobileSession();
      setSession(current);

      const transactionSlot =
        current.slots.find(
          (slot) =>
            Number(slot.slot_number) === Number(current.transaction?.slot_number),
        ) ?? null;

      if (
        transactionSlot &&
        (view === "checkout" || view === "switching" || view === "paying" || !selectedSlot)
      ) {
        setSelectedSlot(transactionSlot);
      }

      const status = normalizePaymentStatus(
        current.transaction?.payment_status ?? current.payment?.status,
      );

      if (status === "SUCCEEDED" || current.completed_at) {
        setPaymentPollingEnabled(false);
        setView("dispensing");
        if (transactionId && openedRequestRef.current !== transactionId) {
          openedRequestRef.current = transactionId;
          window.setTimeout(() => {
            sendOpenLockerRequestRef.current(transactionId);
          }, 1000);
        }
      } else if (status === "FAILED" || status === "CANCELLED") {
        setPaymentPollingEnabled(false);
        setError(th.paymentNotCompleted);
        setView("checkout");
      } else if (status === "EXPIRED") {
        setPaymentPollingEnabled(false);
        setError(th.sessionExpired);
        setView("expired");
      }
    } catch {
      // WebSocket เป็น fast-path อยู่แล้ว polling นี้เป็นแค่ fallback
    }
  }, [session, view, selectedSlot, transactionId]);

  useEffect(() => {
    if (
      !session ||
      !paymentPollingEnabled ||
      !realtimeUnavailable ||
      (view !== "paying" && view !== "checkout")
    ) {
      return;
    }

    void syncCurrentSession();

    const interval = window.setInterval(() => {
      void syncCurrentSession();
    }, PAYMENT_STATUS_POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void syncCurrentSession();
      }
    };

    window.addEventListener("focus", syncCurrentSession);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", syncCurrentSession);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session, paymentPollingEnabled, realtimeUnavailable, syncCurrentSession, view]);

  // ─── success countdown ───────────────────────────────────────────────────

  useEffect(() => {
    if (view !== "complete" && view !== "success") return;

    setSuccessSeconds(view === "complete" ? 2 : 10);
    const countdown = window.setInterval(() => {
      setSuccessSeconds((v) => Math.max(0, v - 1));
    }, 1000);
    const reset = window.setTimeout(() => {
      setView("expired");
      setSession(null);
      setSelectedSlot(null);
    }, view === "complete" ? 2000 : 10000);

    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(reset);
    };
  }, [view]);

  // ─── actions ─────────────────────────────────────────────────────────────

  function handleBack() {
    if (view === "checkout" || view === "switching" || view === "paying") {
      selectPaymentChannel("mobile").catch(() => {});
      setPaymentPollingEnabled(false);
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
      const updated = await updateCheckoutSlot(selectedSlot.slot_number);
      setSession((prev) =>
        prev ? applyCheckoutUpdate(prev, updated, selectedSlot.slot_number) : prev,
      );

      await selectPaymentChannel("kiosk");
      setPaymentPollingEnabled(true);
      setView("checkout");
    } catch (err) {
      setError(err instanceof Error ? err.message : th.switchToKioskFailed);
      if (
        err instanceof Error &&
        (err.message === th.paymentNotCompleted || err.message.includes("กรุณาสแกน"))
      ) {
        setView("expired");
      } else {
        setView("checkout");
      }
    }
  }

  async function handlePayOnline() {
    if (!session || !selectedSlot) return;
    setError(null);
    setView("switching");

    try {
      const isOriginalSlot =
        Number(selectedSlot.slot_number) === Number(session.transaction?.slot_number);

      if (!isOriginalSlot) {
        const updated = await updateCheckoutSlot(selectedSlot.slot_number);
        setSession((prev) =>
          prev ? applyCheckoutUpdate(prev, updated, selectedSlot.slot_number) : prev,
        );
      }

      await selectPaymentChannel("mobile");
      const result = await payCheckout();
      setCheckoutResult(result);

      if (!result.promptpay?.image_url_png && !result.promptpay?.image_url_svg) {
        setError(th.promptPayUnavailable);
        setView("checkout");
        return;
      }

      setPaymentPollingEnabled(true);
      setView("paying");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ไม่สามารถสร้างคำสั่งซื้อใหม่ได้");
      setView("checkout");
    }
  }

  // ─── render ───────────────────────────────────────────────────────────────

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

  const displayedSlots = slots.data?.slots ?? session.slots ?? [];
  const activeSlots = displayedSlots.filter((slot) => slot.product != null);
  const selectedProduct = selectedSlot?.product;
  const isOriginalSlot =
    Number(selectedSlot?.slot_number) === Number(session.transaction?.slot_number);
  const amount = isOriginalSlot
    ? (session.transaction?.amount ?? selectedProduct?.price ?? 0)
    : (selectedProduct?.price ?? 0);

  const shellPage =
    view === "catalog"
      ? { name: "catalog" as const }
      : {
          name: "detail" as const,
          slotNumber: selectedSlot?.slot_number ?? session.transaction?.slot_number,
        };

  return (
    <MobileShell
      machine={session.machine}
      page={shellPage}
      expiresAt={session.transaction?.expires_at}
      onBack={view !== "catalog" && view !== "success" ? handleBack : undefined}
    >
      {view === "success" || view === "dispensing" || view === "complete" ? (
        <SuccessState
          seconds={successSeconds}
          state={view}
          onHome={() => setView("expired")}
        />
      ) : view === "paying" ? (
        <section className="flex flex-1 flex-col gap-4">
          <OrderSummary slot={selectedSlot} amount={amount} />
          <PromptPayPaymentState
            session={session}
            checkoutResult={checkoutResult}
            connectionError={connectionError}
          />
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
                {view === "switching" ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Smartphone size={20} />
                )}
                {th.payOnMobile}
              </button>

              <button
                type="button"
                disabled={view === "switching"}
                onClick={handleSwitchToKiosk}
                className="bubble-btn-soft flex items-center justify-center gap-2 px-5 text-base disabled:opacity-60"
              >
                <Store size={20} />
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
              <h2 className="font-display text-xl font-bold text-foreground">
                {th.products}
              </h2>
            </div>
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-accent">
              {th.inStock(activeSlots.length)}
            </span>
          </div>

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

// ─── sub-components ───────────────────────────────────────────────────────────

function SlotCard({ slot, onClick }: { slot: ApiSlot; onClick: () => void }) {
  const product = slot.product;
  const outOfStock = product != null && slot.stock_quantity === 0;

  const borderCls = !product
    ? "border-dashed border-secondary/60 bg-secondary/20"
    : outOfStock
      ? "border-destructive/30 bg-destructive/5"
      : "border-secondary/50 bg-card";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col rounded-2xl border-2 text-left transition active:scale-[0.98] overflow-hidden ${borderCls}`}
    >
      {product ? (
        <div className="relative w-full aspect-square">
          <CakeImage
            src={product.image_url ?? ""}
            alt={product.name}
            className="absolute inset-0 w-full h-full rounded-none"
          />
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

      {product && (
        <div className="p-3 flex flex-col gap-0.5">
          <p className="truncate font-display text-sm font-bold text-foreground leading-tight">
            {product.name}
          </p>
          <p className="font-display text-base font-bold text-accent">
            ฿{product.price}
          </p>
          <p className="text-xs font-semibold mt-0.5">
            {outOfStock ? (
              <span className="text-destructive">หมดแล้ว</span>
            ) : (
              <span className="text-success">มีสินค้า</span>
            )}
          </p>
        </div>
      )}
    </button>
  );
}

function PromptPayPaymentState({
  session,
  checkoutResult,
  connectionError,
}: {
  session: MobileSessionResponse;
  checkoutResult: CheckoutResult | null;
  connectionError?: string | null;
}) {
  const promptPayImage =
    checkoutResult?.promptpay?.image_url_png ??
    checkoutResult?.promptpay?.image_url_svg ??
    session.payment?.promptpay?.image_url_png ??
    session.payment?.promptpay?.image_url_svg;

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
      <p className="mt-4 text-sm font-semibold text-foreground/60">
        {th.waitingConfirmation}
      </p>
      <p className="mt-2 text-xs font-bold text-foreground/50">
        {th.transaction(
          session.transaction_id,
          checkoutResult?.payment_status ??
            session.transaction?.payment_status ??
            "PENDING",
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

  const borderCls = outOfStock
    ? "border-destructive/30 bg-destructive/5"
    : "border-secondary/50 bg-card";

  return (
    <div className={`rounded-3xl border-2 p-4 shadow-card ${borderCls}`}>
      <div className="flex items-center gap-4">
        <ProductImage slot={slot} large />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-accent">
            {th.currentOrder}
          </p>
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

function SuccessState({
  seconds,
  state,
  onHome,
}: {
  seconds: number;
  state: "success" | "dispensing" | "complete";
  onHome: () => void;
}) {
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
          {state === "complete" ? "เปิดช่องสินค้าเรียบร้อยแล้ว" : th.paymentSuccess}
        </h2>
        <p className="mt-2 text-sm font-semibold text-foreground/60">
          {state === "dispensing"
            ? "รอสักครู่ กำลังเปิดช่องสินค้า"
            : state === "complete"
              ? "กำลังกลับหน้าหลัก"
              : th.kioskOpening(seconds)}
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
        <p className="mt-2 text-sm font-bold text-foreground/70">
          {th.sessionExpiredDesc}
        </p>
        {message && (
          <p className="mt-3 text-xs font-semibold text-destructive">{message}</p>
        )}
      </div>
    </div>
  );
}
