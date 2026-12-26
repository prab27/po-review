import { useRef, useState } from "react";
import type { PurchaseOrder } from "../logic/types";

export interface Draft {
  status: "idle" | "loading" | "failed";
  text: string | null;
}

const EMPTY: Draft = { status: "idle", text: null };
const keyOf = (po: PurchaseOrder) => `${po.id}@${po.version}`;

/** Drafts are kept per PO version, so a slow answer for v1 can never land on v2. */
export function useDrafts() {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const session = useRef(0);

  function update(key: string, change: Partial<Draft>) {
    setDrafts((all) => ({ ...all, [key]: { ...(all[key] ?? EMPTY), ...change } }));
  }

  async function request(po: PurchaseOrder) {
    const key = keyOf(po);
    const startedIn = session.current;
    update(key, { status: "loading" });
    let change: Partial<Draft> = { status: "failed" };
    try {
      const response = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: po.id, version: po.version }),
        signal: AbortSignal.timeout(32_000),
      });
      const body = (await response.json()) as { note?: string };
      if (response.ok && body.note) change = { status: "idle", text: body.note };
    } catch {
      // Network error or timeout: reported as an unavailable draft.
    }
    if (session.current === startedIn) update(key, change);
  }

  return {
    get: (po: PurchaseOrder) => drafts[keyOf(po)] ?? EMPTY,
    request,
    edit: (po: PurchaseOrder, text: string) => update(keyOf(po), { text }),
    clear() {
      session.current += 1;
      setDrafts({});
    },
  };
}
