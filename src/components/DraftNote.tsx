import { useState } from "react";
import type { Draft } from "./useDrafts";

interface Props {
  draft: Draft;
  onDraft: () => void;
  onEdit: (text: string) => void;
}

export function DraftNote({ draft, onDraft, onEdit }: Props) {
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
    <section className="draft" aria-labelledby="draft-heading" aria-busy={loading}>
      <h3 id="draft-heading">Follow-up note</h3>
      {text !== null && (
        <>
          <label htmlFor="draft-text">Written by AI. Check it and edit before you use it.</label>
          <textarea
            id="draft-text"
            rows={7}
            value={text}
            disabled={loading}
            onChange={(event) => {
              setCopyState("idle");
              onEdit(event.target.value);
            }}
          />
        </>
      )}
      {loading && <p role="status">Writing a note on what to check and what to do next…</p>}
      {draft.status === "failed" && (
        <p className="draft-failed" role="alert">
          The draft is unavailable right now. You can still review and approve this PO.
        </p>
      )}
      {!loading && (
        <div className="actions">
          {text !== null && (
            <button type="button" onClick={copy}>
              Copy note
            </button>
          )}
          <button type="button" className={text !== null ? "quiet" : undefined} onClick={onDraft}>
            {text !== null ? "Replace with a new draft" : "Try again"}
          </button>
        </div>
      )}
      <p role="status" className="copy-state">
        {copyState === "copied" && "Copied."}
        {copyState === "failed" && "Could not copy. Select the text and copy it yourself."}
      </p>
    </section>
  );
}
