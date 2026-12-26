import type { ClearanceRule } from "./rules";
import type { PurchaseOrder, Quote, VerifiedOutcome } from "./types";

export interface Ratio {
  numerator: number;
  denominator: number;
}

export interface Score {
  autoClears: Ratio;
  incorrectClears: Ratio;
}

export interface RuleResult {
  overall: Score;
  scans: Score;
}

type Outcomes = Record<string, VerifiedOutcome>;

function score(rule: ClearanceRule, orders: PurchaseOrder[], quote: Quote, outcomes: Outcomes): Score {
  // The rule sees only the PO and the quote. Outcomes are read afterwards, to score it.
  const cleared = orders.filter(
    (po) => rule.assess(po, quote).recommendation === "Eligible for auto-clear",
  );
  const incorrect = cleared.filter((po) => {
    const outcome = outcomes[po.id];
    if (!outcome) throw new Error(`No verified outcome for ${po.id}`);
    return outcome === "Review";
  });
  return {
    autoClears: { numerator: cleared.length, denominator: orders.length },
    incorrectClears: { numerator: incorrect.length, denominator: cleared.length },
  };
}

export function evaluateRule(
  rule: ClearanceRule,
  orders: PurchaseOrder[],
  quote: Quote,
  outcomes: Outcomes,
): RuleResult {
  return {
    overall: score(rule, orders, quote, outcomes),
    scans: score(rule, orders.filter((po) => po.source === "Scan"), quote, outcomes),
  };
}

export function formatRatio({ numerator, denominator }: Ratio): string {
  if (denominator === 0) return "N/A";
  return `${numerator} / ${denominator} (${Math.round((numerator / denominator) * 100)}%)`;
}
