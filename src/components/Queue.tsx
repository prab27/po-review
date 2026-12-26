import { QUOTE } from "../logic/fixtures";
import { currentVersion, type OrderBook } from "../logic/orders";
import { ACTIVE_RULE } from "../logic/rules";

interface Props {
  book: OrderBook;
  openId: string;
  onOpen: (id: string, version: number) => void;
}

export function Queue({ book, openId, onOpen }: Props) {
  return (
    <section aria-labelledby="queue-heading">
      <h2 id="queue-heading">Queue</h2>
      <ul className="queue">
        {book.map((record) => {
          const current = currentVersion(record);
          const { recommendation } = ACTIVE_RULE.assess(current, QUOTE);
          const approved = record.approvedVersion === current.version;
          return (
            <li key={record.id}>
              <button
                type="button"
                className="queue-item"
                aria-current={record.id === openId ? "true" : undefined}
                onClick={() => onOpen(record.id, current.version)}
              >
                <span className="queue-id">
                  {record.id} <span className="queue-version">v{current.version}</span>
                </span>
                <span className="queue-source">{current.source}</span>
                <span
                  className="queue-status"
                  data-tone={approved ? "done" : recommendation === "Needs review" ? "review" : "clear"}
                >
                  {approved ? "Approved" : recommendation}
                </span>
                {record.inManualReview && !approved && (
                  <span className="queue-note">In manual review</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
