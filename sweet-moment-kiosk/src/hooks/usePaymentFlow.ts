import { useCallback, useEffect, useRef, useState } from "react";
import { createCheckout } from "@/lib/api/client";
import { usePaymentWebSocket } from "@/hooks/usePaymentWebSocket";
import type { CheckoutResult, KioskProduct } from "@/types/kiosk";
import type { PayState } from "@/components/QrPaymentModal";

export function usePaymentFlow(machineUuid: string) {
  const [product, setProduct] = useState<KioskProduct | null>(null);
  const [state, setState] = useState<PayState>("idle");
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const checkoutRequestRef = useRef(0);
  const { paymentStatus, connectionError } = usePaymentWebSocket(
    checkout?.transaction_id,
    Boolean(product && checkout?.transaction_id && state === "waiting"),
  );

  useEffect(() => {
    if (!paymentStatus) return undefined;

    if (paymentStatus === "SUCCEEDED") {
      setState("success");
      const dispensingTimer = window.setTimeout(() => setState("dispensing"), 1200);
      const completeTimer = window.setTimeout(() => setState("complete"), 4200);
      const closeTimer = window.setTimeout(() => {
        setProduct(null);
        setState("idle");
        setCheckout(null);
        setCheckoutError(null);
      }, 7200);

      return () => {
        window.clearTimeout(dispensingTimer);
        window.clearTimeout(completeTimer);
        window.clearTimeout(closeTimer);
      };
    }

    if (paymentStatus === "FAILED" || paymentStatus === "CANCELLED") {
      setState("failed");
    }

    return undefined;
  }, [paymentStatus]);

  const start = useCallback(
    async (p: KioskProduct) => {
      const requestId = ++checkoutRequestRef.current;
      setProduct(p);
      setState("loading");
      setCheckout(null);
      setCheckoutError(null);

      try {
        const result = await createCheckout(machineUuid, p.slotNumber);
        if (checkoutRequestRef.current !== requestId) return null;
        setCheckout(result);
        setState("waiting");
        return result;
      } catch (err) {
        if (checkoutRequestRef.current !== requestId) return null;
        const message = err instanceof Error ? err.message : "Unable to create payment QR";
        setCheckoutError(message);
        setState("failed");
        return null;
      }
    },
    [machineUuid],
  );

  const cancel = useCallback(() => {
    checkoutRequestRef.current += 1;
    setProduct(null);
    setState("idle");
    setCheckout(null);
    setCheckoutError(null);
  }, []);

  const refresh = useCallback(() => {
    if (product) {
      void start(product);
    }
  }, [product, start]);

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
