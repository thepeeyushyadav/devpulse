from __future__ import annotations

import math
import threading
import time
from datetime import date, datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

try:
    from .schemas import (
        ActivityEvent,
        ActivityFeedResponse,
        AnalyticsResponse,
        DashboardOverviewResponse,
        DeveloperProfile,
        DoraMetric,
        EventType,
        FocusAllocation,
        FocusSummary,
        HeatmapDay,
        HeatmapSummary,
        HourlyActivityCell,
        KpiMetric,
        LanguageStat,
        LogSessionRequest,
        LogSessionResponse,
        PrCycleStage,
        ProjectContributorShare,
        ProjectItem,
        ProjectMilestone,
        ProjectsListResponse,
        ProjectUpdateRequest,
        TimeRange,
        VelocityPoint,
        WorkMixItem,
    )
except ImportError:
    from schemas import (
        ActivityEvent,
        ActivityFeedResponse,
        AnalyticsResponse,
        DashboardOverviewResponse,
        DeveloperProfile,
        DoraMetric,
        EventType,
        FocusAllocation,
        FocusSummary,
        HeatmapDay,
        HeatmapSummary,
        HourlyActivityCell,
        KpiMetric,
        LanguageStat,
        LogSessionRequest,
        LogSessionResponse,
        PrCycleStage,
        ProjectContributorShare,
        ProjectItem,
        ProjectMilestone,
        ProjectsListResponse,
        ProjectUpdateRequest,
        TimeRange,
        VelocityPoint,
        WorkMixItem,
    )


def _format_relative_time(iso_ts: str, now: datetime) -> str:
    try:
        dt = datetime.fromisoformat(iso_ts.replace("Z", "+00:00"))
    except ValueError:
        return "recently"
    diff_sec = max(0, int((now - dt).total_seconds()))
    if diff_sec < 60:
        return "just now"
    minutes = diff_sec // 60
    if minutes < 60:
        return f"{minutes}m ago"
    hours = minutes // 60
    if hours < 24:
        return f"{hours}h ago"
    days = hours // 24
    if days < 30:
        return f"{days}d ago"
    months = days // 30
    return f"{months}mo ago"


def _range_days(time_range: TimeRange) -> int:
    return {"7d": 7, "30d": 30, "90d": 90, "1y": 365}[time_range]


class DevPulseStore:
    """In-memory deterministic telemetry store for DevPulse."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self.started_at = time.monotonic()
        self._event_seq = 100
        self._init_data()

    def _init_data(self) -> None:
        now = datetime.now(timezone.utc)
        today = now.date()

        self.developers: List[DeveloperProfile] = [
            DeveloperProfile(
                id="dev-arjun",
                name="Arjun Mehta",
                handle="@arjunm",
                role="Staff Systems Engineer",
                initials="AM",
                accent="#6366F1",
                status="In Deep Flow",
                streak_days=24,
                commits=412,
                prs_merged=68,
                reviews_given=94,
                focus_hours=148.5,
                velocity_score=96,
                top_language="Rust",
            ),
            DeveloperProfile(
                id="dev-elena",
                name="Elena Rostova",
                handle="@erostova",
                role="Principal Frontend Architect",
                initials="ER",
                accent="#22D3EE",
                status="Shipping Release",
                streak_days=19,
                commits=386,
                prs_merged=74,
                reviews_given=112,
                focus_hours=141.0,
                velocity_score=94,
                top_language="TypeScript",
            ),
            DeveloperProfile(
                id="dev-marcus",
                name="Marcus Vance",
                handle="@mvance",
                role="Backend Platform Lead",
                initials="MV",
                accent="#10B981",
                status="Reviewing PRs",
                streak_days=14,
                commits=329,
                prs_merged=59,
                reviews_given=87,
                focus_hours=129.5,
                velocity_score=89,
                top_language="Python",
            ),
            DeveloperProfile(
                id="dev-sophia",
                name="Sophia Chen",
                handle="@schen",
                role="Distributed Infra Engineer",
                initials="SC",
                accent="#F59E0B",
                status="In Deep Flow",
                streak_days=21,
                commits=354,
                prs_merged=61,
                reviews_given=79,
                focus_hours=136.0,
                velocity_score=92,
                top_language="Go",
            ),
            DeveloperProfile(
                id="dev-liam",
                name="Liam O'Connor",
                handle="@liamoc",
                role="Full-Stack Product Engineer",
                initials="LO",
                accent="#A855F7",
                status="Debugging CI",
                streak_days=9,
                commits=268,
                prs_merged=48,
                reviews_given=63,
                focus_hours=112.5,
                velocity_score=84,
                top_language="TypeScript",
            ),
            DeveloperProfile(
                id="dev-nadia",
                name="Nadia Al-Mansoor",
                handle="@nadia",
                role="Developer Experience Lead",
                initials="NA",
                accent="#EC4899",
                status="Paired Review",
                streak_days=16,
                commits=295,
                prs_merged=54,
                reviews_given=105,
                focus_hours=121.0,
                velocity_score=88,
                top_language="Python",
            ),
        ]

        dev_by_id = {d.id: d for d in self.developers}

        def make_shares(pairs: List[Tuple[str, int]]) -> List[ProjectContributorShare]:
            total_c = sum(c for _, c in pairs) or 1
            shares: List[ProjectContributorShare] = []
            for did, count in pairs:
                d = dev_by_id[did]
                shares.append(
                    ProjectContributorShare(
                        developer_id=d.id,
                        name=d.name,
                        initials=d.initials,
                        accent=d.accent,
                        commits=count,
                        percentage=round((count / total_c) * 100, 1),
                    )
                )
            return shares

        self.projects: List[ProjectItem] = [
            ProjectItem(
                id="nexus-engine",
                name="Nexus Query Engine",
                slug="nexus-query-engine",
                description="Columnar vectorized query execution runtime with zero-copy Arrow streaming and adaptive caching.",
                repository="devpulse-org/nexus-engine",
                branch="main",
                status="on_track",
                progress=80,
                velocity_score=95,
                sprint="Sprint 24 · v2.8",
                due_date=(today + timedelta(days=9)).isoformat(),
                tech_stack=["Rust", "Go", "TypeScript", "gRPC"],
                lead_developer="Arjun Mehta",
                commits_count=584,
                open_prs=5,
                merged_prs=92,
                ci_pass_rate=98.4,
                test_coverage=91.2,
                last_deploy_at=(now - timedelta(hours=3, minutes=18)).isoformat(),
                weekly_sparkline=[42, 48, 51, 56, 62, 59, 68],
                milestones=[
                    ProjectMilestone(id="m-nx-1", title="SIMD predicate pushdown optimizer", due_date=(today - timedelta(days=12)).isoformat(), completed=True, owner="Arjun Mehta"),
                    ProjectMilestone(id="m-nx-2", title="Zero-copy Flight RPC stream pool", due_date=(today - timedelta(days=5)).isoformat(), completed=True, owner="Sophia Chen"),
                    ProjectMilestone(id="m-nx-3", title="Adaptive partition spill guard", due_date=(today - timedelta(days=1)).isoformat(), completed=True, owner="Arjun Mehta"),
                    ProjectMilestone(id="m-nx-4", title="Query plan flamegraph exporter", due_date=(today + timedelta(days=4)).isoformat(), completed=True, owner="Elena Rostova"),
                    ProjectMilestone(id="m-nx-5", title="Multi-tenant memory quota enforcement", due_date=(today + timedelta(days=9)).isoformat(), completed=False, owner="Arjun Mehta"),
                ],
                contributors=make_shares([("dev-arjun", 268), ("dev-sophia", 184), ("dev-marcus", 78), ("dev-elena", 54)]),
            ),
            ProjectItem(
                id="pulse-ui",
                name="Pulse UI Design System",
                slug="pulse-ui-system",
                description="Accessible dark-first primitive library, interactive canvas charts, and token compiler for internal SaaS apps.",
                repository="devpulse-org/pulse-ui",
                branch="release/4.2",
                status="on_track",
                progress=80,
                velocity_score=93,
                sprint="Sprint 24 · v4.2",
                due_date=(today + timedelta(days=5)).isoformat(),
                tech_stack=["React", "TypeScript", "Tailwind CSS", "Vite"],
                lead_developer="Elena Rostova",
                commits_count=492,
                open_prs=4,
                merged_prs=84,
                ci_pass_rate=99.1,
                test_coverage=94.6,
                last_deploy_at=(now - timedelta(hours=1, minutes=42)).isoformat(),
                weekly_sparkline=[36, 41, 45, 44, 53, 58, 63],
                milestones=[
                    ProjectMilestone(id="m-pu-1", title="Semantic obsidian elevation tokens", due_date=(today - timedelta(days=14)).isoformat(), completed=True, owner="Elena Rostova"),
                    ProjectMilestone(id="m-pu-2", title="Virtualized command palette & keymap", due_date=(today - timedelta(days=8)).isoformat(), completed=True, owner="Liam O'Connor"),
                    ProjectMilestone(id="m-pu-3", title="SVG spline chart hit-testing engine", due_date=(today - timedelta(days=2)).isoformat(), completed=True, owner="Elena Rostova"),
                    ProjectMilestone(id="m-pu-4", title="Reduced-motion spring transition presets", due_date=(today + timedelta(days=2)).isoformat(), completed=True, owner="Nadia Al-Mansoor"),
                    ProjectMilestone(id="m-pu-5", title="WCAG AAA contrast & screen-reader audit", due_date=(today + timedelta(days=5)).isoformat(), completed=False, owner="Elena Rostova"),
                ],
                contributors=make_shares([("dev-elena", 244), ("dev-liam", 142), ("dev-nadia", 68), ("dev-arjun", 38)]),
            ),
            ProjectItem(
                id="streamline-api",
                name="Streamline Ingestion API",
                slug="streamline-ingestion-api",
                description="High-throughput webhook and telemetry collector built on async FastAPI workers with backpressure queuing.",
                repository="devpulse-org/streamline-api",
                branch="feat/batch-ack",
                status="at_risk",
                progress=50,
                velocity_score=76,
                sprint="Sprint 24 · v1.9",
                due_date=(today + timedelta(days=6)).isoformat(),
                tech_stack=["Python", "FastAPI", "Pydantic", "AsyncIO"],
                lead_developer="Marcus Vance",
                commits_count=368,
                open_prs=9,
                merged_prs=54,
                ci_pass_rate=91.8,
                test_coverage=85.4,
                last_deploy_at=(now - timedelta(hours=18, minutes=5)).isoformat(),
                weekly_sparkline=[44, 39, 36, 33, 35, 31, 34],
                milestones=[
                    ProjectMilestone(id="m-st-1", title="Idempotent event deduplication window", due_date=(today - timedelta(days=10)).isoformat(), completed=True, owner="Marcus Vance"),
                    ProjectMilestone(id="m-st-2", title="Schema version negotiation middleware", due_date=(today - timedelta(days=3)).isoformat(), completed=True, owner="Nadia Al-Mansoor"),
                    ProjectMilestone(id="m-st-3", title="Dead-letter replay worker batching", due_date=(today + timedelta(days=2)).isoformat(), completed=False, owner="Marcus Vance"),
                    ProjectMilestone(id="m-st-4", title="Burst rate limiter under 50k RPS load", due_date=(today + timedelta(days=6)).isoformat(), completed=False, owner="Sophia Chen"),
                ],
                contributors=make_shares([("dev-marcus", 174), ("dev-nadia", 96), ("dev-sophia", 58), ("dev-liam", 40)]),
            ),
            ProjectItem(
                id="edge-telemetry",
                name="Edge Telemetry Collector",
                slug="edge-telemetry-collector",
                description="Lightweight OpenTelemetry-compatible collector compiled to native binary and edge WebAssembly workers.",
                repository="devpulse-org/edge-telemetry",
                branch="main",
                status="on_track",
                progress=75,
                velocity_score=90,
                sprint="Sprint 24 · v3.1",
                due_date=(today + timedelta(days=11)).isoformat(),
                tech_stack=["Go", "WebAssembly", "TypeScript", "Protobuf"],
                lead_developer="Sophia Chen",
                commits_count=318,
                open_prs=3,
                merged_prs=61,
                ci_pass_rate=97.6,
                test_coverage=89.8,
                last_deploy_at=(now - timedelta(hours=6, minutes=47)).isoformat(),
                weekly_sparkline=[29, 32, 35, 38, 40, 44, 47],
                milestones=[
                    ProjectMilestone(id="m-ed-1", title="Lock-free ring buffer span sampler", due_date=(today - timedelta(days=11)).isoformat(), completed=True, owner="Sophia Chen"),
                    ProjectMilestone(id="m-ed-2", title="WASM payload compression adapter", due_date=(today - timedelta(days=4)).isoformat(), completed=True, owner="Arjun Mehta"),
                    ProjectMilestone(id="m-ed-3", title="Tail-based latency anomaly filter", due_date=(today + timedelta(days=3)).isoformat(), completed=True, owner="Sophia Chen"),
                    ProjectMilestone(id="m-ed-4", title="Regional edge failover health probe", due_date=(today + timedelta(days=11)).isoformat(), completed=False, owner="Marcus Vance"),
                ],
                contributors=make_shares([("dev-sophia", 162), ("dev-arjun", 86), ("dev-marcus", 42), ("dev-elena", 28)]),
            ),
            ProjectItem(
                id="atlas-docs",
                name="Atlas Docs Portal",
                slug="atlas-docs-portal",
                description="Interactive API playground, versioned MDX guidebooks, and instant client-side fuzzy search portal.",
                repository="devpulse-org/atlas-docs",
                branch="main",
                status="completed",
                progress=100,
                velocity_score=97,
                sprint="Sprint 23 · Shipped",
                due_date=(today - timedelta(days=2)).isoformat(),
                tech_stack=["Vite", "React", "TypeScript", "Tailwind CSS"],
                lead_developer="Nadia Al-Mansoor",
                commits_count=274,
                open_prs=0,
                merged_prs=49,
                ci_pass_rate=100.0,
                test_coverage=96.1,
                last_deploy_at=(now - timedelta(days=1, hours=4)).isoformat(),
                weekly_sparkline=[32, 37, 42, 46, 41, 34, 28],
                milestones=[
                    ProjectMilestone(id="m-at-1", title="OpenAPI 3.1 interactive runner", due_date=(today - timedelta(days=16)).isoformat(), completed=True, owner="Nadia Al-Mansoor"),
                    ProjectMilestone(id="m-at-2", title="Sub-5ms client search index", due_date=(today - timedelta(days=9)).isoformat(), completed=True, owner="Elena Rostova"),
                    ProjectMilestone(id="m-at-3", title="Live code sandbox embedding", due_date=(today - timedelta(days=4)).isoformat(), completed=True, owner="Liam O'Connor"),
                    ProjectMilestone(id="m-at-4", title="Production launch & link validation", due_date=(today - timedelta(days=2)).isoformat(), completed=True, owner="Nadia Al-Mansoor"),
                ],
                contributors=make_shares([("dev-nadia", 124), ("dev-elena", 76), ("dev-liam", 54), ("dev-marcus", 20)]),
            ),
            ProjectItem(
                id="vortex-cache",
                name="Vortex Build Cache",
                slug="vortex-build-cache",
                description="Content-addressed remote build artifact cache and monorepo task graph scheduler for CI pipelines.",
                repository="devpulse-org/vortex-cache",
                branch="feat/cas-dedup",
                status="on_track",
                progress=50,
                velocity_score=87,
                sprint="Sprint 24 · v0.9",
                due_date=(today + timedelta(days=14)).isoformat(),
                tech_stack=["Python", "Rust", "FastAPI", "SHA-256 CAS"],
                lead_developer="Liam O'Connor",
                commits_count=219,
                open_prs=4,
                merged_prs=38,
                ci_pass_rate=96.2,
                test_coverage=88.5,
                last_deploy_at=(now - timedelta(hours=9, minutes=12)).isoformat(),
                weekly_sparkline=[18, 22, 24, 27, 30, 33, 38],
                milestones=[
                    ProjectMilestone(id="m-vx-1", title="Content-hash Merkle tree manifest", due_date=(today - timedelta(days=7)).isoformat(), completed=True, owner="Arjun Mehta"),
                    ProjectMilestone(id="m-vx-2", title="Zstd chunk streaming upload endpoint", due_date=(today - timedelta(days=1)).isoformat(), completed=True, owner="Liam O'Connor"),
                    ProjectMilestone(id="m-vx-3", title="Deterministic cache eviction LRU", due_date=(today + timedelta(days=7)).isoformat(), completed=False, owner="Marcus Vance"),
                    ProjectMilestone(id="m-vx-4", title="GitHub Actions & Vite cache plugin", due_date=(today + timedelta(days=14)).isoformat(), completed=False, owner="Liam O'Connor"),
                ],
                contributors=make_shares([("dev-liam", 89), ("dev-arjun", 62), ("dev-marcus", 44), ("dev-nadia", 24)]),
            ),
        ]

        # Build 365 days of deterministic, realistic daily activity per project
        self._daily_project_records: Dict[date, Dict[str, Dict[str, float]]] = {}
        project_weights = {
            "nexus-engine": 1.35,
            "pulse-ui": 1.15,
            "streamline-api": 0.92,
            "edge-telemetry": 0.85,
            "atlas-docs": 0.68,
            "vortex-cache": 0.62,
        }

        for offset in range(364, -1, -1):
            d = today - timedelta(days=offset)
            wd = d.weekday()  # 0=Mon .. 6=Sun
            is_weekend = wd >= 5
            sprint_wave = 1.0 + 0.24 * math.sin((365 - offset) * 0.45) + 0.14 * math.cos((365 - offset) * 0.13)
            # Trend upward over recent 90 days
            recency_boost = 1.0 + (0.22 if offset < 90 else 0.08 if offset < 180 else 0.0)

            day_map: Dict[str, Dict[str, float]] = {}
            for p_idx, proj in enumerate(self.projects):
                seed = (d.toordinal() * 31 + (p_idx + 1) * 17) % 97
                if is_weekend:
                    # Occasional weekend deep focus or hotfix, mostly quiet
                    active_weekend = (seed % 7 == 0) or (offset == 0)
                    base_commits = (1 + (seed % 3)) if active_weekend else 0
                    base_prs = 1 if (active_weekend and seed % 14 == 0) else 0
                    base_focus = round((1.2 + (seed % 3) * 0.5) if active_weekend else 0.0, 1)
                    base_deploys = 1 if (active_weekend and seed % 21 == 0) else 0
                else:
                    raw = (1.6 + (seed % 5) * 0.72) * project_weights[proj.id] * sprint_wave * recency_boost
                    if wd in (1, 2, 3):  # Tue/Wed/Thu peak flow
                        raw *= 1.18
                    if offset == 0:
                        raw *= 1.15
                    base_commits = max(1, int(round(raw)))
                    base_prs = 1 if (seed % 3 != 0 or base_commits >= 4) else 0
                    if base_commits >= 7:
                        base_prs += 1
                    base_focus = round(min(4.8, 0.75 + base_commits * 0.36 + (seed % 4) * 0.15), 1)
                    base_deploys = 1 if (base_prs >= 1 and (seed + wd) % 4 == 0) else 0

                day_map[proj.id] = {
                    "commits": float(base_commits),
                    "prs": float(base_prs),
                    "focus_hours": float(base_focus),
                    "deployments": float(base_deploys),
                    "lines_changed": float(base_commits * (38 + (seed % 45))),
                }
            self._daily_project_records[d] = day_map

        # Seed realistic recent activity events
        seed_events: List[Tuple[int, EventType, str, str, str, str, Dict[str, str]]] = [
            (
                14,
                "deploy",
                "Production rollout v2.8.14 completed",
                "Zero-downtime blue/green deployment passed smoke checks in 42s.",
                "nexus-engine",
                "dev-arjun",
                {"env": "production", "duration": "42s", "sha": "9f4c21a"},
            ),
            (
                47,
                "pr_merged",
                "Merged #418: Interactive SVG spline chart tooltips",
                "Added sub-pixel crosshair snapping and keyboard focus navigation.",
                "pulse-ui",
                "dev-elena",
                {"pr": "#418", "files": "11", "diff": "+482 / -129"},
            ),
            (
                92,
                "focus_session",
                "Deep flow block: Backpressure queue benchmark",
                "Eliminated coroutine lock contention under 45k events/sec synthetic load.",
                "streamline-api",
                "dev-marcus",
                {"duration": "95m", "commits": "4"},
            ),
            (
                156,
                "review",
                "Approved #194: WASM payload compression adapter",
                "Verified zero-allocation streaming frame boundary and added edge test cases.",
                "edge-telemetry",
                "dev-sophia",
                {"pr": "#194", "comments": "6", "turnaround": "28m"},
            ),
            (
                215,
                "commit",
                "feat(cas): stream Zstd artifact chunks with SHA-256 verify",
                "Reduces CI upload overhead by 34% on large TypeScript monorepos.",
                "vortex-cache",
                "dev-liam",
                {"branch": "feat/cas-dedup", "diff": "+310 / -64"},
            ),
            (
                310,
                "pr_merged",
                "Merged #132: OpenAPI schema diff changelog generator",
                "Automated endpoint parameter tables and live request snippets.",
                "atlas-docs",
                "dev-nadia",
                {"pr": "#132", "files": "8", "diff": "+264 / -81"},
            ),
            (
                420,
                "focus_session",
                "Deep flow block: Arrow Flight stream connection pool",
                "Reduced p99 query cold-start latency from 38ms down to 11ms.",
                "nexus-engine",
                "dev-sophia",
                {"duration": "110m", "commits": "5"},
            ),
            (
                545,
                "deploy",
                "Canary release v4.2.0-rc3 live on edge preview",
                "Published updated token bundle and verified dark-mode contrast metrics.",
                "pulse-ui",
                "dev-elena",
                {"env": "preview", "duration": "29s", "sha": "4c8e7b2"},
            ),
            (
                780,
                "review",
                "Requested changes on #277: Retry jitter backoff bounds",
                "Suggested capping exponential jitter at 8s to avoid worker pool starvation.",
                "streamline-api",
                "dev-nadia",
                {"pr": "#277", "comments": "4", "turnaround": "41m"},
            ),
            (
                1040,
                "commit",
                "perf(sampler): lock-free ring buffer batch flush",
                "Replaced mutex queue with per-core atomic ring buffer slots.",
                "edge-telemetry",
                "dev-arjun",
                {"branch": "main", "diff": "+198 / -142"},
            ),
            (
                1380,
                "pr_merged",
                "Merged #87: Deterministic cache key normalization",
                "Ensures Linux and Windows CI runners produce identical cache digests.",
                "vortex-cache",
                "dev-marcus",
                {"pr": "#87", "files": "6", "diff": "+144 / -39"},
            ),
            (
                1720,
                "deploy",
                "Atlas Docs v1.4 shipped to production",
                "Full link integrity validation and instant search index warmed.",
                "atlas-docs",
                "dev-nadia",
                {"env": "production", "duration": "31s", "sha": "e2a910f"},
            ),
        ]

        proj_by_id = {p.id: p for p in self.projects}
        self.events: List[ActivityEvent] = []
        for idx, (mins_ago, etype, title, desc, pid, did, meta) in enumerate(seed_events, start=1):
            ts = (now - timedelta(minutes=mins_ago)).isoformat()
            proj = proj_by_id[pid]
            dev = dev_by_id[did]
            self.events.append(
                ActivityEvent(
                    id=f"evt-{idx:03d}",
                    type=etype,
                    title=title,
                    description=desc,
                    project_id=proj.id,
                    project_name=proj.name,
                    developer_id=dev.id,
                    developer_name=dev.name,
                    developer_initials=dev.initials,
                    developer_accent=dev.accent,
                    timestamp=ts,
                    relative_time=_format_relative_time(ts, now),
                    meta=meta,
                )
            )

    def _filter_projects(self, project_id: str) -> List[ProjectItem]:
        if project_id == "all":
            return self.projects
        return [p for p in self.projects if p.id == project_id]

    def _assert_valid_project_filter(self, project_id: str) -> None:
        if project_id != "all" and not any(p.id == project_id for p in self.projects):
            raise KeyError(f"Project '{project_id}' not found")

    def _build_heatmap(self, project_id: str) -> Tuple[List[HeatmapDay], HeatmapSummary]:
        today = datetime.now(timezone.utc).date()
        start_date = today - timedelta(days=364)
        days: List[HeatmapDay] = []
        target_ids = [p.id for p in self._filter_projects(project_id)]

        raw_counts: List[int] = []
        temp_rows: List[Tuple[date, int, int, float, int, str]] = []

        for i in range(365):
            d = start_date + timedelta(days=i)
            day_map = self._daily_project_records.get(d, {})
            commits = 0
            prs = 0
            focus_hours = 0.0
            top_proj_name = "Nexus Query Engine"
            top_score = -1.0

            for pid in target_ids:
                rec = day_map.get(pid, {})
                c = int(rec.get("commits", 0))
                pr = int(rec.get("prs", 0))
                fh = float(rec.get("focus_hours", 0.0))
                commits += c
                prs += pr
                focus_hours += fh
                score = c + pr * 2
                if score > top_score:
                    top_score = score
                    top_proj_name = next((p.name for p in self.projects if p.id == pid), pid)

            count = commits + prs * 2
            raw_counts.append(count)
            temp_rows.append((d, commits, prs, round(focus_hours, 1), count, top_proj_name))

        non_zero = sorted(c for c in raw_counts if c > 0)
        if non_zero:
            q1 = non_zero[int(len(non_zero) * 0.25)]
            q2 = non_zero[int(len(non_zero) * 0.55)]
            q3 = non_zero[int(len(non_zero) * 0.82)]
        else:
            q1, q2, q3 = 1, 3, 6

        total_contributions = 0
        most_active_day = today.isoformat()
        max_count = -1

        for d, commits, prs, focus_hours, count, top_proj_name in temp_rows:
            if count <= 0:
                level = 0
            elif count <= q1:
                level = 1
            elif count <= q2:
                level = 2
            elif count <= q3:
                level = 3
            else:
                level = 4

            total_contributions += count
            if count > max_count:
                max_count = count
                most_active_day = d.isoformat()

            days.append(
                HeatmapDay(
                    date=d.isoformat(),
                    weekday=d.weekday(),
                    commits=commits,
                    prs=prs,
                    focus_hours=focus_hours,
                    count=count,
                    level=level,
                    top_project=top_proj_name,
                )
            )

        longest_streak = 0
        running_streak = 0
        for item in days:
            if item.count > 0:
                running_streak += 1
                longest_streak = max(longest_streak, running_streak)
            else:
                running_streak = 0

        # Current streak ending today (or yesterday if today is early)
        current_streak = 0
        idx = len(days) - 1
        if idx >= 0 and days[idx].count == 0:
            idx -= 1
        while idx >= 0 and days[idx].count > 0:
            current_streak += 1
            idx -= 1

        total_commits = sum(day.commits for day in days)
        summary = HeatmapSummary(
            total_contributions=total_contributions,
            current_streak=current_streak,
            longest_streak=longest_streak,
            most_active_day=most_active_day,
            avg_daily_commits=round(total_commits / 365.0, 1),
        )
        return days, summary

    def _build_velocity_series(self, time_range: TimeRange, project_id: str) -> List[VelocityPoint]:
        today = datetime.now(timezone.utc).date()
        days_count = _range_days(time_range)
        target_ids = [p.id for p in self._filter_projects(project_id)]

        daily_points: List[Tuple[date, int, int, float, int, int]] = []
        for offset in range(days_count - 1, -1, -1):
            d = today - timedelta(days=offset)
            day_map = self._daily_project_records.get(d, {})
            c = sum(int(day_map.get(pid, {}).get("commits", 0)) for pid in target_ids)
            pr = sum(int(day_map.get(pid, {}).get("prs", 0)) for pid in target_ids)
            fh = sum(float(day_map.get(pid, {}).get("focus_hours", 0.0)) for pid in target_ids)
            dep = sum(int(day_map.get(pid, {}).get("deployments", 0)) for pid in target_ids)
            lc = sum(int(day_map.get(pid, {}).get("lines_changed", 0)) for pid in target_ids)
            daily_points.append((d, c, pr, fh, dep, lc))

        if time_range in ("7d", "30d"):
            return [
                VelocityPoint(
                    date=d.isoformat(),
                    label=d.strftime("%a" if time_range == "7d" else "%b %d"),
                    commits=c,
                    prs_merged=pr,
                    focus_hours=round(fh, 1),
                    deployments=dep,
                    lines_changed=lc,
                )
                for d, c, pr, fh, dep, lc in daily_points
            ]

        bucket_size = 7 if time_range == "90d" else 30
        series: List[VelocityPoint] = []
        for i in range(0, len(daily_points), bucket_size):
            chunk = daily_points[i : i + bucket_size]
            end_d = chunk[-1][0]
            series.append(
                VelocityPoint(
                    date=end_d.isoformat(),
                    label=end_d.strftime("%b %d" if time_range == "90d" else "%b '%y"),
                    commits=sum(x[1] for x in chunk),
                    prs_merged=sum(x[2] for x in chunk),
                    focus_hours=round(sum(x[3] for x in chunk), 1),
                    deployments=sum(x[4] for x in chunk),
                    lines_changed=sum(x[5] for x in chunk),
                )
            )
        return series

    def _period_totals(self, start_offset: int, days_len: int, target_ids: List[str]) -> Dict[str, float]:
        today = datetime.now(timezone.utc).date()
        totals = {"commits": 0.0, "prs": 0.0, "focus_hours": 0.0, "deployments": 0.0}
        for offset in range(start_offset, start_offset + days_len):
            d = today - timedelta(days=offset)
            day_map = self._daily_project_records.get(d, {})
            for pid in target_ids:
                rec = day_map.get(pid, {})
                totals["commits"] += rec.get("commits", 0.0)
                totals["prs"] += rec.get("prs", 0.0)
                totals["focus_hours"] += rec.get("focus_hours", 0.0)
                totals["deployments"] += rec.get("deployments", 0.0)
        return totals

    def get_health(self) -> Tuple[int, int, int, float]:
        with self._lock:
            return (
                len(self.projects),
                len(self.events),
                len(self.developers),
                round(time.monotonic() - self.started_at, 2),
            )

    def get_dashboard(self, time_range: TimeRange = "30d", project_id: str = "all") -> DashboardOverviewResponse:
        with self._lock:
            self._assert_valid_project_filter(project_id)
            now = datetime.now(timezone.utc)
            days_count = _range_days(time_range)
            target_ids = [p.id for p in self._filter_projects(project_id)]

            curr = self._period_totals(0, days_count, target_ids)
            prev_len = min(days_count, max(7, 365 - days_count))
            prev = self._period_totals(days_count, prev_len, target_ids)
            if prev_len != days_count and prev_len > 0:
                scale = days_count / prev_len
                prev = {k: v * scale for k, v in prev.items()}

            def pct_delta(cur_v: float, prev_v: float, fallback: float) -> float:
                if prev_v <= 0:
                    return fallback
                raw = ((cur_v - prev_v) / prev_v) * 100.0
                return round(max(-45.0, min(65.0, raw)), 1)

            velocity_series = self._build_velocity_series(time_range, project_id)
            spark_points = velocity_series[-10:] if len(velocity_series) > 10 else velocity_series

            commits_val = int(round(curr["commits"]))
            prs_val = int(round(curr["prs"]))
            focus_val = round(curr["focus_hours"], 1)
            deploys_val = int(round(curr["deployments"]))

            avg_ci = round(
                sum(p.ci_pass_rate for p in self._filter_projects(project_id)) / max(1, len(target_ids)),
                1,
            )
            avg_daily_focus = round(focus_val / max(1, days_count), 1)
            avg_review_hrs = 2.4 if project_id == "all" else (4.1 if project_id == "streamline-api" else 1.9)

            kpis = [
                KpiMetric(
                    id="commits",
                    label="Total Commits",
                    value=float(commits_val),
                    formatted_value=f"{commits_val:,}",
                    unit="commits",
                    delta_percent=pct_delta(curr["commits"], prev["commits"], 14.2),
                    trend_direction="up" if curr["commits"] >= prev["commits"] else "down",
                    subtitle=f"{round(commits_val / max(1, days_count), 1)} avg / day across {len(target_ids)} repo(s)",
                    sparkline=[float(p.commits) for p in spark_points],
                ),
                KpiMetric(
                    id="prs_merged",
                    label="PRs Merged",
                    value=float(prs_val),
                    formatted_value=f"{prs_val:,}",
                    unit="PRs",
                    delta_percent=pct_delta(curr["prs"], prev["prs"], 11.6),
                    trend_direction="up" if curr["prs"] >= prev["prs"] else "down",
                    subtitle=f"{avg_review_hrs}h median review turnaround",
                    sparkline=[float(p.prs_merged) for p in spark_points],
                ),
                KpiMetric(
                    id="focus_hours",
                    label="Deep Focus Hours",
                    value=focus_val,
                    formatted_value=f"{focus_val:,.1f}h",
                    unit="hours",
                    delta_percent=pct_delta(curr["focus_hours"], prev["focus_hours"], 9.8),
                    trend_direction="up" if curr["focus_hours"] >= prev["focus_hours"] else "down",
                    subtitle=f"{avg_daily_focus}h / day uninterrupted flow",
                    sparkline=[float(p.focus_hours) for p in spark_points],
                ),
                KpiMetric(
                    id="deployments",
                    label="Shipped Deploys",
                    value=float(deploys_val),
                    formatted_value=f"{deploys_val:,}",
                    unit="deploys",
                    delta_percent=pct_delta(curr["deployments"], prev["deployments"], 16.5),
                    trend_direction="up" if curr["deployments"] >= prev["deployments"] else "down",
                    subtitle=f"{avg_ci}% CI pipeline pass rate",
                    sparkline=[float(p.deployments) for p in spark_points],
                ),
            ]

            heatmap, heatmap_summary = self._build_heatmap(project_id)

            deep_work = round(focus_val * 0.64, 1)
            reviews_h = round(focus_val * 0.18, 1)
            arch_h = round(focus_val * 0.11, 1)
            triage_h = round(max(0.5, focus_val - deep_work - reviews_h - arch_h), 1)
            total_eng_hours = round(deep_work + reviews_h + arch_h + triage_h, 1)
            flow_eff = round((deep_work / max(0.1, total_eng_hours)) * 100.0 + 18.0, 1)
            flow_eff = min(94.0, flow_eff)

            focus_summary = FocusSummary(
                total_hours=total_eng_hours,
                deep_work_hours=deep_work,
                flow_efficiency=flow_eff,
                avg_session_minutes=86 if project_id != "streamline-api" else 74,
                allocations=[
                    FocusAllocation(category="Feature & Core Build", hours=deep_work, percentage=64.0, color="#6366F1"),
                    FocusAllocation(category="Code Reviews & Pairing", hours=reviews_h, percentage=18.0, color="#22D3EE"),
                    FocusAllocation(category="Architecture & RFCs", hours=arch_h, percentage=11.0, color="#10B981"),
                    FocusAllocation(category="CI Triage & Incident Ops", hours=triage_h, percentage=7.0, color="#F59E0B"),
                ],
            )

            projects_out = [p.model_copy(deep=True) for p in self._filter_projects(project_id)]
            recent = [
                e.model_copy(update={"relative_time": _format_relative_time(e.timestamp, now)})
                for e in self.events
                if project_id == "all" or e.project_id == project_id
            ][:8]

            return DashboardOverviewResponse(
                range=time_range,
                project_id=project_id,
                generated_at=now.isoformat(),
                kpis=kpis,
                velocity_series=velocity_series,
                heatmap=heatmap,
                heatmap_summary=heatmap_summary,
                focus_summary=focus_summary,
                projects=projects_out,
                recent_activity=recent,
            )

    def get_analytics(self, time_range: TimeRange = "30d", project_id: str = "all") -> AnalyticsResponse:
        with self._lock:
            self._assert_valid_project_filter(project_id)
            now = datetime.now(timezone.utc)
            range_factor = {"7d": 0.94, "30d": 1.0, "90d": 1.05, "1y": 1.09}[time_range]
            risk_penalty = 1.45 if project_id == "streamline-api" else 1.0

            pr_stages = [
                PrCycleStage(
                    stage="Coding Time",
                    avg_hours=round(6.4 * range_factor, 1),
                    target_hours=8.0,
                    delta_percent=-11.2,
                    status="optimal",
                ),
                PrCycleStage(
                    stage="Pickup Wait",
                    avg_hours=round(1.9 * risk_penalty, 1),
                    target_hours=2.0,
                    delta_percent=-18.4 if risk_penalty == 1.0 else 22.0,
                    status="optimal" if risk_penalty == 1.0 else "bottleneck",
                ),
                PrCycleStage(
                    stage="Active Review",
                    avg_hours=round(2.4 * risk_penalty, 1),
                    target_hours=3.0,
                    delta_percent=-9.5 if risk_penalty == 1.0 else 14.8,
                    status="optimal" if risk_penalty == 1.0 else "watch",
                ),
                PrCycleStage(
                    stage="CI & Merge",
                    avg_hours=round(0.9 * (1.2 if risk_penalty > 1.0 else 1.0), 1),
                    target_hours=1.5,
                    delta_percent=-14.0,
                    status="optimal",
                ),
            ]
            total_cycle = round(sum(s.avg_hours for s in pr_stages), 1)

            dora_metrics = [
                DoraMetric(
                    id="deploy_freq",
                    label="Deployment Frequency",
                    value="4.2 / day" if project_id == "all" else "1.4 / day",
                    tier="Elite",
                    benchmark="Elite target: >= 1 / day",
                    delta="+21% vs prev period",
                    positive=True,
                ),
                DoraMetric(
                    id="lead_time",
                    label="Lead Time for Changes",
                    value=f"{round(total_cycle * 0.72, 1)} hrs",
                    tier="Elite" if project_id != "streamline-api" else "High",
                    benchmark="Elite target: < 24 hrs",
                    delta="-16% faster cycle",
                    positive=True,
                ),
                DoraMetric(
                    id="change_fail_rate",
                    label="Change Failure Rate",
                    value="2.4%" if project_id != "streamline-api" else "5.8%",
                    tier="Elite" if project_id != "streamline-api" else "High",
                    benchmark="Elite target: < 5%",
                    delta="-0.9 pts",
                    positive=True,
                ),
                DoraMetric(
                    id="mttr",
                    label="Mean Time to Restore",
                    value="18 min" if project_id != "streamline-api" else "34 min",
                    tier="Elite",
                    benchmark="Elite target: < 60 min",
                    delta="-24% recovery speed",
                    positive=True,
                ),
            ]

            lang_profiles: Dict[str, List[Tuple[str, float, int, int, str]]] = {
                "all": [
                    ("TypeScript", 38.4, 84200, 864, "#38BDF8"),
                    ("Python", 27.6, 60500, 622, "#10B981"),
                    ("Rust", 18.2, 39900, 412, "#F97316"),
                    ("Go", 11.3, 24800, 255, "#818CF8"),
                    ("SQL & Infra", 4.5, 9850, 102, "#EC4899"),
                ],
                "nexus-engine": [
                    ("Rust", 62.0, 48200, 362, "#F97316"),
                    ("Go", 21.5, 16700, 126, "#818CF8"),
                    ("TypeScript", 11.5, 8900, 67, "#38BDF8"),
                    ("SQL & Infra", 5.0, 3890, 29, "#EC4899"),
                ],
                "pulse-ui": [
                    ("TypeScript", 81.2, 54800, 400, "#38BDF8"),
                    ("CSS / Tailwind", 14.3, 9650, 70, "#22D3EE"),
                    ("Python", 4.5, 3040, 22, "#10B981"),
                ],
                "streamline-api": [
                    ("Python", 78.5, 42100, 289, "#10B981"),
                    ("SQL & Infra", 13.0, 6970, 48, "#EC4899"),
                    ("TypeScript", 8.5, 4560, 31, "#38BDF8"),
                ],
                "edge-telemetry": [
                    ("Go", 64.0, 31400, 204, "#818CF8"),
                    ("Rust", 20.5, 10050, 65, "#F97316"),
                    ("TypeScript", 15.5, 7600, 49, "#38BDF8"),
                ],
                "atlas-docs": [
                    ("TypeScript", 74.0, 29800, 203, "#38BDF8"),
                    ("CSS / Tailwind", 19.0, 7650, 52, "#22D3EE"),
                    ("Python", 7.0, 2820, 19, "#10B981"),
                ],
                "vortex-cache": [
                    ("Python", 49.0, 21200, 107, "#10B981"),
                    ("Rust", 37.5, 16200, 82, "#F97316"),
                    ("TypeScript", 13.5, 5840, 30, "#38BDF8"),
                ],
            }
            chosen_langs = lang_profiles.get(project_id, lang_profiles["all"])
            languages = [
                LanguageStat(
                    name=name,
                    percentage=pct,
                    lines_of_code=loc,
                    commits=commits,
                    color=color,
                )
                for name, pct, loc, commits, color in chosen_langs
            ]

            day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
            hourly_rhythm: List[HourlyActivityCell] = []
            for d_idx, d_label in enumerate(day_names):
                is_wknd = d_idx >= 5
                for hour in range(24):
                    if is_wknd:
                        base = 1 if (11 <= hour <= 17 and (d_idx + hour) % 3 == 0) else 0
                    elif 9 <= hour <= 11 or 14 <= hour <= 17:
                        base = 4 if d_idx in (1, 2, 3) and hour in (10, 11, 15, 16) else 3
                    elif 12 <= hour <= 13 or 18 <= hour <= 21:
                        base = 2 if (hour + d_idx) % 2 == 0 else 1
                    elif 7 <= hour <= 8 or hour == 22:
                        base = 1
                    else:
                        base = 0
                    if project_id != "all" and base > 1 and (hour + len(project_id)) % 5 == 0:
                        base -= 1
                    commits_est = base * (3 if project_id == "all" else 1)
                    focus_est = base * 14
                    hourly_rhythm.append(
                        HourlyActivityCell(
                            day_index=d_idx,
                            day_label=d_label,
                            hour=hour,
                            intensity=base,
                            commits=commits_est,
                            focus_minutes=focus_est,
                        )
                    )

            scale = 1.0 if project_id == "all" else 0.35
            work_mix = [
                WorkMixItem(week=w, features=int(f * scale), fixes=int(fx * scale), refactors=int(r * scale), tests=int(t * scale))
                for w, f, fx, r, t in [
                    ("W-5", 34, 14, 10, 12),
                    ("W-4", 39, 12, 13, 15),
                    ("W-3", 42, 15, 11, 16),
                    ("W-2", 46, 11, 14, 18),
                    ("W-1", 49, 10, 16, 19),
                    ("This Wk", 53, 9, 15, 21),
                ]
            ]

            return AnalyticsResponse(
                range=time_range,
                project_id=project_id,
                generated_at=now.isoformat(),
                pr_cycle_stages=pr_stages,
                total_pr_cycle_hours=total_cycle,
                dora_metrics=dora_metrics,
                languages=languages,
                hourly_rhythm=hourly_rhythm,
                peak_window_label="Tue–Thu · 10:00–11:59 & 15:00–16:59 UTC",
                work_mix=work_mix,
            )

    def list_projects(self, status: str = "all", query: str = "") -> ProjectsListResponse:
        with self._lock:
            counts: Dict[str, int] = {"all": len(self.projects), "on_track": 0, "at_risk": 0, "completed": 0}
            for p in self.projects:
                counts[p.status] = counts.get(p.status, 0) + 1

            q = query.strip().lower()
            filtered: List[ProjectItem] = []
            for p in self.projects:
                if status != "all" and p.status != status:
                    continue
                if q:
                    haystack = f"{p.name} {p.description} {p.lead_developer} {' '.join(p.tech_stack)} {p.repository}".lower()
                    if q not in haystack:
                        continue
                filtered.append(p.model_copy(deep=True))

            return ProjectsListResponse(
                total=len(filtered),
                counts_by_status=counts,
                projects=filtered,
            )

    def get_project(self, project_id: str) -> ProjectItem:
        with self._lock:
            for p in self.projects:
                if p.id == project_id:
                    return p.model_copy(deep=True)
            raise KeyError(f"Project '{project_id}' not found")

    def update_project(self, project_id: str, payload: ProjectUpdateRequest) -> ProjectItem:
        with self._lock:
            for idx, p in enumerate(self.projects):
                if p.id == project_id:
                    updates = {}
                    if payload.status is not None:
                        updates["status"] = payload.status
                    if payload.progress is not None:
                        updates["progress"] = payload.progress
                    if payload.sprint is not None:
                        updates["sprint"] = payload.sprint.strip()
                    updated = p.model_copy(update=updates)
                    self.projects[idx] = updated
                    return updated.model_copy(deep=True)
            raise KeyError(f"Project '{project_id}' not found")

    def toggle_milestone(self, project_id: str, milestone_id: str) -> ProjectItem:
        with self._lock:
            for p_idx, p in enumerate(self.projects):
                if p.id != project_id:
                    continue
                found = False
                new_milestones: List[ProjectMilestone] = []
                for m in p.milestones:
                    if m.id == milestone_id:
                        found = True
                        new_milestones.append(m.model_copy(update={"completed": not m.completed}))
                    else:
                        new_milestones.append(m)
                if not found:
                    raise KeyError(f"Milestone '{milestone_id}' not found in '{project_id}'")

                completed_cnt = sum(1 for m in new_milestones if m.completed)
                new_progress = int(round((completed_cnt / max(1, len(new_milestones))) * 100))
                new_status = "completed" if new_progress == 100 else ("on_track" if p.status == "completed" else p.status)
                updated = p.model_copy(
                    update={
                        "milestones": new_milestones,
                        "progress": new_progress,
                        "status": new_status,
                    }
                )
                self.projects[p_idx] = updated
                return updated.model_copy(deep=True)
            raise KeyError(f"Project '{project_id}' not found")

    def list_activity(
        self,
        project_id: str = "all",
        event_type: str = "all",
        developer_id: str = "all",
        limit: int = 30,
    ) -> ActivityFeedResponse:
        with self._lock:
            self._assert_valid_project_filter(project_id)
            now = datetime.now(timezone.utc)
            filtered: List[ActivityEvent] = []
            for e in self.events:
                if project_id != "all" and e.project_id != project_id:
                    continue
                if event_type != "all" and e.type != event_type:
                    continue
                if developer_id != "all" and e.developer_id != developer_id:
                    continue
                filtered.append(e.model_copy(update={"relative_time": _format_relative_time(e.timestamp, now)}))

            devs = sorted(
                [d.model_copy(deep=True) for d in self.developers],
                key=lambda d: d.velocity_score,
                reverse=True,
            )
            return ActivityFeedResponse(
                total=len(filtered),
                developers=devs,
                events=filtered[:limit],
            )

    def log_session(self, req: LogSessionRequest) -> LogSessionResponse:
        with self._lock:
            now = datetime.now(timezone.utc)
            today = now.date()

            p_idx = next((i for i, p in enumerate(self.projects) if p.id == req.project_id), None)
            if p_idx is None:
                raise KeyError(f"Project '{req.project_id}' not found")

            d_idx = next((i for i, d in enumerate(self.developers) if d.id == req.developer_id), None)
            if d_idx is None:
                raise KeyError(f"Developer '{req.developer_id}' not found")

            proj = self.projects[p_idx]
            dev = self.developers[d_idx]

            add_hours = round(req.focus_minutes / 60.0, 1)
            add_prs = 1 if req.event_type == "pr_merged" else 0
            add_deploys = 1 if req.event_type == "deploy" else 0

            # Update today's heatmap/velocity bucket
            day_map = self._daily_project_records.setdefault(today, {})
            rec = day_map.setdefault(
                proj.id,
                {"commits": 0.0, "prs": 0.0, "focus_hours": 0.0, "deployments": 0.0, "lines_changed": 0.0},
            )
            rec["commits"] += float(req.commits)
            rec["prs"] += float(add_prs)
            rec["focus_hours"] = round(rec["focus_hours"] + add_hours, 1)
            rec["deployments"] += float(add_deploys)
            rec["lines_changed"] += float(req.commits * 48)

            # Update project totals
            new_spark = list(proj.weekly_sparkline)
            if new_spark:
                new_spark[-1] = new_spark[-1] + req.commits
            updated_proj = proj.model_copy(
                update={
                    "commits_count": proj.commits_count + req.commits,
                    "merged_prs": proj.merged_prs + add_prs,
                    "weekly_sparkline": new_spark,
                    "last_deploy_at": now.isoformat() if add_deploys else proj.last_deploy_at,
                }
            )
            self.projects[p_idx] = updated_proj

            # Update developer totals
            updated_dev = dev.model_copy(
                update={
                    "commits": dev.commits + req.commits,
                    "prs_merged": dev.prs_merged + add_prs,
                    "reviews_given": dev.reviews_given + (1 if req.event_type == "review" else 0),
                    "focus_hours": round(dev.focus_hours + add_hours, 1),
                    "velocity_score": min(100, dev.velocity_score + (1 if req.commits > 0 else 0)),
                }
            )
            self.developers[d_idx] = updated_dev

            self._event_seq += 1
            meta: Dict[str, str] = {"duration": f"{req.focus_minutes}m"}
            if req.commits > 0:
                meta["commits"] = str(req.commits)
            if req.event_type == "deploy":
                meta["env"] = "production"

            event = ActivityEvent(
                id=f"evt-{self._event_seq:03d}",
                type=req.event_type,
                title=req.title.strip(),
                description=req.description.strip()
                or f"Logged {req.focus_minutes}m focus session with {req.commits} commit(s) on {proj.name}.",
                project_id=updated_proj.id,
                project_name=updated_proj.name,
                developer_id=updated_dev.id,
                developer_name=updated_dev.name,
                developer_initials=updated_dev.initials,
                developer_accent=updated_dev.accent,
                timestamp=now.isoformat(),
                relative_time="just now",
                meta=meta,
            )
            self.events.insert(0, event)

            return LogSessionResponse(
                event=event,
                project=updated_proj.model_copy(deep=True),
                developer=updated_dev.model_copy(deep=True),
            )


store = DevPulseStore()
