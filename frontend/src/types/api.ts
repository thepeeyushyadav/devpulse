export type TimeRange = "7d" | "30d" | "90d" | "1y";
export type ProjectStatus = "on_track" | "at_risk" | "completed";
export type EventType = "commit" | "pr_merged" | "deploy" | "review" | "focus_session";

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  uptime_seconds: number;
  timestamp: string;
  projects_count: number;
  events_count: number;
  developers_count: number;
}

export interface KpiMetric {
  id: string;
  label: string;
  value: number;
  formatted_value: string;
  unit: string;
  delta_percent: number;
  trend_direction: "up" | "down";
  positive_is_good: boolean;
  subtitle: string;
  sparkline: number[];
}

export interface VelocityPoint {
  date: string;
  label: string;
  commits: number;
  prs_merged: number;
  focus_hours: number;
  deployments: number;
  lines_changed: number;
}

export interface HeatmapDay {
  date: string;
  weekday: number;
  commits: number;
  prs: number;
  focus_hours: number;
  count: number;
  level: number;
  top_project: string;
}

export interface HeatmapSummary {
  total_contributions: number;
  current_streak: number;
  longest_streak: number;
  most_active_day: string;
  avg_daily_commits: number;
}

export interface FocusAllocation {
  category: string;
  hours: number;
  percentage: number;
  color: string;
}

export interface FocusSummary {
  total_hours: number;
  deep_work_hours: number;
  flow_efficiency: number;
  avg_session_minutes: number;
  allocations: FocusAllocation[];
}

export interface ProjectMilestone {
  id: string;
  title: string;
  due_date: string;
  completed: boolean;
  owner: string;
}

export interface ProjectContributorShare {
  developer_id: string;
  name: string;
  initials: string;
  accent: string;
  commits: number;
  percentage: number;
}

export interface ProjectItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  repository: string;
  branch: string;
  status: ProjectStatus;
  progress: number;
  velocity_score: number;
  sprint: string;
  due_date: string;
  tech_stack: string[];
  lead_developer: string;
  commits_count: number;
  open_prs: number;
  merged_prs: number;
  ci_pass_rate: number;
  test_coverage: number;
  last_deploy_at: string;
  weekly_sparkline: number[];
  milestones: ProjectMilestone[];
  contributors: ProjectContributorShare[];
}

export interface ActivityEvent {
  id: string;
  type: EventType;
  title: string;
  description: string;
  project_id: string;
  project_name: string;
  developer_id: string;
  developer_name: string;
  developer_initials: string;
  developer_accent: string;
  timestamp: string;
  relative_time: string;
  meta: Record<string, string>;
}

export interface DashboardOverviewResponse {
  range: TimeRange;
  project_id: string;
  generated_at: string;
  kpis: KpiMetric[];
  velocity_series: VelocityPoint[];
  heatmap: HeatmapDay[];
  heatmap_summary: HeatmapSummary;
  focus_summary: FocusSummary;
  projects: ProjectItem[];
  recent_activity: ActivityEvent[];
}

export interface LanguageStat {
  name: string;
  percentage: number;
  lines_of_code: number;
  commits: number;
  color: string;
}

export interface PrCycleStage {
  stage: string;
  avg_hours: number;
  target_hours: number;
  delta_percent: number;
  status: "optimal" | "watch" | "bottleneck";
}

export interface DoraMetric {
  id: string;
  label: string;
  value: string;
  tier: "Elite" | "High" | "Medium";
  benchmark: string;
  delta: string;
  positive: boolean;
}

export interface HourlyActivityCell {
  day_index: number;
  day_label: string;
  hour: number;
  intensity: number;
  commits: number;
  focus_minutes: number;
}

export interface WorkMixItem {
  week: string;
  features: number;
  fixes: number;
  refactors: number;
  tests: number;
}

export interface AnalyticsResponse {
  range: TimeRange;
  project_id: string;
  generated_at: string;
  pr_cycle_stages: PrCycleStage[];
  total_pr_cycle_hours: number;
  dora_metrics: DoraMetric[];
  languages: LanguageStat[];
  hourly_rhythm: HourlyActivityCell[];
  peak_window_label: string;
  work_mix: WorkMixItem[];
}

export interface ProjectsListResponse {
  total: number;
  counts_by_status: Record<string, number>;
  projects: ProjectItem[];
}

export interface ProjectUpdateRequest {
  status?: ProjectStatus;
  progress?: number;
  sprint?: string;
}

export interface DeveloperProfile {
  id: string;
  name: string;
  handle: string;
  role: string;
  initials: string;
  accent: string;
  status: string;
  streak_days: number;
  commits: number;
  prs_merged: number;
  reviews_given: number;
  focus_hours: number;
  velocity_score: number;
  top_language: string;
}

export interface ActivityFeedResponse {
  total: number;
  developers: DeveloperProfile[];
  events: ActivityEvent[];
}

export interface LogSessionRequest {
  project_id: string;
  developer_id: string;
  event_type: EventType;
  title: string;
  description?: string;
  commits: number;
  focus_minutes: number;
}

export interface LogSessionResponse {
  event: ActivityEvent;
  project: ProjectItem;
  developer: DeveloperProfile;
}
