import { useEffect, useRef } from "react";
import { diffFields, FIELDS, formatField, type FieldDifference } from "../logic/fields";
import { currentVersion, type OrderRecord } from "../logic/orders";
import { ACTIVE_RULE, isLowConfidenceScan } from "../logic/rules";
import type { PurchaseOrder, Quote } from "../logic/types";
import { DraftNote } from "./DraftNote";
import type { Draft } from "./useDrafts";

interface Props {
  record: OrderRecord;
  po: PurchaseOrder;
  quote: Quote;
  blocked: { current: PurchaseOrder; changes: FieldDifference[] } | null;
  draft: Draft;
  /** The next order still waiting for a decision, if any. */
  next: OrderRecord | undefined;
  onApprove: () => void;
  onUndoApproval: () => void;
  onOpenNext: (next: OrderRecord) => void;
  onOpenVersion: (version: number) => void;
  onDraft: () => void;
  onEditDraft: (text: string) => void;
}

function Changes({ changes }: { changes: FieldDifference[] }) {
  if (changes.length === 0) return <p>SKU, quantity and unit price are unchanged.</p>;
  return (
    <ul className="changes">
      {changes.map((change) => (
        <li key={change.key}>
          {change.label} changed from <del>{change.from}</del> to <ins>{change.to}</ins>
        </li>
      ))}
    </ul>
  );
}

export function ReviewPanel(props: Props) {
  const { record, po, quote, blocked, draft, next } = props;
  const { recommendation, reason } = ACTIVE_RULE.assess(po, quote);
  const needsReview = recommendation === "Needs review";
  const current = currentVersion(record);
  const superseded = current.version !== po.version;
  const approved = record.approvedVersion === po.version;
  const previous = record.versions[record.versions.indexOf(po) - 1];
  const canDraft = needsReview && !superseded && !approved;
  const draftStarted = draft.text !== null || draft.status !== "idle";

  // The button that was pressed disappears, so move focus to what replaced it.
  const outcomeRef = useRef<HTMLDivElement>(null);
  const wasApproved = useRef(approved);
  useEffect(() => {
    if (blocked || (approved && !wasApproved.current)) outcomeRef.current?.focus();
    wasApproved.current = approved;
  }, [blocked, approved]);

  return (
    <article className="review" aria-labelledby="review-heading">
      <a className="back-to-queue" href="#queue">
        Back to queue
      </a>
      <div className="review-head">
        <h2 id="review-heading">
          {po.id} <span className="version-now">Version {po.version}</span>
        </h2>
        {record.versions.length > 1 && (
          <div className="versions" role="group" aria-label="Versions received">
            {record.versions.map((v) => (
              <button
                key={v.version}
                type="button"
                aria-pressed={v.version === po.version}
                onClick={() => props.onOpenVersion(v.version)}
              >
                v{v.version} {v.version === current.version ? "current" : "superseded"}
              </button>
            ))}
          </div>
        )}
      </div>

      {approved && (
        <div className="outcome" data-tone="approved" role="status" tabIndex={-1} ref={outcomeRef}>
          <h3>
            {superseded
              ? `You approved v${po.version} before v${current.version} arrived`
              : `You approved v${po.version}`}
          </h3>
          <div className="actions">
            {superseded ? (
              <button
                type="button"
                className="primary"
                onClick={() => props.onOpenVersion(current.version)}
              >
                Open v{current.version}
              </button>
            ) : (
              <>
                {next ? (
                  <button type="button" className="primary" onClick={() => props.onOpenNext(next)}>
                    Open {next.id}
                  </button>
                ) : (
                  <p>Every order in the queue is approved.</p>
                )}
                <button type="button" className="quiet" onClick={props.onUndoApproval}>
                  Undo approval
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div
        className="verdict"
        data-tone={approved || superseded ? "past" : needsReview ? "review" : "clear"}
      >
        <p className="verdict-title">{recommendation}</p>
        <p>{reason}</p>
        <p className="verdict-rule">Recommended by the “{ACTIVE_RULE.name}” rule</p>
      </div>

      {previous && !superseded && (
        <div className="aside">
          <h3>What changed since v{previous.version}</h3>
          <Changes changes={diffFields(previous, po)} />
          {!approved && record.approvedVersion !== null && (
            <p>
              You approved v{record.approvedVersion} before this version arrived. That approval does not
              cover v{po.version}.
            </p>
          )}
        </div>
      )}
      {record.inManualReview && !approved && !superseded && (
        <p className="aside">This PO is in manual review, so an operator decides either way.</p>
      )}

      <table className="match">
        <caption className="visually-hidden">
          {po.id} version {po.version} compared with the approved quote
        </caption>
        <thead>
          <tr>
            <td />
            <th scope="col">Approved quote</th>
            <th scope="col">Purchase order v{po.version}</th>
          </tr>
        </thead>
        <tbody>
          {FIELDS.map(({ key, label }) => {
            const matches = quote[key] === po[key];
            // A scanned price can be misread, so a match is not proof.
            const unproven = matches && key === "unitPrice" && po.source === "Scan";
            return (
              <tr key={key} data-match={matches ? (unproven ? "unproven" : "yes") : "no"}>
                <th scope="row">{label}</th>
                <td className="quote-cell">{formatField(key, quote[key])}</td>
                <td className="po-cell">
                  <div className="po-line">
                    <span className="value">{formatField(key, po[key])}</span>
                    <span className="match-word">
                      {!matches ? "Differs" : unproven ? "Matches, check the scan" : "Matches"}
                    </span>
                  </div>
                  {key === "unitPrice" && (
                    <span className="extraction" data-low={isLowConfidenceScan(po)}>
                      {po.source === "Scan" ? "Extracted from a scan" : "Extracted from a digital PO"},
                      confidence {po.priceConfidence.toFixed(2)}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {blocked && (
        <div className="outcome" data-tone="blocked" role="alert" tabIndex={-1} ref={outcomeRef}>
          <h3>
            v{po.version} was not approved because v{blocked.current.version} has replaced it
          </h3>
          <Changes changes={blocked.changes} />
          <button
            type="button"
            className="primary"
            onClick={() => props.onOpenVersion(blocked.current.version)}
          >
            Open v{blocked.current.version}
          </button>
        </div>
      )}

      {!approved && !blocked && (
        <div className="actions">
          {canDraft && !draftStarted && (
            <button type="button" className="primary" onClick={props.onDraft}>
              Draft follow-up
            </button>
          )}
          <button type="button" className={canDraft ? undefined : "primary"} onClick={props.onApprove}>
            Approve v{po.version}
          </button>
        </div>
      )}

      {canDraft && draftStarted && (
        <DraftNote draft={draft} onDraft={props.onDraft} onEdit={props.onEditDraft} />
      )}
    </article>
  );
}
