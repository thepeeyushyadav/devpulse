import { useMemo, useState } from "react";
import { Flame, PlusCircle, Users } from "lucide-react";
import type { ActivityFeedResponse, EventType } from "../types/api";
import { EVENT_TYPE_META } from "../components/ActivityBadges";

export function ActivityView({
  data,
  onOpenLogModal,
}: {
  data: ActivityFeedResponse;
  onOpenLogModal: () => void;
}) {
  const [selectedDev, setSelectedDev] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<"all" | EventType>("all");

  const filteredEvents = useMemo(() => {
    return data.events.filter((e) => {
      if (selectedDev !== "all" && e.developer_id !== selectedDev) return false;
      if (selectedType !== "all" && e.type !== selectedType) return false;
      return true;
    });
  }, [data.events, selectedDev, selectedType]);

  const typeTabs: Array<{ key: "all" | EventType; label: string }> = [
    { key: "all", label: "All Events" },
    { key: "commit", label: "Commits" },
    { key: "pr_merged", label: "PRs Merged" },
    { key: "deploy", label: "Deployments" },
    { key: "review", label: "Code Reviews" },
    { key: "focus_session", label: "Focus Blocks" },
  ];

  return (
    <div className="space-y-6">
      {/* Developer Productivity Leaderboard */}
      <section className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-400" />
              <h2 className="text-base font-semibold text-white">Engineering Team Velocity</h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Click any contributor card to filter the engineering timeline below.
            </p>
          </div>
          {selectedDev !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedDev("all")}
              className="self-start rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              Show All Engineers
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {data.developers.map((dev) => {
            const isSelected = selectedDev === dev.id;
            return (
              <button
                key={dev.id}
                type="button"
                onClick={() => setSelectedDev(isSelected ? "all" : dev.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  isSelected
                    ? "border-indigo-400/50 bg-indigo-500/12 shadow-glow"
                    : "border-slate-800/90 bg-slate-900/45 hover:border-slate-700 hover:bg-slate-900/80"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: dev.accent }}
                    >
                      {dev.initials}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">{dev.name}</div>
                      <div className="text-xs text-slate-400">{dev.role}</div>
                    </div>
                  </div>
                  <span className="rounded-lg border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-indigo-300">
                    {dev.velocity_score} pts
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-lg bg-slate-950/55 px-3 py-2 text-center">
                  <div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-white">{dev.commits}</div>
                    <div className="text-[10px] text-slate-500">Commits</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-white">{dev.prs_merged}</div>
                    <div className="text-[10px] text-slate-500">PRs</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-white">{dev.focus_hours}h</div>
                    <div className="text-[10px] text-slate-500">Focus</div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-soft" />
                    {dev.status}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-amber-300 tabular-nums">
                    <Flame className="h-3 w-3" />
                    {dev.streak_days}d streak · {dev.top_language}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filterable Timeline */}
      <section className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {typeTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedType(tab.key)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  selectedType === tab.key
                    ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                    : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenLogModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Log Session
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {filteredEvents.length === 0 ? (
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-8 text-center text-sm text-slate-400">
              No activity events match the selected contributor and event filters.
            </div>
          ) : (
            filteredEvents.map((event) => {
              const meta = EVENT_TYPE_META[event.type];
              const Icon = meta.icon;
              return (
                <div
                  key={event.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-800/80 bg-slate-900/45 p-4 transition hover:border-slate-700 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${meta.badgeClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="font-mono text-xs text-indigo-300">{event.project_name}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-white">{event.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{event.description}</p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                          <span
                            className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                            style={{ backgroundColor: event.developer_accent }}
                          >
                            {event.developer_initials}
                          </span>
                          {event.developer_name}
                        </span>
                        {Object.entries(event.meta).map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-400"
                          >
                            {k}: <strong className="text-slate-200">{v}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-slate-500">{event.relative_time}</span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
