import { QUOTE } from "../logic/fixtures";
import { currentVersion, isDone, type OrderBook } from "../logic/orders";
import { ACTIVE_RULE } from "../logic/rules";

interface Props {
  book: OrderBook;
  openId: string;
  onOpen: (id: string, version: number) => void;
}

export function Queue({ book, openId, onOpen }: Props) {
  return (
    <section id="queue" className="queue-panel" aria-labelledby="queue-heading">
      <div className="queue-head">
        <h2 id="queue-heading">Queue</h2>
        <p>
          {book.filter(isDone).length} of {book.length} approved
        </p>
      </div>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${(book.filter(isDone).length / book.length) * 100}%` }} />
      </div>
      <ul className="queue">
        {book.map((record) => {
          const current = currentVersion(record);
          const { recommendation, summary } = ACTIVE_RULE.assess(current, QUOTE);
          const approved = isDone(record);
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
                <span
                  className="tag"
                  data-tone={approved ? "done" : recommendation === "Needs review" ? "review" : "clear"}
                >
                  {approved ? "Approved" : recommendation}
                </span>
                <span className="queue-summary">
                  {current.source}. {summary}
                </span>
                {record.inManualReview && !approved && (
                  <span className="queue-summary">In manual review</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
