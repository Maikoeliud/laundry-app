import type { Laundry } from "../useLaundry";
import { money } from "../utils";

export function ReportsPage({ data }: { data: Laundry }) {
  const report = data.report;
  if (!report) return <p className="notice">No reported data is available yet.</p>;

  const statuses = ["Washing", "Ready", "Paid", "Delivered"];

  return (
    <section>
      <h2>Workspace report</h2>
      <div className="stats report-stats">
        <div><strong>{report.total_orders}</strong><span>All orders</span></div>
        <div><strong>{report.active_orders}</strong><span>Active orders</span></div>
        <div><strong>{report.ready_orders}</strong><span>Ready for pickup</span></div>
        <div><strong>{money(Number(report.revenue))}</strong><span>Collected revenue</span></div>
      </div>
      <article>
        <h2>Orders by status</h2>
        {statuses.map((status) => {
          const count = report.status_counts[status] ?? 0;
          const percentage = report.total_orders ? (count / report.total_orders) * 100 : 0;
          return (
            <div className="report-row" key={status}>
              <span>{status} <strong>{count}</strong></span>
              <div className="report-track"><div style={{ width: `${percentage}%` }} /></div>
            </div>
          );
        })}
      </article>
    </section>
  );
}
