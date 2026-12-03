import { useMemo, useState } from "react";
import { ArrowUpDown, FolderGit2, GitBranch, GitCommitHorizontal, GitPullRequest, Search, ShieldCheck } from "lucide-react";
import type { ProjectItem, ProjectsListResponse, ProjectStatus } from "../types/api";
import { PROJECT_STATUS_META, ProjectStatusBadge } from "../components/ActivityBadges";

type SortKey = "velocity" | "progress" | "commits";

export function ProjectsView({
  data,
  onSelectProject,
}: {
  data: ProjectsListResponse;
  onSelectProject: (project: ProjectItem) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("velocity");

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data.projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return `${p.name} ${p.description} ${p.lead_developer} ${p.tech_stack.join(" ")} ${p.repository}`
        .toLowerCase()
        .includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortKey === "progress") return b.progress - a.progress;
      if (sortKey === "commits") return b.commits_count - a.commits_count;
      return b.velocity_score - a.velocity_score;
    });
  }, [data.projects, statusFilter, searchQuery, sortKey]);

  const statusTabs: Array<{ key: "all" | ProjectStatus; label: string }> = [
    { key: "all", label: "All Repositories" },
    { key: "on_track", label: "On Track" },
    { key: "at_risk", label: "At Risk" },
    { key: "completed", label: "Shipped" },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="panel-surface flex flex-col gap-4 rounded-2xl p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {statusTabs.map((tab) => {
            const active = statusFilter === tab.key;
            const count = data.counts_by_status[tab.key] ?? 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                    : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {tab.label}
                <span className="rounded-md bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search repositories, stacks..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none sm:w-56"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-300">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              aria-label="Sort projects"
              className="bg-transparent text-xs text-slate-200 focus:outline-none"
            >
              <option value="velocity" className="bg-slate-900">Sort: Velocity Score</option>
              <option value="progress" className="bg-slate-900">Sort: Completion %</option>
              <option value="commits" className="bg-slate-900">Sort: Commits</option>
            </select>
          </div>
        </div>
      </div>

      {/* Project Grid */}
      {filteredProjects.length === 0 ? (
        <div className="panel-surface rounded-2xl p-10 text-center">
          <FolderGit2 className="mx-auto h-10 w-10 text-slate-500" />
          <h3 className="mt-3 text-base font-semibold text-white">No matching projects found</h3>
          <p className="mt-1 text-sm text-slate-400">Try clearing the status filter or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project, idx) => {
            const statusMeta = PROJECT_STATUS_META[project.status];
            const spark = project.weekly_sparkline;
            const maxS = Math.max(...spark, 1);
            const completedMilestones = project.milestones.filter((m) => m.completed).length;

            return (
              <div
                key={project.id}
                onClick={() => onSelectProject(project)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectProject(project);
                  }
                }}
                role="button"
                tabIndex={0}
                className="panel-surface panel-surface-hover animate-fade-up flex cursor-pointer flex-col justify-between rounded-2xl p-5 text-left"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-white">{project.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                        <GitBranch className="h-3 w-3 text-indigo-400" />
                        {project.repository}
                      </p>
                    </div>
                    <ProjectStatusBadge status={project.status} />
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {project.description}
                  </p>

                  {/* Tech Stack Pills */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {project.tech_stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  {/* Weekly Mini Bar Sparkline */}
                  <div className="flex items-end justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 px-3 py-2.5">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">Velocity Score</div>
                      <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                        {project.velocity_score}
                        <span className="text-xs font-normal text-slate-500">/100</span>
                      </div>
                    </div>
                    <div className="flex h-8 items-end gap-1" aria-hidden="true">
                      {spark.map((val, i) => (
                        <span
                          key={i}
                          className="w-2 rounded-t-sm bg-indigo-400/75"
                          style={{ height: `${Math.max(20, (val / maxS) * 100)}%` }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-slate-400">
                        Milestones ({completedMilestones}/{project.milestones.length})
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-white">{project.progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${statusMeta.barColor}`}
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Footer Meta */}
                  <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                    <div className="flex -space-x-1.5">
                      {project.contributors.slice(0, 4).map((c) => (
                        <span
                          key={c.developer_id}
                          title={`${c.name} (${c.commits} commits)`}
                          className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0F1420] text-[9px] font-bold text-white"
                          style={{ backgroundColor: c.accent }}
                        >
                          {c.initials}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <GitCommitHorizontal className="h-3.5 w-3.5 text-indigo-400" />
                        {project.commits_count}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <GitPullRequest className="h-3.5 w-3.5 text-cyan-400" />
                        {project.open_prs}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {project.ci_pass_rate}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
