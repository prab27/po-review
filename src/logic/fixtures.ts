import correctionData from "../../data/correction-demo.json";
import orderData from "../../data/purchase-orders.json";
import quoteData from "../../data/quote.json";
import outcomeData from "../../data/verified-outcomes.json";
import { deliver, holdForManualReview, type OrderBook } from "./orders";
import type { PurchaseOrder, Quote, VerifiedOutcome } from "./types";

export const QUOTE: Quote = quoteData;

/** PO-001 to PO-008, the orders both rules are scored on. */
export const EVALUATION_ORDERS = orderData as PurchaseOrder[];

export const CORRECTION = correctionData as { v1: PurchaseOrder; v2: PurchaseOrder };

export const VERIFIED = outcomeData as Record<string, { outcome: VerifiedOutcome; note?: string }>;

export const OUTCOMES: Record<string, VerifiedOutcome> = Object.fromEntries(
  Object.entries(VERIFIED).map(([id, { outcome }]) => [id, outcome]),
);

export function initialBook(): OrderBook {
  const book = [...EVALUATION_ORDERS, CORRECTION.v1].reduce<OrderBook>(
    (acc, po) => deliver(acc, po).book,
    [],
  );
  return holdForManualReview(book, CORRECTION.v1.id);
}

export function findFixture(id: string, version: number): PurchaseOrder | undefined {
  return [...EVALUATION_ORDERS, CORRECTION.v1, CORRECTION.v2].find(
    (po) => po.id === id && po.version === version,
  );
}
