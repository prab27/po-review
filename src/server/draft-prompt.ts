import { diffFields, formatField } from "../logic/fields";
import { isLowConfidenceScan } from "../logic/rules";
import type { PurchaseOrder, Quote } from "../logic/types";

export const DRAFT_SYSTEM_PROMPT = `You write short internal notes for an operator at a distributor who checks purchase orders (POs) against approved quotes.
Write exactly two short paragraphs of plain text, with no markdown and no greeting:
"Check: ..." says what to check, naming the exact values involved.
"Next: ..." says what to do next, following the guidance you are given.
Always start the paragraphs with the labels "Check:" and "Next:". The reader is the operator, so give plain instructions and never write "the operator". Keep the note under 90 words. Use only the facts given. Do not guess at a cause, a name, a date or a value that is not listed.`;

function guidance(po: PurchaseOrder, quote: Quote): string {
  const matches = diffFields(quote, po).length === 0;
  if (po.source === "Scan") {
    const opening = isLowConfidenceScan(po)
      ? "This is a low-confidence scan. Check the original document before contacting the buyer."
      : "This is a scan. Extraction can be wrong even at high confidence, so check the original document first.";
    return matches
      ? `${opening} If the original also matches the quote, the PO can be approved and the buyer need not be contacted. If it differs, contact the buyer.`
      : `${opening} Contact the buyer only if the original confirms the difference. If the original matches the quote, the extraction was wrong and the PO can be approved.`;
  }
  return "This PO arrived digitally, so there is no scan to check. Ask the buyer to confirm the differing value, and get either a corrected PO or a revised quote before approving.";
}

export function buildDraftPrompt(po: PurchaseOrder, quote: Quote): string {
  const differences = diffFields(quote, po);
  const line = (item: Quote) =>
    `SKU ${item.sku}, quantity ${item.quantity}, unit price ${formatField("unitPrice", item.unitPrice)}`;
  return [
    `PO: ${po.id}, version ${po.version}`,
    `Source: ${po.source}`,
    `PO fields as extracted: ${line(po)}`,
    `Unit price extraction confidence: ${po.priceConfidence.toFixed(2)}`,
    `Approved quote: ${line(quote)}`,
    `Differences: ${
      differences.length === 0
        ? "none"
        : differences.map((d) => `${d.label} is ${d.to} on the PO and ${d.from} on the quote`).join("; ")
    }`,
    `Guidance: ${guidance(po, quote)}`,
  ].join("\n");
}
