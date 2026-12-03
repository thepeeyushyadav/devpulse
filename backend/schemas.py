from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

TimeRange = Literal["7d", "30d", "90d", "1y"]
ProjectStatus = Literal["on_track", "at_risk", "completed"]
EventType = Literal["commit", "pr_merged", "deploy", "review", "focus_session"]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    uptime_seconds: float
    timestamp: str
    projects_count: int
    events_count: int
    developers_count: int


class KpiMetric(BaseModel):
    id: str
    label: str
    value: float
    formatted_value: str
    unit: str
    delta_percent: float
    trend_direction: Literal["up", "down"]
    positive_is_good: bool = True
    subtitle: str
    sparkline: List[float]


class VelocityPoint(BaseModel):
    date: str
    label: str
    commits: int
    prs_merged: int
    focus_hours: float
    deployments: int
    lines_changed: int


class HeatmapDay(BaseModel):
    date: str
    weekday: int
    commits: int
    prs: int
    focus_hours: float
    count: int
    level: int
    top_project: str


class HeatmapSummary(BaseModel):
    total_contributions: int
    current_streak: int
    longest_streak: int
    most_active_day: str
    avg_daily_commits: float


class FocusAllocation(BaseModel):
    category: str
    hours: float
    percentage: float
    color: str


class FocusSummary(BaseModel):
    total_hours: float
    deep_work_hours: float
    flow_efficiency: float
    avg_session_minutes: int
    allocations: List[FocusAllocation]


class ProjectMilestone(BaseModel):
    id: str
    title: str
    due_date: str
    completed: bool
    owner: str


class ProjectContributorShare(BaseModel):
    developer_id: str
    name: str
    initials: str
    accent: str
    commits: int
    percentage: float


class ProjectItem(BaseModel):
    id: str
    name: str
    slug: str
    description: str
    repository: str
    branch: str
    status: ProjectStatus
    progress: int
    velocity_score: int
    sprint: str
    due_date: str
    tech_stack: List[str]
    lead_developer: str
    commits_count: int
    open_prs: int
    merged_prs: int
    ci_pass_rate: float
    test_coverage: float
    last_deploy_at: str
    weekly_sparkline: List[int]
    milestones: List[ProjectMilestone]
    contributors: List[ProjectContributorShare]


class ActivityEvent(BaseModel):
    id: str
    type: EventType
    title: str
    description: str
    project_id: str
    project_name: str
    developer_id: str
    developer_name: str
    developer_initials: str
    developer_accent: str
    timestamp: str
    relative_time: str
    meta: Dict[str, str] = Field(default_factory=dict)


class DashboardOverviewResponse(BaseModel):
    range: TimeRange
    project_id: str
    generated_at: str
    kpis: List[KpiMetric]
    velocity_series: List[VelocityPoint]
    heatmap: List[HeatmapDay]
    heatmap_summary: HeatmapSummary
    focus_summary: FocusSummary
    projects: List[ProjectItem]
    recent_activity: List[ActivityEvent]


class LanguageStat(BaseModel):
    name: str
    percentage: float
    lines_of_code: int
    commits: int
    color: str


class PrCycleStage(BaseModel):
    stage: str
    avg_hours: float
    target_hours: float
    delta_percent: float
    status: Literal["optimal", "watch", "bottleneck"]


class DoraMetric(BaseModel):
    id: str
    label: str
    value: str
    tier: Literal["Elite", "High", "Medium"]
    benchmark: str
    delta: str
    positive: bool


class HourlyActivityCell(BaseModel):
    day_index: int
    day_label: str
    hour: int
    intensity: int
    commits: int
    focus_minutes: int


class WorkMixItem(BaseModel):
    week: str
    features: int
    fixes: int
    refactors: int
    tests: int


class AnalyticsResponse(BaseModel):
    range: TimeRange
    project_id: str
    generated_at: str
    pr_cycle_stages: List[PrCycleStage]
    total_pr_cycle_hours: float
    dora_metrics: List[DoraMetric]
    languages: List[LanguageStat]
    hourly_rhythm: List[HourlyActivityCell]
    peak_window_label: str
    work_mix: List[WorkMixItem]


class ProjectsListResponse(BaseModel):
    total: int
    counts_by_status: Dict[str, int]
    projects: List[ProjectItem]


class ProjectUpdateRequest(BaseModel):
    status: Optional[ProjectStatus] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    sprint: Optional[str] = Field(default=None, min_length=1, max_length=40)


class DeveloperProfile(BaseModel):
    id: str
    name: str
    handle: str
    role: str
    initials: str
    accent: str
    status: str
    streak_days: int
    commits: int
    prs_merged: int
    reviews_given: int
    focus_hours: float
    velocity_score: int
    top_language: str


class ActivityFeedResponse(BaseModel):
    total: int
    developers: List[DeveloperProfile]
    events: List[ActivityEvent]


class LogSessionRequest(BaseModel):
    project_id: str = Field(min_length=1)
    developer_id: str = Field(min_length=1)
    event_type: EventType = "focus_session"
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=320)
    commits: int = Field(default=2, ge=0, le=50)
    focus_minutes: int = Field(default=60, ge=5, le=480)


class LogSessionResponse(BaseModel):
    event: ActivityEvent
    project: ProjectItem
    developer: DeveloperProfile
