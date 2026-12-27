import { diffFields, type FieldDifference } from "./fields";
import type { PurchaseOrder } from "./types";

export interface OrderRecord {
  id: string;
  /** Every version received, oldest version first. The last one is current. */
  versions: PurchaseOrder[];
  approvedVersion: number | null;
  /** An operator is handling this PO, whatever the rule recommends. */
  inManualReview: boolean;
}

/** One record per PO number, in queue order. */
export type OrderBook = OrderRecord[];

export type DeliveryOutcome =
  | "new-order"
  | "new-version"
  /** Same version and content as one already held. Nothing changes. */
  | "duplicate"
  /** An older version that had not arrived before. Kept as history, never made current. */
  | "late-version"
  /** A version number already held, with different content. Rejected. */
  | "conflict";

export type ApprovalResult =
  | { status: "approved"; book: OrderBook }
  | { status: "superseded"; current: PurchaseOrder; changes: FieldDifference[] }
  | { status: "not-found" };

export function currentVersion(record: OrderRecord): PurchaseOrder {
  return record.versions[record.versions.length - 1];
}

export function findRecord(book: OrderBook, id: string): OrderRecord | undefined {
  return book.find((record) => record.id === id);
}

function sameContent(a: PurchaseOrder, b: PurchaseOrder): boolean {
  return (
    diffFields(a, b).length === 0 &&
    a.source === b.source &&
    a.priceConfidence === b.priceConfidence
  );
}

export function deliver(
  book: OrderBook,
  po: PurchaseOrder,
): { book: OrderBook; outcome: DeliveryOutcome } {
  const record = findRecord(book, po.id);
  if (!record) {
    const created = { id: po.id, versions: [po], approvedVersion: null, inManualReview: false };
    return { book: [...book, created], outcome: "new-order" };
  }

  const held = record.versions.find((v) => v.version === po.version);
  if (held) return { book, outcome: sameContent(held, po) ? "duplicate" : "conflict" };

  const outcome = po.version > currentVersion(record).version ? "new-version" : "late-version";
  const versions = [...record.versions, po].sort((a, b) => a.version - b.version);
  return {
    book: book.map((r) => (r === record ? { ...r, versions } : r)),
    outcome,
  };
}

/** Approves the version the operator has on screen, and only if it is still current. */
export function approve(book: OrderBook, id: string, viewedVersion: number): ApprovalResult {
  const record = findRecord(book, id);
  const viewed = record?.versions.find((v) => v.version === viewedVersion);
  if (!record || !viewed) return { status: "not-found" };

  const current = currentVersion(record);
  if (current.version !== viewedVersion) {
    return { status: "superseded", current, changes: diffFields(viewed, current) };
  }
  return {
    status: "approved",
    book: book.map((r) => (r === record ? { ...r, approvedVersion: viewedVersion } : r)),
  };
}

export function withdrawApproval(book: OrderBook, id: string): OrderBook {
  return book.map((r) => (r.id === id ? { ...r, approvedVersion: null } : r));
}

export function isDone(record: OrderRecord): boolean {
  return record.approvedVersion === currentVersion(record).version;
}

/** The next order still waiting for a decision, going round from `id`. */
export function nextOpenRecord(book: OrderBook, id: string): OrderRecord | undefined {
  const start = book.findIndex((record) => record.id === id) + 1;
  return [...book.slice(start), ...book.slice(0, start)].find((record) => !isDone(record));
}

export function holdForManualReview(book: OrderBook, id: string): OrderBook {
  return book.map((r) => (r.id === id ? { ...r, inManualReview: true } : r));
}
