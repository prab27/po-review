import { diffFields } from "./fields";
import type { PurchaseOrder, Quote } from "./types";

export type Recommendation = "Eligible for auto-clear" | "Needs review";

export interface Assessment {
  recommendation: Recommendation;
  reason: string;
  /** The reason in a few words, for the queue. */
  summary: string;
}

export interface ClearanceRule {
  id: string;
  name: string;
  description: string;
  assess(po: PurchaseOrder, quote: Quote): Assessment;
}

/**
 * Below this, a scan is treated as hard to read. It only changes the advice
 * given to the operator. No rule clears a PO because its confidence is high.
 */
export const LOW_CONFIDENCE = 0.9;

export function isLowConfidenceScan(po: PurchaseOrder): boolean {
  return po.source === "Scan" && po.priceConfidence < LOW_CONFIDENCE;
}

function mismatch(po: PurchaseOrder, quote: Quote): Assessment | null {
  const differences = diffFields(quote, po);
  if (differences.length === 0) return null;
  const detail = differences
    .map((d) => `${d.label} is ${d.to} on the PO but ${d.from} on the quote.`)
    .join(" ");
  return {
    recommendation: "Needs review",
    reason: isLowConfidenceScan(po)
      ? `${detail} Price confidence is only ${po.priceConfidence.toFixed(2)}, so check the original scan first.`
      : detail,
    summary: differences.map((d) => `${d.label} ${d.to}, quote ${d.from}`).join("; "),
  };
}

export const exactMatchRule: ClearanceRule = {
  id: "exact-match",
  name: "Exact match",
  description: "SKU, quantity and unit price all equal the quote.",
  assess(po, quote) {
    return (
      mismatch(po, quote) ?? {
        recommendation: "Eligible for auto-clear",
        reason: "SKU, quantity and unit price all match the quote.",
        summary: "All fields match",
      }
    );
  },
};

export const digitalMatchRule: ClearanceRule = {
  id: "digital-exact-match",
  name: "Exact match, digital only",
  description: "Exact match, and the PO arrived digitally. Every scan goes to an operator.",
  assess(po, quote) {
    const base = exactMatchRule.assess(po, quote);
    if (base.recommendation === "Needs review") return base;
    if (po.source === "Scan") {
      return {
        recommendation: "Needs review",
        reason: isLowConfidenceScan(po)
          ? `The fields match the quote, but this is a scan and price confidence is only ${po.priceConfidence.toFixed(2)}. Check the price on the original.`
          : `The fields match the quote, but this is a scan. A price can be misread even at ${po.priceConfidence.toFixed(2)} confidence, so check it on the original.`,
        summary: `Fields match, confidence ${po.priceConfidence.toFixed(2)}`,
      };
    }
    return {
      recommendation: "Eligible for auto-clear",
      reason: "SKU, quantity and unit price all match the quote, and the PO arrived digitally.",
      summary: base.summary,
    };
  },
};

export const RULES = [exactMatchRule, digitalMatchRule];

/** The rule used by the queue, the review panel and the draft endpoint. */
export const ACTIVE_RULE = digitalMatchRule;
