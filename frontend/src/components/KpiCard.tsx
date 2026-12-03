import { ArrowDownRight, ArrowUpRight, Flame, GitCommitHorizontal, GitPullRequest, Rocket } from "lucide-react";
import type { KpiMetric } from "../types/api";

const ICON_MAP: Record<string, { icon: typeof GitCommitHorizontal; color: string; bg: string; stroke: string }> = {
  commits: {
    icon: GitCommitHorizontal,
    color: "text-indigo-300",
    bg: "bg-indigo-500/15 border-indigo-400/25",
    stroke: "#818CF8",
  },
  prs_merged: {
    icon: GitPullRequest,
    color: "text-cyan-300",
    bg: "bg-cyan-500/15 border-cyan-400/25",
    stroke: "#22D3EE",
  },
  focus_hours: {
    icon: Flame,
    color: "text-emerald-300",
    bg: "bg-emerald-500/15 border-emerald-400/25",
    stroke: "#10B981",
  },
  deployments: {
    icon: Rocket,
    color: "text-amber-300",
    bg: "bg-amber-500/15 border-amber-400/25",
    stroke: "#F59E0B",
  },
};

export function KpiCard({ metric, index }: { metric: KpiMetric; index: number }) {
  const theme = ICON_MAP[metric.id] ?? ICON_MAP.commits;
  const Icon = theme.icon;
  const isPositive = metric.delta_percent >= 0;
  const goodTrend = metric.positive_is_good ? isPositive : !isPositive;

  // Build crisp SVG sparkline path
  const values = metric.sparkline.length > 1 ? metric.sparkline : [0, metric.value];
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;
  const width = 92;
  const height = 30;
  const points = values.map((val, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - 4 - ((val - minVal) / range) * (height - 8);
    return { x, y };
  });
  const linePath = points.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const gradId = `kpi-grad-${metric.id}`;

  return (
    <div
      className="panel-surface panel-surface-hover animate-fade-up relative overflow-hidden rounded-2xl p-5"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{metric.label}</p>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="tabular-nums text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {metric.formatted_value}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                goodTrend
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                  : "bg-rose-500/15 text-rose-300 border border-rose-500/25"
              }`}
            >
              {isPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {isPositive ? "+" : ""}
              {metric.delta_percent.toFixed(1)}%
            </span>
          </div>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${theme.bg} ${theme.color}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-xs text-slate-400 leading-relaxed">{metric.subtitle}</p>
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.stroke} stopOpacity="0.35" />
              <stop offset="100%" stopColor={theme.stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradId})`} />
          <path d={linePath} fill="none" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="2.8"
            fill={theme.stroke}
          />
        </svg>
      </div>
    </div>
  );
}
