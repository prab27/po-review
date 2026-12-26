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
      <h2 id="simulator-heading">Simulate a delivery</h2>
      <p>Open PO-009, then send its correction while you have v1 on screen.</p>
      <div className="actions">
        <button type="button" onClick={() => onDeliver(correction.v2)}>
          Deliver PO-009 v2
        </button>
        <button type="button" onClick={() => onDeliver(correction.v1)}>
          Replay PO-009 v1
        </button>
      </div>
      <ol className="delivery-log" aria-live="polite" aria-label="Delivery log">
        {log.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
      <button type="button" className="quiet" onClick={onReset}>
        Reset all orders
      </button>
    </section>
  );
}
