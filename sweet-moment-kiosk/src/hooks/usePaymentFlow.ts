import { useCallback, useEffect, useRef, useState } from "react";
import { createCheckout } from "@/lib/api/client";
import type { CheckoutResult, KioskProduct } from "@/types/kiosk";
import type { PayState } from "@/components/QrPaymentModal";
import { usePaymentWebSocket } from "./usePaymentWebSocket";

export function usePaymentFlow(machineId: number) {
  const [product, setProduct] = useState<KioskProduct | null>(null);
  const [state, setState] = useState<PayState>("idle");
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const checkoutRequestRef = useRef(0);

  const wsEnabled = Boolean(product && checkout?.transaction_id && state === "waiting");
  const { paymentStatus, connectionError } = usePaymentWebSocket(
    checkout?.transaction_id,
    wsEnabled,
  );

  const beginCheckout = useCallback(
    async (p: KioskProduct) => {
      const requestId = ++checkoutRequestRef.current;
      setCheckoutError(null);
      setCheckout(null);
      setState("loading");

      try {
        const result = await createCheckout(machineId, p.slotNumber);
        if (checkoutRequestRef.current !== requestId) return;
        setCheckout(result);
        setState("waiting");
      } catch (err) {
        if (checkoutRequestRef.current !== requestId) return;
        setCheckoutError(err instanceof Error ? err.message : "ไม่สามารถเริ่มชำระเงินได้");
        setState("failed");
      }
    },
    [machineId],
  );

  const start = useCallback(
    (p: KioskProduct) => {
      setProduct(p);
      void beginCheckout(p);
    },
    [beginCheckout],
  );

  const cancel = useCallback(() => {
    checkoutRequestRef.current += 1;
    setProduct(null);
    setCheckout(null);
    setCheckoutError(null);
    setState("idle");
  }, []);

  const refresh = useCallback(() => {
    if (!product) return;
    void beginCheckout(product);
  }, [product, beginCheckout]);

  useEffect(() => {
    if (!product || state !== "waiting") return;

    if (paymentStatus === "SUCCEEDED") {
      setState("success");
      return;
    }

    if (paymentStatus === "FAILED" || paymentStatus === "CANCELLED") {
      setCheckoutError("การชำระเงินไม่สำเร็จ กรุณาลองใหม่");
      setState("failed");
    }
  }, [paymentStatus, product, state]);

  useEffect(() => {
    if (!product) return;
    if (state === "success") {
      const t = setTimeout(() => setState("dispensing"), 1500);
      return () => clearTimeout(t);
    }
    if (state === "dispensing") {
      const t = setTimeout(() => setState("complete"), 2800);
      return () => clearTimeout(t);
    }
    if (state === "complete") {
      const t = setTimeout(() => cancel(), 3000);
      return () => clearTimeout(t);
    }
  }, [state, product, cancel]);

  return {
    product,
    state,
    checkout,
    checkoutError,
    connectionError,
    start,
    cancel,
    refresh,
  };
}
