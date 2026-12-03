import { useState } from "react";
import {
  CheckSquare,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  Loader2,
  ShieldCheck,
  Square,
  X,
} from "lucide-react";
import type { ProjectItem, ProjectStatus } from "../types/api";
import { PROJECT_STATUS_META, ProjectStatusBadge } from "./ActivityBadges";

export function ProjectDetailModal({
  project,
  onClose,
  onUpdateStatus,
  onToggleMilestone,
}: {
  project: ProjectItem | null;
  onClose: () => void;
  onUpdateStatus: (projectId: string, status: ProjectStatus) => Promise<void>;
  onToggleMilestone: (projectId: string, milestoneId: string) => Promise<void>;
}) {
  const [updatingStatus, setUpdatingStatus] = useState<ProjectStatus | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  if (!project) return null;

  const statusMeta = PROJECT_STATUS_META[project.status];

  const handleStatusChange = async (next: ProjectStatus) => {
    if (next === project.status || updatingStatus) return;
    setUpdatingStatus(next);
    try {
      await onUpdateStatus(project.id, next);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleToggle = async (milestoneId: string) => {
    if (togglingId) return;
    setTogglingId(milestoneId);
    try {
      await onToggleMilestone(project.id, milestoneId);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-fade-up"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.name} details`}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-[#0B101C] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ProjectStatusBadge status={project.status} />
              <span className="font-mono text-xs text-slate-400">{project.sprint}</span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">{project.name}</h2>
            <p className="mt-1 font-mono text-xs text-slate-400 flex items-center gap-2">
              <span>{project.repository}</span>
              <span className="text-slate-600">•</span>
              <span className="inline-flex items-center gap-1 text-indigo-300">
                <GitBranch className="h-3 w-3" />
                {project.branch}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project drawer"
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 transition hover:border-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <p className="text-sm leading-relaxed text-slate-300">{project.description}</p>

          {/* Status Mutator */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Update Delivery Health</span>
              <span className="tabular-nums text-slate-300">Due {project.due_date}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(["on_track", "at_risk", "completed"] as ProjectStatus[]).map((st) => {
                const active = project.status === st;
                const busy = updatingStatus === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={Boolean(updatingStatus)}
                    onClick={() => void handleStatusChange(st)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      active
                        ? PROJECT_STATUS_META[st].badgeClass
                        : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {busy && <Loader2 className="h-3 w-3 animate-spin" />}
                    {PROJECT_STATUS_META[st].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Key Project Telemetry */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="text-[11px] text-slate-400">Progress</div>
              <div className="mt-1 tabular-nums text-lg font-bold text-white">{project.progress}%</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="text-[11px] text-slate-400">CI Pass Rate</div>
              <div className="mt-1 flex items-center gap-1 tabular-nums text-lg font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                {project.ci_pass_rate}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="text-[11px] text-slate-400">Commits</div>
              <div className="mt-1 flex items-center gap-1 tabular-nums text-lg font-bold text-indigo-300">
                <GitCommitHorizontal className="h-4 w-4" />
                {project.commits_count}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="text-[11px] text-slate-400">Open / Merged</div>
              <div className="mt-1 flex items-center gap-1 tabular-nums text-lg font-bold text-cyan-300">
                <GitPullRequest className="h-4 w-4" />
                {project.open_prs}/{project.merged_prs}
              </div>
            </div>
          </div>

          {/* Progress Bar + Tech Stack */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-slate-400">Sprint Completion</span>
              <span className="font-mono tabular-nums text-white">{project.progress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${statusMeta.barColor}`}
                style={{ width: `${project.progress}%` }}
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {project.tech_stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-slate-700/80 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* Interactive Milestones */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Sprint Milestones</h3>
              <span className="text-xs text-slate-400">Click to toggle completion</span>
            </div>
            <div className="space-y-2">
              {project.milestones.map((m) => {
                const isBusy = togglingId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={Boolean(togglingId)}
                    onClick={() => void handleToggle(m.id)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                      m.completed
                        ? "border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/35"
                        : "border-slate-800 bg-slate-900/50 hover:border-indigo-400/35"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {isBusy ? (
                        <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-indigo-400" />
                      ) : m.completed ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            m.completed ? "text-slate-300 line-through decoration-slate-500" : "text-white"
                          }`}
                        >
                          {m.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">Owner: {m.owner}</p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">{m.due_date}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contributor Breakdown */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-white">Contributor Breakdown</h3>
            <div className="space-y-3">
              {project.contributors.map((c) => (
                <div key={c.developer_id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                        style={{ backgroundColor: c.accent }}
                      >
                        {c.initials}
                      </span>
                      <span className="font-medium text-slate-200">{c.name}</span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-400">
                      {c.commits} commits ({c.percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/80">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${c.percentage}%`, backgroundColor: c.accent }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
