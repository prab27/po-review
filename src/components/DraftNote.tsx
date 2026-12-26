import type { Draft } from "./useDrafts";

interface Props {
  draft: Draft;
  onDraft: () => void;
  onEdit: (text: string) => void;
}

export function DraftNote({ draft, onDraft, onEdit }: Props) {
  const loading = draft.status === "loading";
  const hasText = draft.text !== null;
  return (
    <section className="draft" aria-labelledby="draft-heading" aria-busy={loading}>
      <h3 id="draft-heading">Follow-up note</h3>
      {hasText ? (
        <>
          <label htmlFor="draft-text">Written by AI. Check it and edit before you use it.</label>
          <textarea
            id="draft-text"
            rows={8}
            value={draft.text ?? ""}
            disabled={loading}
            onChange={(event) => onEdit(event.target.value)}
          />
        </>
      ) : (
        <p>Get a short note on what to check and what to do next.</p>
      )}
      {draft.status === "failed" && (
        <p className="draft-failed" role="alert">
          The draft is unavailable right now. You can still review and approve this PO, or try again.
        </p>
      )}
      <button type="button" onClick={onDraft} disabled={loading}>
        {loading ? "Drafting…" : hasText ? "Replace with a new draft" : "Draft follow-up"}
      </button>
    </section>
  );
}
