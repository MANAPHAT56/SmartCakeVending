export type Page =
  | { name: "catalog" }
  | { name: "detail"; slotNumber: number }
  | { name: "checkout"; slotNumber: number; transactionId?: number };

export function parseTransactionId() {
  const pathnameMatch = window.location.pathname.match(/(\d+)/);
  const queryId = new URLSearchParams(window.location.search).get("transaction_id");
  const raw = queryId ?? pathnameMatch?.[1] ?? "";
  const id = Number.parseInt(raw, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}
