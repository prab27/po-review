import { describe, expect, it } from "vitest";
import { evaluateRule, formatRatio } from "./evaluation";
import { CORRECTION, EVALUATION_ORDERS, OUTCOMES, QUOTE } from "./fixtures";
import { digitalMatchRule, exactMatchRule, type ClearanceRule } from "./rules";

const cleared = (rule: ClearanceRule) =>
  EVALUATION_ORDERS.filter(
    (po) => rule.assess(po, QUOTE).recommendation === "Eligible for auto-clear",
  ).map((po) => po.id);

const summary = (rule: ClearanceRule) => {
  const { overall, scans } = evaluateRule(rule, EVALUATION_ORDERS, QUOTE, OUTCOMES);
  return [overall.autoClears, overall.incorrectClears, scans.autoClears, scans.incorrectClears].map(
    formatRatio,
  );
};

describe("exact match", () => {
  it("clears PO-006, whose scanned price was misread", () => {
    expect(cleared(exactMatchRule)).toEqual(["PO-001", "PO-005", "PO-006", "PO-007"]);
    expect(summary(exactMatchRule)).toEqual(["4 / 8 (50%)", "1 / 4 (25%)", "3 / 4 (75%)", "1 / 3 (33%)"]);
  });
});

describe("exact match, digital only", () => {
  it("makes no incorrect clears and shows N/A when no scan is cleared", () => {
    expect(cleared(digitalMatchRule)).toEqual(["PO-001"]);
    expect(summary(digitalMatchRule)).toEqual(["1 / 8 (13%)", "0 / 1 (0%)", "0 / 4 (0%)", "N/A"]);
  });

  it("explains each kind of review", () => {
    const reason = (id: string) =>
      digitalMatchRule.assess(EVALUATION_ORDERS.find((po) => po.id === id)!, QUOTE).reason;
    expect(reason("PO-002")).toBe("Unit price is ₹1,350 on the PO but ₹1,300 on the quote.");
    expect(reason("PO-006")).toContain("even at 0.98 confidence");
    expect(reason("PO-008")).toContain("check the original scan first");
  });

  it("clears PO-009 v1 and sends v2 to review", () => {
    expect(digitalMatchRule.assess(CORRECTION.v1, QUOTE).recommendation).toBe("Eligible for auto-clear");
    expect(digitalMatchRule.assess(CORRECTION.v2, QUOTE).recommendation).toBe("Needs review");
  });
});
