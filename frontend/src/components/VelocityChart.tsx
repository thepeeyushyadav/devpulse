import { useMemo, useState } from "react";
import { Activity } from "lucide-react";
import type { VelocityPoint } from "../types/api";

type SeriesKey = "commits" | "focus_hours" | "prs_merged";

const SERIES_META: Record<
  SeriesKey,
  { label: string; color: string; unit: string; badgeBg: string }
> = {
  commits: {
    label: "Commits",
    color: "#6366F1",
    unit: "commits",
    badgeBg: "bg-indigo-500/15 text-indigo-300 border-indigo-400/30",
  },
  focus_hours: {
    label: "Focus Hours",
    color: "#22D3EE",
    unit: "hrs",
    badgeBg: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
  },
  prs_merged: {
    label: "PRs Merged",
    color: "#10B981",
    unit: "PRs",
    badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  },
};

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)}, ${cx.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export function VelocityChart({
  data,
  rangeLabel,
}: {
  data: VelocityPoint[];
  rangeLabel: string;
}) {
  const [activeKey, setActiveKey] = useState<SeriesKey>("commits");
  const [showCompare, setShowCompare] = useState<boolean>(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 760;
  const height = 264;
  const pad = { top: 20, right: 18, bottom: 34, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const secondaryKey: SeriesKey = activeKey === "commits" ? "focus_hours" : "commits";

  const chartGeometry = useMemo(() => {
    if (!data.length) {
      return {
        primaryCoords: [],
        secondaryCoords: [],
        maxPrimary: 10,
        ticks: [0, 5, 10],
        xLabels: [] as Array<{ idx: number; x: number; label: string }>,
      };
    }

    const primaryVals = data.map((d) => Number(d[activeKey]));
    const secondaryVals = data.map((d) => Number(d[secondaryKey]));
    const rawMax = Math.max(...primaryVals, 1);
    const maxPrimary = Math.ceil(rawMax * 1.15);
    const maxSecondary = Math.ceil(Math.max(...secondaryVals, 1) * 1.15);

    const stepX = data.length > 1 ? plotW / (data.length - 1) : plotW;

    const primaryCoords = primaryVals.map((val, idx) => ({
      x: pad.left + idx * stepX,
      y: pad.top + plotH - (val / maxPrimary) * plotH,
    }));

    const secondaryCoords = secondaryVals.map((val, idx) => ({
      x: pad.left + idx * stepX,
      y: pad.top + plotH - (val / maxSecondary) * plotH,
    }));

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxPrimary * t));
    const labelStep = Math.max(1, Math.ceil(data.length / 7));
    const xLabels = data
      .map((pt, idx) => ({ idx, x: pad.left + idx * stepX, label: pt.label }))
      .filter((_, idx) => idx % labelStep === 0 || idx === data.length - 1);

    return { primaryCoords, secondaryCoords, maxPrimary, ticks, xLabels };
  }, [data, activeKey, secondaryKey, plotW, plotH, pad.left, pad.top]);

  const primaryPath = useMemo(
    () => buildSmoothPath(chartGeometry.primaryCoords),
    [chartGeometry.primaryCoords],
  );
  const secondaryPath = useMemo(
    () => buildSmoothPath(chartGeometry.secondaryCoords),
    [chartGeometry.secondaryCoords],
  );

  const primaryArea = useMemo(() => {
    const coords = chartGeometry.primaryCoords;
    if (!coords.length) return "";
    const bottomY = pad.top + plotH;
    return `${primaryPath} L ${coords[coords.length - 1].x.toFixed(2)} ${bottomY} L ${coords[0].x.toFixed(2)} ${bottomY} Z`;
  }, [primaryPath, chartGeometry.primaryCoords, pad.top, plotH]);

  const activePoint = hoveredIdx !== null && data[hoveredIdx] ? data[hoveredIdx] : null;
  const activeCoord =
    hoveredIdx !== null && chartGeometry.primaryCoords[hoveredIdx]
      ? chartGeometry.primaryCoords[hoveredIdx]
      : null;

  const meta = SERIES_META[activeKey];
  const secondaryMeta = SERIES_META[secondaryKey];

  return (
    <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">Engineering Velocity Trend</h2>
            <span className="rounded-md border border-slate-700/70 bg-slate-800/70 px-2 py-0.5 text-[11px] font-medium text-slate-300">
              {rangeLabel}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Interactive telemetry across commits, deep-work focus blocks, and merged PR throughput.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(SERIES_META) as SeriesKey[]).map((key) => {
            const selected = activeKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveKey(key)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  selected
                    ? SERIES_META[key].badgeBg
                    : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {SERIES_META[key].label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowCompare((prev) => !prev)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              showCompare
                ? "border-slate-600 bg-slate-800 text-slate-200"
                : "border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300"
            }`}
            title="Toggle normalized overlay comparison"
          >
            + {secondaryMeta.label}
          </button>
        </div>
      </div>

      <div className="relative mt-5">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-60 w-full select-none overflow-visible sm:h-64"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="velocityAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.color} stopOpacity="0.34" />
              <stop offset="75%" stopColor={meta.color} stopOpacity="0.06" />
              <stop offset="100%" stopColor={meta.color} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {chartGeometry.ticks.map((tick, idx) => {
            const y = pad.top + plotH - (tick / chartGeometry.maxPrimary) * plotH;
            return (
              <g key={`${tick}-${idx}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.1)"
                  strokeDasharray="3 4"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Secondary Comparison Overlay */}
          {showCompare && secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke={secondaryMeta.color}
              strokeOpacity="0.45"
              strokeWidth="1.75"
              strokeDasharray="4 4"
            />
          )}

          {/* Primary Gradient Area & Curve */}
          {primaryArea && <path d={primaryArea} fill="url(#velocityAreaGrad)" />}
          {primaryPath && (
            <path
              key={`${activeKey}-${data.length}`}
              d={primaryPath}
              fill="none"
              stroke={meta.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              className="animate-draw-line"
            />
          )}

          {/* X Axis Labels */}
          {chartGeometry.xLabels.map((item) => (
            <text
              key={`${item.idx}-${item.label}`}
              x={item.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-mono"
            >
              {item.label}
            </text>
          ))}

          {/* Active Crosshair & Dot */}
          {activeCoord && (
            <g>
              <line
                x1={activeCoord.x}
                y1={pad.top}
                x2={activeCoord.x}
                y2={pad.top + plotH}
                stroke="rgba(148, 163, 184, 0.35)"
                strokeDasharray="2 3"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r="7"
                fill={meta.color}
                fillOpacity="0.22"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r="4"
                fill={meta.color}
                stroke="#0B0F1A"
                strokeWidth="2"
              />
            </g>
          )}

          {/* Invisible Interactive Hit Targets */}
          {chartGeometry.primaryCoords.map((pt, idx) => {
            const sliceW =
              data.length > 1 ? plotW / (data.length - 1) : plotW;
            return (
              <rect
                key={idx}
                x={Math.max(pad.left, pt.x - sliceW / 2)}
                y={pad.top}
                width={sliceW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredIdx(idx)}
              />
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {activePoint && activeCoord && (
          <div
            className="pointer-events-none absolute top-2 z-20 w-52 rounded-xl border border-slate-700/80 bg-slate-950/95 p-3 shadow-2xl backdrop-blur-md transition-all duration-100"
            style={{
              left: `${Math.min(72, Math.max(4, (activeCoord.x / width) * 100 - 12))}%`,
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="text-xs font-semibold text-white">{activePoint.label}</span>
              <span className="font-mono text-[10px] text-slate-400">{activePoint.date}</span>
            </div>
            <div className="mt-2 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-indigo-400" />
                  Commits
                </span>
                <span className="font-mono font-medium text-white tabular-nums">{activePoint.commits}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-cyan-400" />
                  Focus Hours
                </span>
                <span className="font-mono font-medium text-white tabular-nums">{activePoint.focus_hours}h</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  PRs Merged
                </span>
                <span className="font-mono font-medium text-white tabular-nums">{activePoint.prs_merged}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[11px] text-slate-400">
                <span>Lines Changed</span>
                <span className="font-mono tabular-nums">{activePoint.lines_changed.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Legend Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full" style={{ backgroundColor: meta.color }} />
            Primary: <strong className="font-medium text-slate-200">{meta.label}</strong>
          </span>
          {showCompare && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-0.5 w-4 border-t-2 border-dashed"
                style={{ borderColor: secondaryMeta.color }}
              />
              Overlay: <strong className="font-medium text-slate-300">{secondaryMeta.label}</strong>
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-500">Hover chart points to inspect daily metrics</span>
      </div>
    </div>
  );
}
