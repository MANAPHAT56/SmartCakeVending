import { useCallback, useEffect, useState } from "react";
import type { Product } from "@/data/products";
import type { PayState } from "@/components/QrPaymentModal";

export function usePaymentFlow() {
  const [product, setProduct] = useState<Product | null>(null);
  const [state, setState] = useState<PayState>("waiting");

  const start = useCallback((p: Product) => {
    setProduct(p);
    setState("waiting");
  }, []);

  const cancel = useCallback(() => {
    setProduct(null);
    setState("waiting");
  }, []);

  const simulatePaid = useCallback(() => setState("success"), []);
  const refresh = useCallback(() => setState("waiting"), []);

  // auto-advance success → dispensing → complete → close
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

  return { product, state, start, cancel, refresh, simulatePaid };
}
