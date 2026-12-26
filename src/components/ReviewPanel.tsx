import { useEffect, useRef } from "react";
import { FIELDS, formatField, type FieldDifference } from "../logic/fields";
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
  onApprove: () => void;
  onOpenVersion: (version: number) => void;
  onDraft: () => void;
  onEditDraft: (text: string) => void;
}

export function ReviewPanel(props: Props) {
  const { record, po, quote, blocked, draft } = props;
  const { recommendation, reason } = ACTIVE_RULE.assess(po, quote);
  const needsReview = recommendation === "Needs review";
  const current = currentVersion(record);
  const superseded = current.version !== po.version;
  const approved = record.approvedVersion === po.version;

  const blockedRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (blocked) blockedRef.current?.focus();
  }, [blocked]);

  return (
    <article className="review" aria-labelledby="review-heading">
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

      <div className="verdict" data-tone={needsReview ? "review" : "clear"}>
        <p className="verdict-title">{recommendation}</p>
        <p>{reason}</p>
        <p className="verdict-rule">Recommended by the “{ACTIVE_RULE.name}” rule</p>
      </div>

      {record.inManualReview && !approved && !superseded && (
        <p className="aside">This PO is in manual review, so it needs an operator’s decision either way.</p>
      )}
      {!approved && !superseded && record.approvedVersion !== null && (
        <p className="aside">
          v{record.approvedVersion} was approved before this version arrived. That approval does not
          cover v{po.version}.
        </p>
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
            return (
              <tr key={key} data-match={matches}>
                <th scope="row">{label}</th>
                <td className="quote-cell">{formatField(key, quote[key])}</td>
                <td className="po-cell">
                  <span className="value">{formatField(key, po[key])}</span>
                  <span className="match-word">{matches ? "Matches" : "Differs"}</span>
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
        <div className="blocked" role="alert" tabIndex={-1} ref={blockedRef}>
          <h3>
            v{po.version} was not approved because v{blocked.current.version} has replaced it
          </h3>
          {blocked.changes.length > 0 ? (
            <ul>
              {blocked.changes.map((change) => (
                <li key={change.key}>
                  {change.label} changed from <del>{change.from}</del> to <ins>{change.to}</ins>
                </li>
              ))}
            </ul>
          ) : (
            <p>SKU, quantity and unit price are unchanged.</p>
          )}
          <button
            type="button"
            className="primary"
            onClick={() => props.onOpenVersion(blocked.current.version)}
          >
            Open v{blocked.current.version}
          </button>
        </div>
      )}

      {approved ? (
        <p className="approved" role="status">
          {po.id} v{po.version} approved
        </p>
      ) : (
        !blocked && (
          <div className="actions">
            <button type="button" className="primary" onClick={props.onApprove}>
              Approve v{po.version}
            </button>
          </div>
        )
      )}

      {needsReview && !superseded && !approved && (
        <DraftNote draft={draft} onDraft={props.onDraft} onEdit={props.onEditDraft} />
      )}
    </article>
  );
}
