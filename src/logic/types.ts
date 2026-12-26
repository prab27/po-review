export type Source = "Digital" | "Scan";

export interface Quote {
  sku: string;
  quantity: number;
  /** Whole rupees. */
  unitPrice: number;
}

export interface PurchaseOrder extends Quote {
  id: string;
  version: number;
  source: Source;
  /** Extraction confidence for the unit price, 0 to 1. */
  priceConfidence: number;
}

export type VerifiedOutcome = "Clear" | "Review";
