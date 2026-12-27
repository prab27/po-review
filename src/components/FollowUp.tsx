import { useState } from "react";
import { isLowConfidenceScan } from "../logic/rules";
import type { PurchaseOrder } from "../logic/types";
import type { Draft } from "./useDrafts";

interface Props {
  po: PurchaseOrder;
  /** Why no follow-up can be drafted, or null when one can. */
  unavailable: string | null;
  draft: Draft;
  onDraft: () => void;
  onEdit: (text: string) => void;
}

export function FollowUp({ po, unavailable, draft, onDraft, onEdit }: Props) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const loading = draft.status === "loading";
  const { text } = draft;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text ?? "");
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <section className="panel" aria-labelledby="follow-up-heading" aria-busy={loading}>
      <h2 id="follow-up-heading">Follow-up</h2>
      {unavailable !== null ? (
        <p className="muted">{unavailable}</p>
      ) : (
        <>
          {isLowConfidenceScan(po) && (
            <p className="tip">Check the original scan before you contact the buyer.</p>
          )}
          {text === null && !loading && draft.status !== "failed" && (
            <p className="muted">Get a short note on what to check and what to do next.</p>
          )}
          {text !== null && (
            <>
              <label htmlFor="draft-text">Written by AI. Check it and edit before you use it.</label>
              <textarea
                id="draft-text"
                rows={11}
                value={text}
                disabled={loading}
                onChange={(event) => {
                  setCopyState("idle");
                  onEdit(event.target.value);
                }}
              />
            </>
          )}
          {draft.status === "failed" && (
            <p className="draft-failed" role="alert">
              The draft is unavailable right now. You can still review and approve this PO.
            </p>
          )}
          <div className="actions">
            {text !== null && (
              <button type="button" onClick={copy} disabled={loading}>
                Copy note
              </button>
            )}
            <button
              type="button"
              className={text !== null ? "quiet" : "primary"}
              onClick={onDraft}
              disabled={loading}
            >
              {loading ? "Drafting…" : text !== null ? "Replace with a new draft" : "Draft follow-up"}
            </button>
          </div>
          <p role="status" className="copy-state">
            {copyState === "copied" && "Copied."}
            {copyState === "failed" && "Could not copy. Select the text and copy it yourself."}
          </p>
        </>
      )}
    </section>
  );
}
