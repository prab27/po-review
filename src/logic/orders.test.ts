import { describe, expect, it } from "vitest";
import { CORRECTION, initialBook } from "./fixtures";
import { approve, currentVersion, deliver, findRecord, isDone, nextOpenRecord, withdrawApproval } from "./orders";

const { v1, v2 } = CORRECTION;
const currentOf = (book: ReturnType<typeof initialBook>) =>
  currentVersion(findRecord(book, "PO-009")!).version;

describe("PO-009 correction", () => {
  it("starts as v1 in manual review", () => {
    const record = findRecord(initialBook(), "PO-009")!;
    expect(record.inManualReview).toBe(true);
    expect(currentVersion(record)).toEqual(v1);
  });

  it("blocks approval of v1 after v2 arrives and reports the change", () => {
    const { book, outcome } = deliver(initialBook(), v2);
    expect(outcome).toBe("new-version");
    expect(approve(book, "PO-009", 1)).toEqual({
      status: "superseded",
      current: v2,
      changes: [{ key: "quantity", label: "Quantity", from: "10", to: "12" }],
    });
  });

  it("keeps one PO-009 with v2 current when v1 is replayed", () => {
    const { book } = deliver(initialBook(), v2);
    const replay = deliver(book, v1);
    expect(replay.outcome).toBe("duplicate");
    expect(replay.book).toBe(book);
    expect(replay.book.filter((r) => r.id === "PO-009")).toHaveLength(1);
    expect(currentOf(replay.book)).toBe(2);
  });
});

describe("deliveries", () => {
  it("does not make a late older version current", () => {
    const first = deliver([], v2);
    const second = deliver(first.book, v1);
    expect(second.outcome).toBe("late-version");
    expect(second.book).toHaveLength(1);
    expect(currentOf(second.book)).toBe(2);
  });

  it("rejects a held version number with different content", () => {
    const book = initialBook();
    const result = deliver(book, { ...v1, quantity: 99 });
    expect(result.outcome).toBe("conflict");
    expect(result.book).toBe(book);
  });

  it("does not carry an approval of v1 over to v2", () => {
    const approved = approve(initialBook(), "PO-009", 1);
    if (approved.status !== "approved") throw new Error("expected approval");
    const record = findRecord(deliver(approved.book, v2).book, "PO-009")!;
    expect(record.approvedVersion).toBe(1);
    expect(currentVersion(record).version).toBe(2);
  });

  it("approves the current version", () => {
    const { book } = deliver(initialBook(), v2);
    const result = approve(book, "PO-009", 2);
    expect(result.status === "approved" && findRecord(result.book, "PO-009")!.approvedVersion).toBe(2);
  });
});

describe("working through the queue", () => {
  const approveOne = (book: ReturnType<typeof initialBook>, id: string) => {
    const result = approve(book, id, 1);
    if (result.status !== "approved") throw new Error("expected approval");
    return result.book;
  };

  it("offers the next undecided order, wrapping to the top", () => {
    const book = approveOne(approveOne(initialBook(), "PO-009"), "PO-001");
    expect(nextOpenRecord(book, "PO-009")?.id).toBe("PO-002");
  });

  it("offers nothing when every order is approved", () => {
    const book = initialBook().reduce((acc, record) => approveOne(acc, record.id), initialBook());
    expect(nextOpenRecord(book, "PO-001")).toBeUndefined();
  });

  it("puts an order back when its approval is undone", () => {
    const book = withdrawApproval(approveOne(initialBook(), "PO-001"), "PO-001");
    expect(isDone(findRecord(book, "PO-001")!)).toBe(false);
  });
});
