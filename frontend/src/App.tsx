import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  FolderGit2,
  LayoutDashboard,
  Menu,
  PlusCircle,
  RefreshCw,
  Terminal,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { ApiError, devpulseApi } from "./lib/api";
import type {
  ActivityFeedResponse,
  AnalyticsResponse,
  DashboardOverviewResponse,
  LogSessionRequest,
  ProjectItem,
  ProjectsListResponse,
  ProjectStatus,
  TimeRange,
} from "./types/api";
import { LogSessionModal } from "./components/LogSessionModal";
import { ProjectDetailModal } from "./components/ProjectDetailModal";
import { ErrorStateCard, OverviewSkeleton, PanelGridSkeleton } from "./components/Skeletons";
import { ActivityView } from "./views/ActivityView";
import { AnalyticsView } from "./views/AnalyticsView";
import { OverviewView } from "./views/OverviewView";
import { ProjectsView } from "./views/ProjectsView";

type TabId = "overview" | "analytics" | "projects" | "activity";

const VALID_TABS: TabId[] = ["overview", "analytics", "projects", "activity"];

const NAV_ITEMS: Array<{ id: TabId; label: string; subtitle: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", subtitle: "KPIs & activity heatmap", icon: LayoutDashboard },
  { id: "analytics", label: "Analytics", subtitle: "DORA, PR cycle & rhythm", icon: BarChart3 },
  { id: "projects", label: "Projects", subtitle: "Repos & milestones", icon: FolderGit2 },
  { id: "activity", label: "Team & Feed", subtitle: "Engineers & live stream", icon: Activity },
];

const TIME_RANGES: Array<{ value: TimeRange; label: string }> = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "1y", label: "1Y" },
];

function readTabFromHash(): TabId {
  const hash = window.location.hash.replace("#", "").toLowerCase();
  return VALID_TABS.includes(hash as TabId) ? (hash as TabId) : "overview";
}

interface ToastState {
  id: number;
  kind: "success" | "error";
  message: string;
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>(readTabFromHash);
  const [timeRange, setTimeRange] = useState<TimeRange>("30d");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [dashboardData, setDashboardData] = useState<DashboardOverviewResponse | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsResponse | null>(null);
  const [projectsData, setProjectsData] = useState<ProjectsListResponse | null>(null);
  const [activityData, setActivityData] = useState<ActivityFeedResponse | null>(null);

  const [initialLoading, setInitialLoading] = useState(true);
  const [slowColdStart, setSlowColdStart] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; endpoint?: string; status?: number } | null>(null);

  const [healthInfo, setHealthInfo] = useState<{ online: boolean; latencyMs?: number; version?: string }>({
    online: true,
  });

  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const requestCounter = useRef(0);

  const showToast = useCallback((kind: "success" | "error", message: string) => {
    const id = Date.now();
    setToast({ id, kind, message });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3800);
  }, []);

  const navigateTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    if (window.location.hash !== `#${tab}`) {
      window.history.replaceState(null, "", `#${tab}`);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => setActiveTab(readTabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const fetchAllTelemetry = useCallback(
    async (opts?: { silent?: boolean }) => {
      const reqId = ++requestCounter.current;
      if (opts?.silent) {
        setRefreshing(true);
      } else {
        setInitialLoading(true);
      }
      setErrorState(null);

      try {
        const [healthRes, dashRes, analyticsRes, projRes, actRes] = await Promise.all([
          devpulseApi.getHealth(),
          devpulseApi.getDashboard(timeRange, selectedProjectId),
          devpulseApi.getAnalytics(timeRange, selectedProjectId),
          devpulseApi.listProjects("all", ""),
          devpulseApi.listActivity(selectedProjectId, "all", "all"),
        ]);

        if (reqId !== requestCounter.current) return;

        setHealthInfo({
          online: healthRes.data.status === "healthy",
          latencyMs: healthRes.latencyMs,
          version: healthRes.data.version,
        });
        setDashboardData(dashRes);
        setAnalyticsData(analyticsRes);
        setProjectsData(projRes);
        setActivityData(actRes);

        setInspectedProject((prev) =>
          prev ? projRes.projects.find((p) => p.id === prev.id) ?? prev : null,
        );
      } catch (err) {
        if (reqId !== requestCounter.current) return;
        const apiErr = err instanceof ApiError ? err : null;
        setHealthInfo({ online: false });
        setErrorState({
          message:
            err instanceof Error
              ? err.message
              : "Failed to communicate with the DevPulse backend.",
          endpoint: apiErr?.endpoint,
          status: apiErr?.status,
        });
      } finally {
        if (reqId === requestCounter.current) {
          setInitialLoading(false);
          setRefreshing(false);
        }
      }
    },
    [timeRange, selectedProjectId],
  );

  useEffect(() => {
    if (!initialLoading) {
      setSlowColdStart(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowColdStart(true), 3500);
    return () => window.clearTimeout(timer);
  }, [initialLoading]);

  useEffect(() => {
    void fetchAllTelemetry({ silent: Boolean(dashboardData) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange, selectedProjectId]);

  const handleUpdateProjectStatus = async (projectId: string, status: ProjectStatus) => {
    try {
      const updated = await devpulseApi.updateProject(projectId, { status });
      setInspectedProject(updated);
      await fetchAllTelemetry({ silent: true });
      showToast("success", `Updated ${updated.name} status.`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to update project status.");
    }
  };

  const handleToggleMilestone = async (projectId: string, milestoneId: string) => {
    try {
      const updated = await devpulseApi.toggleMilestone(projectId, milestoneId);
      setInspectedProject(updated);
      await fetchAllTelemetry({ silent: true });
      showToast("success", `Updated milestone progress (${updated.progress}%).`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to toggle milestone.");
    }
  };

  const handleLogSession = async (payload: LogSessionRequest) => {
    const res = await devpulseApi.logSession(payload);
    await fetchAllTelemetry({ silent: true });
    showToast("success", `Logged "${res.event.title}" to ${res.project.name}.`);
  };

  const allProjects = projectsData?.projects ?? dashboardData?.projects ?? [];
  const allDevelopers = activityData?.developers ?? [];
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="relative min-h-screen bg-canvas text-slate-100">
      {/* Subtle Ambient SaaS Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-48 left-1/4 h-[460px] w-[560px] rounded-full bg-indigo-600/10 blur-[130px]" />
        <div className="absolute top-1/3 -right-32 h-[380px] w-[420px] rounded-full bg-cyan-500/8 blur-[120px]" />
      </div>

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#090D16]/90 px-4 py-5 lg:flex">
          <div>
            {/* Brand */}
            <div className="flex items-center gap-3 px-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500/25 to-cyan-500/15 shadow-glow">
                <Terminal className="h-5 w-5 text-indigo-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-white">DevPulse</span>
                  <span className="rounded-md border border-indigo-500/30 bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-indigo-300">
                    v1.0
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Engineering Telemetry</p>
              </div>
            </div>

            {/* Navigation Links */}
            <nav className="mt-7 space-y-1.5" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTab(item.id)}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active
                        ? "border border-indigo-400/30 bg-indigo-500/15 text-white shadow-[0_8px_24px_-16px_rgba(99,102,241,0.8)]"
                        : "border border-transparent text-slate-400 hover:bg-slate-800/45 hover:text-slate-200"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{item.label}</div>
                      <div className="truncate text-[11px] text-slate-500">{item.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Workspace Status Footer */}
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/55 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">API Telemetry</span>
                {healthInfo.online ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-soft" />
                    {healthInfo.latencyMs ? `${healthInfo.latencyMs}ms` : "Live"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-rose-300">
                    <WifiOff className="h-3 w-3" />
                    Offline
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                Core Platform · {allProjects.length || 6} active repos · {allDevelopers.length || 6} engineers
              </p>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} />
            <aside className="relative z-10 flex w-72 flex-col justify-between border-r border-slate-800 bg-[#090D16] p-5">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/20">
                      <Terminal className="h-4 w-4 text-indigo-300" />
                    </div>
                    <span className="text-base font-bold text-white">DevPulse</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="mt-6 space-y-1.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTab(item.id)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                          active
                            ? "border border-indigo-400/30 bg-indigo-500/15 text-white"
                            : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Command Bar */}
          <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#07090F]/85 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open navigation menu"
                  className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                      {currentNav.label}
                    </h1>
                    {refreshing && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] text-indigo-300">
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        Syncing
                      </span>
                    )}
                  </div>
                  <p className="hidden text-xs text-slate-400 sm:block">{currentNav.subtitle}</p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Project Filter */}
                {activeTab !== "projects" && (
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    aria-label="Filter telemetry by project"
                    className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="all">All Projects</option>
                    {allProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}

                {/* Time Range Switcher */}
                {(activeTab === "overview" || activeTab === "analytics") && (
                  <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900/80 p-0.5">
                    {TIME_RANGES.map((tr) => (
                      <button
                        key={tr.value}
                        type="button"
                        onClick={() => setTimeRange(tr.value)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          timeRange === tr.value
                            ? "bg-indigo-500 text-white shadow-sm"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {tr.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Live Health Pill */}
                <div
                  className={`hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] sm:inline-flex ${
                    healthInfo.online
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                      : "border-rose-500/25 bg-rose-500/10 text-rose-300"
                  }`}
                  title="Backend REST API status"
                >
                  {healthInfo.online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                  {healthInfo.online ? `${healthInfo.latencyMs ?? 1}ms` : "Disconnected"}
                </div>

                {/* Refresh Button */}
                <button
                  type="button"
                  onClick={() => void fetchAllTelemetry({ silent: Boolean(dashboardData) })}
                  aria-label="Refresh telemetry"
                  title="Refresh from API"
                  className="rounded-xl border border-slate-700/80 bg-slate-900/90 p-2 text-slate-300 transition hover:border-slate-600 hover:text-white"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                </button>

                {/* Log Session CTA */}
                <button
                  type="button"
                  onClick={() => setLogModalOpen(true)}
                  disabled={allProjects.length === 0 || allDevelopers.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white shadow-glow transition hover:bg-indigo-400 disabled:opacity-50"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Log Session</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {errorState && !dashboardData ? (
              <ErrorStateCard
                message={errorState.message}
                endpoint={errorState.endpoint}
                statusCode={errorState.status}
                onRetry={() => void fetchAllTelemetry()}
              />
            ) : (
              <>
                {errorState && dashboardData && (
                  <div className="mb-6">
                    <ErrorStateCard
                      title="Background sync warning"
                      message={errorState.message}
                      endpoint={errorState.endpoint}
                      statusCode={errorState.status}
                      onRetry={() => void fetchAllTelemetry({ silent: true })}
                    />
                  </div>
                )}

                {initialLoading ? (
                  <div className="space-y-4">
                    {slowColdStart && (
                      <div className="panel-surface flex items-center gap-3 rounded-xl border-indigo-400/25 px-4 py-3 text-xs text-slate-300 animate-fade-up">
                        <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-indigo-400" />
                        <span>
                          Waking up backend telemetry service — free-tier cloud containers can take 20–45 seconds on cold start.
                        </span>
                      </div>
                    )}
                    {activeTab === "projects" ? (
                      <PanelGridSkeleton cards={6} />
                    ) : (
                      <OverviewSkeleton />
                    )}
                  </div>
                ) : (
                  <>
                    {activeTab === "overview" && dashboardData && (
                      <OverviewView
                        data={dashboardData}
                        onSelectProject={setInspectedProject}
                        onNavigateTab={navigateTab}
                      />
                    )}
                    {activeTab === "analytics" && analyticsData && <AnalyticsView data={analyticsData} />}
                    {activeTab === "projects" && projectsData && (
                      <ProjectsView data={projectsData} onSelectProject={setInspectedProject} />
                    )}
                    {activeTab === "activity" && activityData && (
                      <ActivityView data={activityData} onOpenLogModal={() => setLogModalOpen(true)} />
                    )}
                  </>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Slide-over Project Drawer */}
      <ProjectDetailModal
        project={inspectedProject}
        onClose={() => setInspectedProject(null)}
        onUpdateStatus={handleUpdateProjectStatus}
        onToggleMilestone={handleToggleMilestone}
      />

      {/* Log Session Modal */}
      <LogSessionModal
        open={logModalOpen}
        projects={allProjects}
        developers={allDevelopers}
        defaultProjectId={selectedProjectId}
        onClose={() => setLogModalOpen(false)}
        onSubmit={handleLogSession}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md animate-fade-up ${
            toast.kind === "success"
              ? "border-emerald-500/35 bg-slate-950/95 text-emerald-200"
              : "border-rose-500/35 bg-slate-950/95 text-rose-200"
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 ${toast.kind === "success" ? "text-emerald-400" : "text-rose-400"}`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
export default App;
