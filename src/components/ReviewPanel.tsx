import { useEffect, useRef } from "react";
import { diffFields, FIELDS, formatField, type FieldDifference } from "../logic/fields";
import { currentVersion, type OrderRecord } from "../logic/orders";
import { ACTIVE_RULE, isLowConfidenceScan } from "../logic/rules";
import type { PurchaseOrder, Quote } from "../logic/types";

interface Props {
  record: OrderRecord;
  po: PurchaseOrder;
  quote: Quote;
  blocked: { current: PurchaseOrder; changes: FieldDifference[] } | null;
  /** The next order still waiting for a decision, if any. */
  next: OrderRecord | undefined;
  onApprove: () => void;
  onUndoApproval: () => void;
  onOpenNext: (next: OrderRecord) => void;
  onOpenVersion: (version: number) => void;
}

type Match = "yes" | "no" | "unproven";

const MATCH: Record<Match, { sign: string; words: string }> = {
  yes: { sign: "=", words: "Matches" },
  no: { sign: "≠", words: "Differs" },
  unproven: { sign: "?", words: "Matches, check the scan" },
};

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
  const { record, po, quote, blocked, next } = props;
  const { recommendation, reason } = ACTIVE_RULE.assess(po, quote);
  const needsReview = recommendation === "Needs review";
  const current = currentVersion(record);
  const superseded = current.version !== po.version;
  const approved = record.approvedVersion === po.version;
  const previous = record.versions[record.versions.indexOf(po) - 1];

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
      <header className="review-head">
        <div>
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
        {(approved || superseded) && (
          <span className="stamp" data-tone={approved ? "approved" : "superseded"} aria-hidden="true">
            {approved ? "Approved" : "Superseded"}
          </span>
        )}
      </header>

      <div className="verdict">
        <span className="tag" data-tone={needsReview ? "review" : "clear"}>
          {recommendation}
        </span>
        <p className="verdict-reason">{reason}</p>
        <p className="verdict-rule">
          Recommended by the “{ACTIVE_RULE.name}” rule.
          {record.inManualReview &&
            !approved &&
            !superseded &&
            " This PO is in manual review, so an operator decides either way."}
        </p>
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

      <table className="match">
        <caption className="visually-hidden">
          {po.id} version {po.version} compared with the approved quote
        </caption>
        <thead>
          <tr>
            <td />
            <th scope="col" className="quote-cell">
              Approved quote
            </th>
            <td />
            <th scope="col" className="po-cell">
              Purchase order v{po.version}
            </th>
          </tr>
        </thead>
        <tbody>
          {FIELDS.map(({ key, label }) => {
            // A scanned price can be misread, so a match is not proof.
            const match: Match =
              quote[key] !== po[key]
                ? "no"
                : key === "unitPrice" && po.source === "Scan"
                  ? "unproven"
                  : "yes";
            return (
              <tr key={key} data-match={match}>
                <th scope="row">{label}</th>
                <td className="quote-cell">{formatField(key, quote[key])}</td>
                <td className="sign-cell">
                  <span className="sign" aria-hidden="true">
                    {MATCH[match].sign}
                  </span>
                </td>
                <td className="po-cell">
                  <span className="value">{formatField(key, po[key])}</span>
                  <span className="match-word">{MATCH[match].words}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="extraction" data-low={isLowConfidenceScan(po)}>
        <span>
          Unit price read from a {po.source === "Scan" ? "scan" : "digital PO"} with{" "}
          {po.priceConfidence.toFixed(2)} confidence
        </span>
        <span className="meter" aria-hidden="true">
          <span style={{ width: `${po.priceConfidence * 100}%` }} />
        </span>
      </div>

      {blocked && (
        <div className="outcome" data-tone="blocked" role="alert" tabIndex={-1} ref={outcomeRef}>
          <div>
            <h3>
              v{po.version} was not approved because v{blocked.current.version} has replaced it
            </h3>
            <Changes changes={blocked.changes} />
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => props.onOpenVersion(blocked.current.version)}
          >
            Open v{blocked.current.version}
          </button>
        </div>
      )}

      {approved && (
        <div className="outcome" data-tone="approved" role="status" tabIndex={-1} ref={outcomeRef}>
          <div>
            <h3>
              {superseded
                ? `You approved v${po.version} before v${current.version} arrived`
                : `You approved v${po.version}`}
            </h3>
            {!superseded && !next && <p>Every order in the queue is approved.</p>}
          </div>
          <div className="actions">
            {!superseded && (
              <button type="button" className="quiet" onClick={props.onUndoApproval}>
                Undo approval
              </button>
            )}
            {superseded ? (
              <button
                type="button"
                className="primary"
                onClick={() => props.onOpenVersion(current.version)}
              >
                Open v{current.version}
              </button>
            ) : (
              next && (
                <button type="button" className="primary" onClick={() => props.onOpenNext(next)}>
                  Open {next.id}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {!approved && !blocked && (
        <div className="decision">
          <p>
            {superseded
              ? `v${current.version} has replaced this version.`
              : needsReview
                ? "Approve only once you have settled the point above."
                : "Nothing stands in the way of approving this order."}
          </p>
          <button
            type="button"
            className={needsReview || superseded ? undefined : "primary"}
            onClick={props.onApprove}
          >
            Approve v{po.version}
          </button>
        </div>
      )}
    </article>
  );
}
