import { useState } from "react";
import { Award, Code2, Cpu, Gauge, GitPullRequestArrow, Layers } from "lucide-react";
import type { AnalyticsResponse, HourlyActivityCell } from "../types/api";

const HOUR_LABELS = [0, 3, 6, 9, 12, 15, 18, 21];

const RHYTHM_COLORS: Record<number, string> = {
  0: "bg-[#121824] border-[#1B2333]",
  1: "bg-indigo-950/80 border-indigo-900/70",
  2: "bg-indigo-800/70 border-indigo-700/70",
  3: "bg-indigo-500/80 border-indigo-400/70",
  4: "bg-cyan-400 border-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.4)]",
};

const TIER_STYLES: Record<string, string> = {
  Elite: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  High: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
  Medium: "border-amber-500/30 bg-amber-500/15 text-amber-300",
};

export function AnalyticsView({ data }: { data: AnalyticsResponse }) {
  const [hoveredCell, setHoveredCell] = useState<HourlyActivityCell | null>(null);
  const [hoveredLang, setHoveredLang] = useState<string | null>(null);

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const maxStageHours = Math.max(...data.pr_cycle_stages.map((s) => Math.max(s.avg_hours, s.target_hours)), 1);

  const maxWorkTotal = Math.max(
    ...data.work_mix.map((w) => w.features + w.fixes + w.refactors + w.tests),
    1,
  );

  // Language donut math
  const donutSize = 152;
  const donutStroke = 18;
  const radius = (donutSize - donutStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offsetPct = 0;
  const langArcs = data.languages.map((lang) => {
    const start = offsetPct;
    offsetPct += lang.percentage;
    return {
      ...lang,
      dash: (lang.percentage / 100) * circumference,
      offset: -((start / 100) * circumference),
    };
  });

  return (
    <div className="space-y-6">
      {/* DORA Delivery Metrics */}
      <section aria-label="DORA engineering delivery metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {data.dora_metrics.map((metric, idx) => (
            <div
              key={metric.id}
              className="panel-surface panel-surface-hover animate-fade-up rounded-2xl p-5"
              style={{ animationDelay: `${idx * 55}ms` }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {metric.label}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    TIER_STYLES[metric.tier] ?? TIER_STYLES.High
                  }`}
                >
                  <Award className="h-3 w-3" />
                  {metric.tier}
                </span>
              </div>
              <div className="mt-3 tabular-nums text-2xl font-bold text-white">{metric.value}</div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-slate-400">{metric.benchmark}</span>
                <span className="font-medium text-emerald-300">{metric.delta}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PR Cycle Time + Language Breakdown */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* PR Cycle Time Breakdown */}
        <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <GitPullRequestArrow className="h-4 w-4 text-cyan-400" />
                <h2 className="text-base font-semibold text-white">PR Cycle Time Breakdown</h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                End-to-end duration from initial commit to production merge.
              </p>
            </div>
            <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Total Cycle</div>
              <div className="font-mono text-base font-bold tabular-nums text-white">
                {data.total_pr_cycle_hours.toFixed(1)} hrs
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {data.pr_cycle_stages.map((stage) => {
              const barPct = Math.min(100, (stage.avg_hours / maxStageHours) * 100);
              const targetPct = Math.min(100, (stage.target_hours / maxStageHours) * 100);
              const statusColor =
                stage.status === "optimal"
                  ? "from-emerald-400 to-cyan-400"
                  : stage.status === "watch"
                    ? "from-amber-400 to-orange-400"
                    : "from-rose-500 to-amber-500";
              return (
                <div key={stage.stage} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-200">{stage.stage}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                          stage.status === "optimal"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : stage.status === "watch"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {stage.status}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-300">
                      <strong className="text-white">{stage.avg_hours}h</strong>{" "}
                      <span className="text-slate-500">/ {stage.target_hours}h target</span>
                    </div>
                  </div>
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${statusColor} transition-all duration-500`}
                      style={{ width: `${barPct}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-white/70"
                      style={{ left: `${targetPct}%` }}
                      title={`Target: ${stage.target_hours}h`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Language & Stack Distribution */}
        <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6 xl:col-span-5">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">Language Distribution</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">Active codebase composition by committed lines and PR volume.</p>

          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative shrink-0">
              <svg width={donutSize} height={donutSize} viewBox={`0 0 ${donutSize} ${donutSize}`} className="-rotate-90">
                <circle
                  cx={donutSize / 2}
                  cy={donutSize / 2}
                  r={radius}
                  fill="none"
                  stroke="rgba(30,41,59,0.7)"
                  strokeWidth={donutStroke}
                />
                {langArcs.map((arc) => (
                  <circle
                    key={arc.name}
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={radius}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth={hoveredLang === arc.name ? donutStroke + 3 : donutStroke}
                    strokeDasharray={`${Math.max(0, arc.dash - 2.5)} ${circumference}`}
                    strokeDashoffset={arc.offset}
                    opacity={hoveredLang === null || hoveredLang === arc.name ? 1 : 0.35}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredLang(arc.name)}
                    onMouseLeave={() => setHoveredLang(null)}
                  />
                ))}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-lg font-bold tabular-nums text-white">
                  {hoveredLang
                    ? `${data.languages.find((l) => l.name === hoveredLang)?.percentage ?? 0}%`
                    : `${data.languages.length}`}
                </span>
                <span className="text-[11px] text-slate-400">{hoveredLang ?? "Stacks"}</span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {data.languages.map((lang) => (
                <div
                  key={lang.name}
                  onMouseEnter={() => setHoveredLang(lang.name)}
                  onMouseLeave={() => setHoveredLang(null)}
                  className={`rounded-lg px-2 py-1 transition ${
                    hoveredLang === lang.name ? "bg-slate-800/75" : "hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-200">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: lang.color }} />
                      {lang.name}
                    </span>
                    <span className="font-mono tabular-nums text-slate-300">{lang.percentage}%</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span>{(lang.lines_of_code / 1000).toFixed(1)}k LOC</span>
                    <span>{lang.commits} commits</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Hourly Coding Rhythm + Work Mix */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 7x24 Hourly Matrix */}
        <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-indigo-400" />
                <h2 className="text-base font-semibold text-white">Hourly Flow &amp; Commit Rhythm</h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">Peak window: {data.peak_window_label}</p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span>Quiet</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span key={lvl} className={`h-2.5 w-2.5 rounded-[3px] border ${RHYTHM_COLORS[lvl]}`} />
              ))}
              <span>Peak</span>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto pb-1">
            <div className="min-w-[560px]">
              <div className="mb-1.5 flex pl-10 text-[10px] font-mono text-slate-500">
                {Array.from({ length: 24 }).map((_, h) => (
                  <div key={h} className="flex-1 text-center">
                    {HOUR_LABELS.includes(h) ? `${String(h).padStart(2, "0")}` : ""}
                  </div>
                ))}
              </div>

              <div className="space-y-1.5" onMouseLeave={() => setHoveredCell(null)}>
                {days.map((dayLabel, dIdx) => {
                  const rowCells = data.hourly_rhythm.filter((c) => c.day_index === dIdx);
                  return (
                    <div key={dayLabel} className="flex items-center gap-2">
                      <span className="w-8 shrink-0 text-[11px] text-slate-400">{dayLabel}</span>
                      <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
                        {rowCells.map((cell) => (
                          <button
                            key={`${cell.day_index}-${cell.hour}`}
                            type="button"
                            onMouseEnter={() => setHoveredCell(cell)}
                            aria-label={`${cell.day_label} ${cell.hour}:00 — ${cell.commits} commits`}
                            className={`h-4 rounded-[3px] border transition-transform duration-100 hover:scale-125 ${
                              RHYTHM_COLORS[cell.intensity] ?? RHYTHM_COLORS[0]
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 min-h-[20px] border-t border-slate-800/80 pt-3 text-xs text-slate-400">
            {hoveredCell ? (
              <div className="flex flex-wrap items-center gap-2 text-slate-200">
                <span className="font-mono font-semibold text-white">
                  {hoveredCell.day_label} {String(hoveredCell.hour).padStart(2, "0")}:00–
                  {String(hoveredCell.hour).padStart(2, "0")}:59 UTC
                </span>
                <span className="text-slate-600">•</span>
                <span className="tabular-nums text-indigo-300">{hoveredCell.commits} commits</span>
                <span className="text-slate-600">•</span>
                <span className="tabular-nums text-cyan-300">{hoveredCell.focus_minutes}m focus</span>
              </div>
            ) : (
              <span>Hover any time slot to inspect hourly engineering density.</span>
            )}
          </div>
        </div>

        {/* Weekly Work Mix */}
        <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">Engineering Work Mix</h2>
            </div>
            <Gauge className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-1 text-xs text-slate-400">Weekly distribution across features, fixes, refactors, and tests.</p>

          <div className="mt-5 space-y-3.5">
            {data.work_mix.map((w) => {
              const total = w.features + w.fixes + w.refactors + w.tests;
              const widthScale = (total / maxWorkTotal) * 100;
              const fPct = (w.features / Math.max(1, total)) * 100;
              const fxPct = (w.fixes / Math.max(1, total)) * 100;
              const rPct = (w.refactors / Math.max(1, total)) * 100;
              const tPct = (w.tests / Math.max(1, total)) * 100;
              return (
                <div key={w.week} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-300">{w.week}</span>
                    <span className="font-mono tabular-nums text-slate-400">{total} tasks</span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-slate-900/90 p-0.5">
                    <div className="flex h-full overflow-hidden rounded-full gap-0.5" style={{ width: `${widthScale}%` }}>
                      <div className="bg-indigo-500" style={{ width: `${fPct}%` }} title={`Features: ${w.features}`} />
                      <div className="bg-amber-400" style={{ width: `${fxPct}%` }} title={`Fixes: ${w.fixes}`} />
                      <div className="bg-cyan-400" style={{ width: `${rPct}%` }} title={`Refactors: ${w.refactors}`} />
                      <div className="bg-emerald-400" style={{ width: `${tPct}%` }} title={`Tests: ${w.tests}`} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-3 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-500" /> Features
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Bug Fixes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-cyan-400" /> Refactors
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Tests
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
