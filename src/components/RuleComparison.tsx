import { evaluateRule, formatRatio } from "../logic/evaluation";
import { EVALUATION_ORDERS, OUTCOMES, QUOTE, VERIFIED } from "../logic/fixtures";
import { ACTIVE_RULE, RULES } from "../logic/rules";

const RESULTS = RULES.map((rule) => ({
  rule,
  result: evaluateRule(rule, EVALUATION_ORDERS, QUOTE, OUTCOMES),
}));

export function RuleComparison() {
  return (
    <section className="rules" aria-labelledby="rules-heading">
      <h2 id="rules-heading">Auto-clear rules compared</h2>
      <p className="rules-intro">
        Scored on PO-001 to PO-008. A clear is incorrect when the verified outcome is Review. Rules
        never see the verified outcomes.
      </p>

      <div className="scroll">
        <table className="scores">
          <thead>
            <tr>
              <td rowSpan={2} />
              <th scope="colgroup" colSpan={2}>All orders</th>
              <th scope="colgroup" colSpan={2}>Scans only</th>
            </tr>
            <tr>
              <th scope="col">Auto-clears / total</th>
              <th scope="col">Incorrect / auto-clears</th>
              <th scope="col">Auto-clears / total</th>
              <th scope="col">Incorrect / auto-clears</th>
            </tr>
          </thead>
          <tbody>
            {RESULTS.map(({ rule, result }) => (
              <tr key={rule.id} data-active={rule === ACTIVE_RULE}>
                <th scope="row">
                  {rule.name}
                  {rule === ACTIVE_RULE && <span className="in-use">Used in the queue</span>}
                  <span className="rule-description">{rule.description}</span>
                </th>
                <td>{formatRatio(result.overall.autoClears)}</td>
                <td>{formatRatio(result.overall.incorrectClears)}</td>
                <td>{formatRatio(result.scans.autoClears)}</td>
                <td>{formatRatio(result.scans.incorrectClears)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rationale">
        <h3>Why the queue uses “{ACTIVE_RULE.name}”</h3>
        <p>
          Exact match clears PO-006, where the scan misread ₹1,800 as ₹1,300 at 0.98 confidence. A
          confidence cut-off would not help, because the correct scan PO-005 also scored 0.98.
          Sending every scan to an operator avoids that wrong clear.
        </p>
        <p>
          The cost is that PO-005 and PO-007 now need a manual check they would have passed. Eight
          orders, with only one cleared, is too few to call the rule safe. Score it on more orders
          before clearing anything unattended.
        </p>
      </div>

      <details>
        <summary>See each order’s result</summary>
        <div className="scroll">
          <table className="orders">
            <thead>
              <tr>
                <th scope="col">PO</th>
                <th scope="col">Source</th>
                {RULES.map((rule) => (
                  <th scope="col" key={rule.id}>{rule.name}</th>
                ))}
                <th scope="col">Verified outcome</th>
              </tr>
            </thead>
            <tbody>
              {EVALUATION_ORDERS.map((po) => {
                const { outcome, note } = VERIFIED[po.id];
                return (
                  <tr key={po.id}>
                    <th scope="row">{po.id}</th>
                    <td>{po.source}</td>
                    {RULES.map((rule) => {
                      const clears =
                        rule.assess(po, QUOTE).recommendation === "Eligible for auto-clear";
                      const incorrect = clears && outcome === "Review";
                      return (
                        <td key={rule.id} data-incorrect={incorrect}>
                          {incorrect ? "Clear, incorrect" : clears ? "Clear" : "Review"}
                        </td>
                      );
                    })}
                    <td>
                      {outcome}
                      {note && <span className="outcome-note">{note}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
