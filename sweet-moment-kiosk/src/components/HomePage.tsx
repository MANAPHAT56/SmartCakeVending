import { useEffect, useMemo, useRef, useState } from "react";
import { XCircle } from "lucide-react";
import { HeroBanner } from "./HeroBanner";
import { FloatingDecorations } from "./FloatingDecorations";
import { ProductGrid } from "./ProductGrid";
import { ProductDetailModal } from "./ProductDetailModal";
import { QrPaymentModal } from "./QrPaymentModal";
import { MobileOrderModal } from "./MobileOrderModal";
import { RegisterKioskPage } from "./RegisterKioskPage";
import { RateLimitModalKiosk } from "./RateLimitModalKiosk";
import { products as fallbackProducts, type Product } from "@/data/products";
import { useMachineSlots } from "@/hooks/useMachineSlots";
import { usePaymentFlow } from "@/hooks/usePaymentFlow";
import { getKioskSecret, getMachineId } from "@/lib/device";
import { slotsToKioskProducts } from "@/lib/slots";
import { kioskLogin } from "@/lib/api/client";
import type { CheckoutResult } from "@/types/kiosk";
import { th } from "@/i18n/th";
import { WsProvider, useWs } from "./WsContext";
import type { PaymentWsEvent } from "@/hooks/usePaymentWebSocket";

const envMachineUuid = import.meta.env.VITE_MACHINE_UUID?.trim() || null;

export function HomePage() {
  const [registeredMachineUuid] = useState(() => getMachineId());
  const [storedKioskSecret] = useState(() => getKioskSecret());
  const [authState, setAuthState] = useState<"checking" | "ready" | "register">("checking");
  const [authError, setAuthError] = useState<string | null>(null);

  const machineUuid = envMachineUuid ?? registeredMachineUuid;
  const activeMachineUuid = authState === "ready" ? machineUuid : null;

  useEffect(() => {
    let cancelled = false;

    async function login() {
      if (!machineUuid || !storedKioskSecret) {
        setAuthState("register");
        return;
      }

      try {
        setAuthError(null);
        await kioskLogin(machineUuid, storedKioskSecret);
        if (!cancelled) setAuthState("ready");
      } catch (err) {
        if (!cancelled) {
          setAuthError(err instanceof Error ? err.message : th.loginFailed);
          setAuthState("register");
        }
      }
    }

    void login();
    return () => {
      cancelled = true;
    };
  }, [machineUuid, storedKioskSecret]);

  if (authState === "checking") {
    return (
      <main className="flex h-screen w-screen items-center justify-center bg-background text-lg font-bold text-foreground">
        {th.checkingRegistration}
      </main>
    );
  }

  if (authState === "register") {
    return (
      <RegisterKioskPage
        machineUuid={machineUuid}
        onSuccess={() => window.location.reload()}
      />
    );
  }

  return (
    <WsProvider machineUuid={activeMachineUuid}>
      <HomePageInner
        machineUuid={machineUuid}
        activeMachineUuid={activeMachineUuid}
        authError={authError}
      />
    </WsProvider>
  );
}

type InnerProps = {
  machineUuid: string | null;
  activeMachineUuid: string | null;
  authError: string | null;
};

function HomePageInner({ machineUuid, activeMachineUuid, authError }: InnerProps) {
  const [selected, setSelected] = useState<Product | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const handledWsMessageRef = useRef<unknown>(null);

  const slots = useMachineSlots(activeMachineUuid);
  const pay = usePaymentFlow(activeMachineUuid);
  const { addPaymentEventListener } = useWs();

  const products = useMemo<Product[]>(() => {
    if (!slots.data?.slots.length) return fallbackProducts;
    return slotsToKioskProducts(slots.data.slots);
  }, [slots.data]);

  const isMachineUnavailable =
    slots.data != null &&
    (slots.data.machine.status !== "ACTIVE" || !slots.data.machine.is_online);

  useEffect(() => {
    const toCheckout = (
      msg: Record<string, unknown>,
      product: Product,
      paymentStatus: CheckoutResult["payment_status"],
    ): CheckoutResult => ({
      transaction_id: Number(msg.transaction_id),
      amount: Number(msg.amount ?? product.price),
      session_id: typeof msg.session_id === "string" ? msg.session_id : undefined,
      currency: "THB",
      payment_status: paymentStatus,
      promptpay: (msg.promptpay as CheckoutResult["promptpay"]) ?? null,
      payment_intent_id: (msg.payment_intent_id as string | undefined) ?? undefined,
      product: {
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.imageUrl,
      },
    });

    const messageKey = (event: PaymentWsEvent) => {
      const payload = event.type === "CONNECTION_ERROR" || event.type === "CONNECTION_RESTORED"
        ? {}
        : event.payload;
      return [
        event.type,
        event.type === "STATUS" ? event.status : "",
        payload.transaction_id ?? "",
        payload.version ?? "",
      ].join(":");
    };

    return addPaymentEventListener((event) => {
      if (event.type === "CONNECTION_ERROR" || event.type === "CONNECTION_RESTORED") return;

      const key = messageKey(event);
      if (handledWsMessageRef.current === key) return;

      const msg = event.payload;
      if (
        event.type === "KIOSK_CHECKOUT" ||
        (event.type === "STATUS" && event.status === "SWITCH_TO_KIOSK")
      ) {
        if (msg.slot_number && msg.transaction_id) {
          const product = products.find((p) => Number(p.slotNumber) === Number(msg.slot_number));
          if (product) {
            handledWsMessageRef.current = key;
            setMobileOpen(false);
            void pay.startFromCheckout(product, toCheckout(msg, product, "pending"));
          }
        }
        return;
      }

      if (event.type !== "STATUS") return;

      if (
        event.status === "SUCCEEDED" ||
        event.status === "LOCKER_OPENED" ||
        event.status === "CART_UPDATED"
      ) {
        void slots.reload();
      }

      if (event.status === "SUCCEEDED") {
        if (Number(msg.transaction_id) === pay.checkout?.transaction_id) {
          handledWsMessageRef.current = key;
          return;
        }

        if (pay.state !== "success" && pay.state !== "complete") {
          handledWsMessageRef.current = key;

          if (!pay.product && msg.slot_number) {
            const product = products.find((p) => Number(p.slotNumber) === Number(msg.slot_number));
            if (product) {
              pay.showSuccess(product, toCheckout(msg, product, "succeeded"));
            } else {
              pay.simulatePaid();
            }
          } else {
            pay.simulatePaid();
          }

          setMobileOpen(false);
        }
        return;
      }

      if (event.status === "CANCELLED" && Number(msg.transaction_id) === pay.checkout?.transaction_id) {
        if (pay.product && pay.state === "waiting") {
          handledWsMessageRef.current = key;
          pay.cancel();
        }
        return;
      }

      if (event.status === "KIOSK_SWITCH_CANCELLED" && pay.product && pay.state === "waiting") {
        handledWsMessageRef.current = key;
      }
    });
  }, [addPaymentEventListener, pay, products, slots]);

  const mobileProduct = products.find((p) => p.available) ?? null;

  return (
    <main className="relative flex h-screen w-screen max-w-[100vw] flex-col overflow-hidden">
      <FloatingDecorations />
      <HeroBanner onMobileOrder={() => setMobileOpen(true)} />
      <ProductGrid products={products} onSelect={setSelected} />

      <footer className="kiosk-safe-bottom shrink-0 px-6 pb-4 pt-2 text-center text-xs font-medium text-muted-foreground">
        {authError
          ? th.registrationStatus(authError)
          : slots.error
            ? th.syncStockFailed(slots.error)
            : th.tapToView}
        {" · "}
        {machineUuid ? th.machineReady : th.machineNotSelected}
      </footer>

      <ProductDetailModal
        product={selected}
        onClose={() => setSelected(null)}
        onBuy={(p) => {
          setSelected(null);
          void pay.start(p);
        }}
      />

      <MobileOrderModal
        open={mobileOpen}
        machineUuid={machineUuid}
        product={mobileProduct}
        products={products}
        onClose={() => setMobileOpen(false)}
        onCancel={() => { pay.cancel(); setMobileOpen(false); }}
        onPayAtKiosk={(product, checkout) => {
          setMobileOpen(false);
          pay.startFromCheckout(product, checkout);
        }}
        onMobilePaid={(product, checkout) => {
          setMobileOpen(false);
          if (pay.checkout?.transaction_id !== checkout.transaction_id) {
            pay.startFromCheckout(product, checkout);
            pay.simulatePaid();
          }
        }}
      />

      <QrPaymentModal
        product={pay.product}
        checkout={pay.checkout}
        state={pay.state}
        starting={pay.starting}
        error={pay.error}
        connectionError={pay.connectionError}
        onClose={() => {
          pay.reset();
          setMobileOpen(false);
        }}
        onCancel={pay.cancel}
        onRefresh={pay.refresh}
        transactionId={pay.checkout?.transaction_id}
      />

      <RateLimitModalKiosk
        open={pay.rateLimited}
        onClose={() => pay.reset()}
        onRetry={() => {
          pay.clearRateLimit();
          if (pay.product) void pay.start(pay.product);
        }}
        cooldownSeconds={pay.rateLimitRetryAfter}
      />

      {isMachineUnavailable && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-md">
          <div className="mx-8 w-full max-w-lg rounded-3xl border-2 border-secondary bg-card px-12 py-14 text-center shadow-card">
            <div className="mx-auto grid size-28 place-items-center rounded-full bg-destructive/10 text-destructive">
              <XCircle size={64} strokeWidth={1.5} />
            </div>
            <h2 className="mt-8 font-display text-4xl font-bold text-foreground">
              ขออภัย
            </h2>
            <p className="mt-4 text-xl font-semibold text-foreground/70 leading-relaxed">
              ขณะนี้ตู้อยู่ในสถานะ
              <br />
              ไม่พร้อมให้บริการ
            </p>
            <div className="mt-6 h-px bg-secondary" />
            <p className="mt-6 text-base font-medium text-foreground/40">
              กรุณารอสักครู่ ระบบกำลังตรวจสอบ...
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
