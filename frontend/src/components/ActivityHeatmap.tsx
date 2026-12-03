import { useMemo, useState } from "react";
import { CalendarDays, Flame, Sparkles, Trophy } from "lucide-react";
import type { HeatmapDay, HeatmapSummary } from "../types/api";

const LEVEL_STYLES: Record<number, string> = {
  0: "bg-[#151B28] border-[#1E2738]",
  1: "bg-[#0E4429] border-[#145836]",
  2: "bg-[#006D32] border-[#058841]",
  3: "bg-[#26A641] border-[#30BF4E]",
  4: "bg-[#39D353] border-[#5EE875] shadow-[0_0_8px_rgba(57,211,83,0.35)]",
};

const WEEKDAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

export function ActivityHeatmap({
  days,
  summary,
}: {
  days: HeatmapDay[];
  summary: HeatmapSummary;
}) {
  const [hovered, setHovered] = useState<{ day: HeatmapDay; weekIdx: number } | null>(null);

  const { weeks, monthLabels } = useMemo(() => {
    if (!days.length) {
      return { weeks: [] as Array<Array<HeatmapDay | null>>, monthLabels: [] as Array<{ weekIdx: number; label: string }> };
    }

    const firstWeekday = days[0].weekday; // 0=Mon .. 6=Sun
    const padded: Array<HeatmapDay | null> = [
      ...Array.from({ length: firstWeekday }, () => null),
      ...days,
    ];
    const gridWeeks: Array<Array<HeatmapDay | null>> = [];
    for (let i = 0; i < padded.length; i += 7) {
      const col = padded.slice(i, i + 7);
      while (col.length < 7) col.push(null);
      gridWeeks.push(col);
    }

    const months: Array<{ weekIdx: number; label: string }> = [];
    let lastMonth = "";
    gridWeeks.forEach((col, weekIdx) => {
      const firstReal = col.find((c): c is HeatmapDay => c !== null);
      if (!firstReal) return;
      const dt = new Date(`${firstReal.date}T00:00:00Z`);
      const mLabel = dt.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
      if (mLabel !== lastMonth) {
        if (months.length === 0 || weekIdx - months[months.length - 1].weekIdx >= 3) {
          months.push({ weekIdx, label: mLabel });
          lastMonth = mLabel;
        }
      }
    });

    return { weeks: gridWeeks, monthLabels: months };
  }, [days]);

  return (
    <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-white">365-Day Coding Activity Heatmap</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            <span className="tabular-nums font-medium text-slate-200">
              {summary.total_contributions.toLocaleString()}
            </span>{" "}
            weighted contributions logged across commits, pull requests, and flow blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-emerald-300">
            <Flame className="h-3.5 w-3.5" />
            <span className="tabular-nums font-semibold">{summary.current_streak}d</span>
            <span className="text-emerald-200/75">current streak</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-slate-300">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span className="tabular-nums font-semibold">{summary.longest_streak}d</span>
            <span className="text-slate-400">best streak</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span className="tabular-nums font-semibold">{summary.avg_daily_commits}</span>
            <span className="text-slate-400">commits / day</span>
          </div>
        </div>
      </div>

      {/* Scrollable Heatmap Container */}
      <div className="relative mt-5 overflow-x-auto pb-2">
        <div className="min-w-[740px]">
          {/* Month Headers */}
          <div className="mb-1.5 flex pl-9">
            <div className="relative h-4 flex-1">
              {monthLabels.map((m) => (
                <span
                  key={`${m.label}-${m.weekIdx}`}
                  className="absolute top-0 text-[11px] font-medium text-slate-400"
                  style={{ left: `${(m.weekIdx / Math.max(1, weeks.length)) * 100}%` }}
                >
                  {m.label}
                </span>
              ))}
            </div>
          </div>

          {/* Grid Body */}
          <div className="flex gap-2">
            {/* Weekday Axis */}
            <div className="grid w-7 shrink-0 grid-rows-7 gap-[3px] py-[1px]">
              {WEEKDAY_LABELS.map((label, idx) => (
                <div key={idx} className="flex h-[13px] items-center text-[10px] text-slate-500">
                  {label}
                </div>
              ))}
            </div>

            {/* Weeks Columns */}
            <div
              className="grid flex-1 gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
              onMouseLeave={() => setHovered(null)}
            >
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map((day, dIdx) => {
                    if (!day) {
                      return <div key={dIdx} className="h-[13px] w-full rounded-[3px] opacity-0" />;
                    }
                    const isSelected = hovered?.day.date === day.date;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHovered({ day, weekIdx: wIdx })}
                        onFocus={() => setHovered({ day, weekIdx: wIdx })}
                        aria-label={`${day.date}: ${day.commits} commits, ${day.prs} PRs, ${day.focus_hours}h focus`}
                        className={`h-[13px] w-full rounded-[3px] border transition-transform duration-100 ${
                          LEVEL_STYLES[day.level] ?? LEVEL_STYLES[0]
                        } ${isSelected ? "scale-125 ring-2 ring-white/70 z-10" : "hover:scale-110"}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Inspector Readout + Legend */}
      <div className="mt-3 flex flex-col gap-3 border-t border-slate-800/80 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-h-[24px] text-xs text-slate-300">
          {hovered ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-white">{hovered.day.date}</span>
              <span className="text-slate-600">•</span>
              <span className="tabular-nums text-emerald-300">{hovered.day.commits} commits</span>
              <span className="text-slate-600">•</span>
              <span className="tabular-nums text-cyan-300">{hovered.day.prs} PRs</span>
              <span className="text-slate-600">•</span>
              <span className="tabular-nums text-indigo-300">{hovered.day.focus_hours}h deep flow</span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-400">
                Top repo: <strong className="font-medium text-slate-200">{hovered.day.top_project}</strong>
              </span>
            </div>
          ) : (
            <span className="text-slate-400">
              Peak output recorded on <span className="font-mono text-slate-200">{summary.most_active_day}</span> — hover any cell to inspect daily details.
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className={`h-3 w-3 rounded-[3px] border ${LEVEL_STYLES[lvl]}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
