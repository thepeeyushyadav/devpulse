import { CheckCircle2, Clock, Eye, GitCommitHorizontal, GitPullRequest, Rocket, AlertTriangle } from "lucide-react";
import type { EventType, ProjectStatus } from "../types/api";

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; badgeClass: string; barColor: string }
> = {
  on_track: {
    label: "On Track",
    badgeClass: "border-emerald-500/30 bg-emerald-500/12 text-emerald-300",
    barColor: "bg-gradient-to-r from-indigo-500 to-emerald-400",
  },
  at_risk: {
    label: "At Risk",
    badgeClass: "border-amber-500/35 bg-amber-500/12 text-amber-300",
    barColor: "bg-gradient-to-r from-amber-500 to-rose-400",
  },
  completed: {
    label: "Shipped",
    badgeClass: "border-cyan-500/30 bg-cyan-500/12 text-cyan-300",
    barColor: "bg-gradient-to-r from-cyan-400 to-emerald-400",
  },
};

export const EVENT_TYPE_META: Record<
  EventType,
  { label: string; icon: typeof GitCommitHorizontal; badgeClass: string; iconColor: string }
> = {
  commit: {
    label: "Commit",
    icon: GitCommitHorizontal,
    badgeClass: "border-indigo-500/30 bg-indigo-500/15 text-indigo-300",
    iconColor: "text-indigo-400",
  },
  pr_merged: {
    label: "PR Merged",
    icon: GitPullRequest,
    badgeClass: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    iconColor: "text-emerald-400",
  },
  deploy: {
    label: "Deployment",
    icon: Rocket,
    badgeClass: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
    iconColor: "text-cyan-400",
  },
  review: {
    label: "Code Review",
    icon: Eye,
    badgeClass: "border-amber-500/30 bg-amber-500/15 text-amber-300",
    iconColor: "text-amber-400",
  },
  focus_session: {
    label: "Focus Block",
    icon: Clock,
    badgeClass: "border-purple-500/30 bg-purple-500/15 text-purple-300",
    iconColor: "text-purple-400",
  },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const meta = PROJECT_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
    >
      {status === "at_risk" ? (
        <AlertTriangle className="h-3 w-3" />
      ) : (
        <CheckCircle2 className="h-3 w-3" />
      )}
      {meta.label}
    </span>
  );
}
