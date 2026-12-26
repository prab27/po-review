import type { Quote } from "./types";

export type FieldKey = keyof Quote;

export const FIELDS: { key: FieldKey; label: string }[] = [
  { key: "sku", label: "SKU" },
  { key: "quantity", label: "Quantity" },
  { key: "unitPrice", label: "Unit price" },
];

export interface FieldDifference {
  key: FieldKey;
  label: string;
  from: string;
  to: string;
}

export function formatField(key: FieldKey, value: string | number): string {
  return key === "unitPrice" ? `₹${Number(value).toLocaleString("en-IN")}` : String(value);
}

/** Fields whose value differs between two line items, formatted for display. */
export function diffFields(from: Quote, to: Quote): FieldDifference[] {
  return FIELDS.filter(({ key }) => from[key] !== to[key]).map(({ key, label }) => ({
    key,
    label,
    from: formatField(key, from[key]),
    to: formatField(key, to[key]),
  }));
}
