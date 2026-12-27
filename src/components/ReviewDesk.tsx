"use client";

import { useRef, useState } from "react";
import { CORRECTION, initialBook, QUOTE } from "../logic/fixtures";
import {
  approve,
  currentVersion,
  deliver,
  findRecord,
  isDone,
  nextOpenRecord,
  withdrawApproval,
  type ApprovalResult,
  type DeliveryOutcome,
} from "../logic/orders";
import { ACTIVE_RULE } from "../logic/rules";
import type { PurchaseOrder } from "../logic/types";
import { DeliverySimulator } from "./DeliverySimulator";
import { FollowUp } from "./FollowUp";
import { Queue } from "./Queue";
import { ReviewPanel } from "./ReviewPanel";
import { RuleComparison } from "./RuleComparison";
import { useDrafts } from "./useDrafts";

type Blocked = Extract<ApprovalResult, { status: "superseded" }>;

function describeDelivery(po: PurchaseOrder, outcome: DeliveryOutcome, currentNumber: number): string {
  const name = `${po.id} v${po.version}`;
  switch (outcome) {
    case "new-order":
      return `${name} received and added to the queue.`;
    case "new-version":
      return `${name} received. It is now the current version.`;
    case "duplicate":
      return `${name} was already received, so the delivery was ignored. v${currentNumber} is still current.`;
    case "late-version":
      return `${name} arrived late and was filed as history. v${currentNumber} is still current.`;
    case "conflict":
      return `${name} was rejected. It has the same version number as an earlier delivery but different content.`;
  }
}

export function ReviewDesk() {
  const [book, setBook] = useState(initialBook);
  // The version on screen is pinned. A delivery never swaps it under the operator.
  const [view, setView] = useState({ id: "PO-001", version: 1 });
  const [blocked, setBlocked] = useState<Blocked | null>(null);
  const [deliveryLog, setDeliveryLog] = useState<string[]>([]);
  const drafts = useDrafts();
  const reviewRef = useRef<HTMLDivElement>(null);

  const record = findRecord(book, view.id)!;
  const po = record.versions.find((v) => v.version === view.version)!;

  const current = currentVersion(record);
  const noFollowUp =
    current.version !== po.version
      ? `v${current.version} has replaced this version. Open it to draft a follow-up.`
      : isDone(record)
        ? "This order is approved, so there is nothing to follow up."
        : ACTIVE_RULE.assess(po, QUOTE).recommendation !== "Needs review"
          ? "Every field matches the quote, so there is nothing to follow up."
          : null;

  function open(id: string, version: number) {
    setView({ id, version });
    setBlocked(null);
    // On a narrow screen the review sits below the queue, so bring it into view.
    if (window.matchMedia("(max-width: 56rem)").matches) reviewRef.current?.scrollIntoView();
  }

  function handleApprove() {
    const result = approve(book, view.id, view.version);
    if (result.status === "approved") setBook(result.book);
    if (result.status === "superseded") setBlocked(result);
  }

  function handleDeliver(delivered: PurchaseOrder) {
    const result = deliver(book, delivered);
    const current = currentVersion(findRecord(result.book, delivered.id)!);
    setBook(result.book);
    setDeliveryLog((log) => [...log, describeDelivery(delivered, result.outcome, current.version)]);
  }

  function reset() {
    setBook(initialBook());
    setView({ id: "PO-001", version: 1 });
    setBlocked(null);
    setDeliveryLog([]);
    drafts.clear();
  }

  return (
    <>
      <header className="masthead">
        <div className="masthead-inner">
          <h1>Purchase order review</h1>
          <p>
            Queue rule <strong>{ACTIVE_RULE.name}</strong> <a href="#rules">Why this rule?</a>
          </p>
        </div>
      </header>
      <main>
        <div className="desk">
          <Queue book={book} openId={view.id} onOpen={open} />
          <div className="work" ref={reviewRef}>
            <ReviewPanel
              key={`${po.id}-${po.version}`}
              record={record}
              po={po}
              quote={QUOTE}
              blocked={blocked}
              next={nextOpenRecord(book, view.id)}
              onApprove={handleApprove}
              onUndoApproval={() => setBook(withdrawApproval(book, view.id))}
              onOpenNext={(next) => open(next.id, currentVersion(next).version)}
              onOpenVersion={(version) => open(po.id, version)}
            />
            <div className="side">
              <FollowUp
                key={`${po.id}-${po.version}`}
                po={po}
                unavailable={noFollowUp}
                draft={drafts.get(po)}
                onDraft={() => drafts.request(po)}
                onEdit={(text) => drafts.edit(po, text)}
              />
              <DeliverySimulator
                correction={CORRECTION}
                log={deliveryLog}
                onDeliver={handleDeliver}
                onReset={reset}
              />
            </div>
          </div>
        </div>
        <RuleComparison />
      </main>
    </>
  );
}
