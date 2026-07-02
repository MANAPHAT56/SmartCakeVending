import { createContext, useCallback, useContext, useRef } from "react";
import { usePaymentWebSocket } from "@/hooks/usePaymentWebSocket";
import type { PaymentWsEvent } from "@/hooks/usePaymentWebSocket";

type WsValue = {
  addPaymentEventListener: (listener: (event: PaymentWsEvent) => void) => () => void;
  sendOpenLockerRequest: (transactionId: number) => boolean;
};

const WsContext = createContext<WsValue | null>(null);

export function WsProvider({
  machineUuid,
  children,
}: {
  machineUuid: string | null;
  children: React.ReactNode;
}) {
  const listenersRef = useRef(new Set<(event: PaymentWsEvent) => void>());

  const emit = useCallback((event: PaymentWsEvent) => {
    for (const listener of listenersRef.current) {
      listener(event);
    }
  }, []);

  const ws = usePaymentWebSocket(machineUuid, null, Boolean(machineUuid), emit);

  const addPaymentEventListener = useCallback((listener: (event: PaymentWsEvent) => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  return (
    <WsContext.Provider
      value={{
        addPaymentEventListener,
        sendOpenLockerRequest: ws.sendOpenLockerRequest,
      }}
    >
      {children}
    </WsContext.Provider>
  );
}

export function useWs() {
  const ctx = useContext(WsContext);
  if (!ctx) throw new Error("useWs must be used within WsProvider");
  return ctx;
}
