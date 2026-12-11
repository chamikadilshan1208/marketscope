import { useId } from "react";
import { compareErrors, evaluatedModels, type Evaluation } from "@/lib/evaluation";

export function EvaluationTable({ evaluation }: { evaluation: Evaluation }) {
  const title = useId();

  return (
    <section className="panel chart-panel forecast-metrics" aria-labelledby={title}>
      <div className="chart-header">
        <div>
          <h2 id={title}>Backtest error metrics</h2>
          <p>Lower values indicate smaller errors. Highlights use the API’s full precision.</p>
        </div>
      </div>
      <table>
        <thead>
          <tr><th scope="col">Metric</th>{evaluatedModels.map(({ key, name }) => <th key={key} scope="col">{name}</th>)}</tr>
        </thead>
        <tbody>
          {compareErrors(evaluation).map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.label}<small>{row.description}</small></th>
              {evaluatedModels.map(({ key }) => (
                <td key={key} className={row.winner === key ? "evaluation-winner" : undefined}>
                  {row.format(row[key])}
                  {row.winner === key && <small>Lower error</small>}
                  {row.winner === null && <small>Tied</small>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
