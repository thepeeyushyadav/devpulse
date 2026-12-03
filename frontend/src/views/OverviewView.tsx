import { ArrowRight, GitBranch, ShieldCheck } from "lucide-react";
import type { ActivityEvent, DashboardOverviewResponse, ProjectItem, TimeRange } from "../types/api";
import { ActivityHeatmap } from "../components/ActivityHeatmap";
import { EVENT_TYPE_META, PROJECT_STATUS_META, ProjectStatusBadge } from "../components/ActivityBadges";
import { FocusDonutCard } from "../components/FocusDonutCard";
import { KpiCard } from "../components/KpiCard";
import { VelocityChart } from "../components/VelocityChart";

const RANGE_LABELS: Record<TimeRange, string> = {
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  "90d": "Last 90 Days",
  "1y": "Past 12 Months",
};

function ActivityRow({ event }: { event: ActivityEvent }) {
  const meta = EVENT_TYPE_META[event.type];
  const Icon = meta.icon;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-transparent px-3 py-2.5 transition hover:border-slate-800 hover:bg-slate-900/50">
      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.badgeClass}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium text-white">{event.title}</p>
          <span className="shrink-0 font-mono text-[11px] text-slate-500">{event.relative_time}</span>
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{event.description}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span
              className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
              style={{ backgroundColor: event.developer_accent }}
            >
              {event.developer_initials}
            </span>
            {event.developer_name}
          </span>
          <span className="text-slate-600">•</span>
          <span className="font-mono text-indigo-300">{event.project_name}</span>
        </div>
      </div>
    </div>
  );
}

export function OverviewView({
  data,
  onSelectProject,
  onNavigateTab,
}: {
  data: DashboardOverviewResponse;
  onSelectProject: (project: ProjectItem) => void;
  onNavigateTab: (tab: "overview" | "analytics" | "projects" | "activity") => void;
}) {
  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <section aria-label="Key developer productivity metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {data.kpis.map((metric, idx) => (
            <KpiCard key={metric.id} metric={metric} index={idx} />
          ))}
        </div>
      </section>

      {/* Velocity Chart + Focus Breakdown */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <VelocityChart data={data.velocity_series} rangeLabel={RANGE_LABELS[data.range]} />
        </div>
        <div className="xl:col-span-4">
          <FocusDonutCard focus={data.focus_summary} />
        </div>
      </section>

      {/* 365-day Coding Activity Heatmap */}
      <section>
        <ActivityHeatmap days={data.heatmap} summary={data.heatmap_summary} />
      </section>

      {/* Bottom Split: Active Projects + Live Activity Stream */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Projects Snapshot */}
        <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6 xl:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">Active Engineering Streams</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Click any repository to inspect milestones, contributors, or update sprint health.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("projects")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-400/40 hover:text-white"
            >
              All Projects
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.projects.slice(0, 4).map((proj) => {
              const statusMeta = PROJECT_STATUS_META[proj.status];
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onSelectProject(proj)}
                  className="rounded-xl border border-slate-800/90 bg-slate-900/45 p-4 text-left transition hover:border-indigo-400/35 hover:bg-slate-900/80"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-white">{proj.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                        <GitBranch className="h-3 w-3 text-indigo-400" />
                        {proj.branch}
                      </p>
                    </div>
                    <ProjectStatusBadge status={proj.status} />
                  </div>

                  <div className="mt-3.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-slate-400">{proj.sprint}</span>
                      <span className="font-mono font-semibold tabular-nums text-white">{proj.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${statusMeta.barColor}`}
                        style={{ width: `${proj.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1 text-emerald-300 tabular-nums">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {proj.ci_pass_rate}% CI
                    </span>
                    <span className="font-mono tabular-nums">{proj.open_prs} open PRs</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="panel-surface animate-fade-up rounded-2xl p-5 sm:p-6 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">Live Activity Feed</h2>
              <p className="mt-0.5 text-xs text-slate-400">Recent merges, reviews, and deep-flow sessions.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("activity")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-400/40 hover:text-white"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-1">
            {data.recent_activity.slice(0, 5).map((event) => (
              <ActivityRow key={event.id} event={event} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
