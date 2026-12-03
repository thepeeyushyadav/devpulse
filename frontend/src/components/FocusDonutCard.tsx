import { useState } from "react";
import { Clock3, Zap } from "lucide-react";
import type { FocusSummary } from "../types/api";

export function FocusDonutCard({ focus }: { focus: FocusSummary }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const size = 160;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;
  const segments = focus.allocations.map((item, idx) => {
    const startPct = cumulativePct;
    cumulativePct += item.percentage;
    const dashLen = (item.percentage / 100) * circumference;
    const dashOffset = -((startPct / 100) * circumference);
    return { ...item, idx, dashLen, dashOffset };
  });

  const activeItem = hoveredIdx !== null ? focus.allocations[hoveredIdx] : null;

  return (
    <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">Focus Allocation</h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 tabular-nums">
            <Zap className="h-3 w-3" />
            {focus.flow_efficiency.toFixed(0)}% Flow
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Average deep-focus block: <span className="tabular-nums text-slate-200">{focus.avg_session_minutes} min</span>
        </p>

        {/* SVG Ring Chart */}
        <div className="relative my-5 flex items-center justify-center">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgba(30, 41, 59, 0.7)"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => (
              <circle
                key={seg.category}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hoveredIdx === seg.idx ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${Math.max(0, seg.dashLen - 3)} ${circumference}`}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-200"
                opacity={hoveredIdx === null || hoveredIdx === seg.idx ? 1 : 0.4}
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="tabular-nums text-2xl font-bold text-white">
              {activeItem ? `${activeItem.hours.toFixed(1)}h` : `${focus.total_hours.toFixed(1)}h`}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
              {activeItem ? activeItem.category : "Total Logged"}
            </span>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="space-y-2.5">
        {focus.allocations.map((item, idx) => (
          <div
            key={item.category}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`rounded-lg px-2 py-1.5 transition cursor-default ${
              hoveredIdx === idx ? "bg-slate-800/70" : "hover:bg-slate-800/40"
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-slate-200">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                {item.category}
              </span>
              <span className="font-mono tabular-nums text-slate-300">
                {item.hours.toFixed(1)}h <span className="text-slate-500">({item.percentage.toFixed(0)}%)</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
