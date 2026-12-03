import { useEffect, useState, type FormEvent } from "react";
import { Loader2, PlusCircle, X } from "lucide-react";
import type { DeveloperProfile, EventType, LogSessionRequest, ProjectItem } from "../types/api";

export function LogSessionModal({
  open,
  projects,
  developers,
  defaultProjectId,
  onClose,
  onSubmit,
}: {
  open: boolean;
  projects: ProjectItem[];
  developers: DeveloperProfile[];
  defaultProjectId: string;
  onClose: () => void;
  onSubmit: (payload: LogSessionRequest) => Promise<void>;
}) {
  const initialProject =
    defaultProjectId !== "all" && projects.some((p) => p.id === defaultProjectId)
      ? defaultProjectId
      : projects[0]?.id ?? "nexus-engine";
  const initialDev = developers[0]?.id ?? "dev-arjun";

  const [projectId, setProjectId] = useState(initialProject);
  const [developerId, setDeveloperId] = useState(initialDev);
  const [eventType, setEventType] = useState<EventType>("focus_session");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [commits, setCommits] = useState(3);
  const [focusMinutes, setFocusMinutes] = useState(75);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setProjectId(initialProject);
      setDeveloperId(initialDev);
      setErrorMsg(null);
    }
  }, [open, initialProject, initialDev]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setErrorMsg("Please enter a concise summary of at least 3 characters.");
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onSubmit({
        project_id: projectId,
        developer_id: developerId,
        event_type: eventType,
        title: title.trim(),
        description: description.trim(),
        commits,
        focus_minutes: focusMinutes,
      });
      setTitle("");
      setDescription("");
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to log coding session.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-up"
      role="dialog"
      aria-modal="true"
      aria-label="Log developer activity session"
    >
      <div className="panel-surface relative w-full max-w-lg rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Log Engineering Session</h2>
            <p className="mt-1 text-xs text-slate-400">
              Record a live focus block, commit burst, PR merge, or deployment to update DevPulse telemetry.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Developer</label>
              <select
                value={developerId}
                onChange={(e) => setDeveloperId(e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
              >
                {developers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Activity Type</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
              >
                <option value="focus_session">Focus Block</option>
                <option value="commit">Commit Push</option>
                <option value="pr_merged">PR Merged</option>
                <option value="review">Code Review</option>
                <option value="deploy">Deployment</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Commits</label>
              <input
                type="number"
                min={0}
                max={50}
                value={commits}
                onChange={(e) => setCommits(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 font-mono text-sm text-white focus:border-indigo-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Focus (min)</label>
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                value={focusMinutes}
                onChange={(e) => setFocusMinutes(Math.max(5, Math.min(480, Number(e.target.value) || 15)))}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 font-mono text-sm text-white focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Session Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Optimized query planner cache eviction path"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Notes <span className="text-slate-500">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key benchmarks, PR link, or architectural outcome..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700/80 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:bg-indigo-400 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
              Publish to Telemetry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
