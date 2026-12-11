import type { LucideIcon } from "lucide-react";

export function MetricCard({ label, value, detail, icon: Icon, tone = "" }: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone?: string;
}) {
  return (
    <div className="panel metric-card">
      <dt><span>{label}</span><span className="metric-icon"><Icon size={17} aria-hidden="true" /></span></dt>
      <dd className={`metric-value ${tone}`}>{value}</dd>
      <dd className="metric-detail">{detail}</dd>
    </div>
  );
}
