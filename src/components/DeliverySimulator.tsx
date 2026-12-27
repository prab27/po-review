import type { PurchaseOrder } from "../logic/types";

interface Props {
  correction: { v1: PurchaseOrder; v2: PurchaseOrder };
  log: string[];
  onDeliver: (po: PurchaseOrder) => void;
  onReset: () => void;
}

export function DeliverySimulator({ correction, log, onDeliver, onReset }: Props) {
  return (
    <section className="simulator" aria-labelledby="simulator-heading">
      <div>
        <h2 id="simulator-heading">Simulate a delivery</h2>
        <p>Open PO-009 v1, deliver v2, then try to approve v1.</p>
      </div>
      <div className="actions">
        <button type="button" onClick={() => onDeliver(correction.v2)}>
          Deliver PO-009 v2
        </button>
        <button type="button" onClick={() => onDeliver(correction.v1)}>
          Replay PO-009 v1
        </button>
        <button type="button" className="quiet" onClick={onReset}>
          Reset all orders
        </button>
      </div>
      <ol className="delivery-log" aria-live="polite" aria-label="Delivery log">
        {log.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
