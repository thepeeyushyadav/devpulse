from __future__ import annotations

import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

_BACKEND_DIR = str(Path(__file__).resolve().parent)
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

try:
    from .schemas import (
        ActivityFeedResponse,
        AnalyticsResponse,
        DashboardOverviewResponse,
        HealthResponse,
        LogSessionRequest,
        LogSessionResponse,
        ProjectItem,
        ProjectsListResponse,
        ProjectUpdateRequest,
        TimeRange,
    )
    from .store import store
except ImportError:
    from schemas import (
        ActivityFeedResponse,
        AnalyticsResponse,
        DashboardOverviewResponse,
        HealthResponse,
        LogSessionRequest,
        LogSessionResponse,
        ProjectItem,
        ProjectsListResponse,
        ProjectUpdateRequest,
        TimeRange,
    )
    from store import store


def _parse_cors_origins() -> List[str]:
    raw = os.environ.get("CORS_ORIGINS", "*").strip()
    if not raw or raw == "*":
        return ["*"]
    return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]


allowed_origins = _parse_cors_origins()

app = FastAPI(
    title="DevPulse API",
    description="Developer Productivity & Engineering Analytics REST API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False if "*" in allowed_origins else True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.api_route("/", methods=["GET", "HEAD"], tags=["System"])
def root() -> dict:
    return {
        "service": "DevPulse API",
        "status": "ok",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.api_route("/api/health", methods=["GET", "HEAD"], response_model=HealthResponse, tags=["System"])
def health_check() -> HealthResponse:
    projects_count, events_count, developers_count, uptime = store.get_health()
    return HealthResponse(
        status="healthy",
        service="DevPulse API",
        version="1.0.0",
        uptime_seconds=uptime,
        timestamp=datetime.now(timezone.utc).isoformat(),
        projects_count=projects_count,
        events_count=events_count,
        developers_count=developers_count,
    )


@app.get("/api/dashboard", response_model=DashboardOverviewResponse, tags=["Dashboard"])
def get_dashboard(
    range: TimeRange = Query(default="30d", description="Time window: 7d, 30d, 90d, or 1y"),
    project_id: str = Query(default="all", description="Project identifier or 'all'"),
) -> DashboardOverviewResponse:
    try:
        return store.get_dashboard(time_range=range, project_id=project_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/analytics", response_model=AnalyticsResponse, tags=["Analytics"])
def get_analytics(
    range: TimeRange = Query(default="30d", description="Time window: 7d, 30d, 90d, or 1y"),
    project_id: str = Query(default="all", description="Project identifier or 'all'"),
) -> AnalyticsResponse:
    try:
        return store.get_analytics(time_range=range, project_id=project_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/projects", response_model=ProjectsListResponse, tags=["Projects"])
def list_projects(
    status: str = Query(default="all", description="Filter: all, on_track, at_risk, completed"),
    q: str = Query(default="", description="Search query across project name, stack, or lead"),
) -> ProjectsListResponse:
    valid_statuses = {"all", "on_track", "at_risk", "completed"}
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status filter '{status}'.")
    return store.list_projects(status=status, query=q)


@app.get("/api/projects/{project_id}", response_model=ProjectItem, tags=["Projects"])
def get_project(project_id: str) -> ProjectItem:
    try:
        return store.get_project(project_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.patch("/api/projects/{project_id}", response_model=ProjectItem, tags=["Projects"])
def update_project(project_id: str, payload: ProjectUpdateRequest) -> ProjectItem:
    try:
        return store.update_project(project_id, payload)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post(
    "/api/projects/{project_id}/milestones/{milestone_id}/toggle",
    response_model=ProjectItem,
    tags=["Projects"],
)
def toggle_project_milestone(project_id: str, milestone_id: str) -> ProjectItem:
    try:
        return store.toggle_milestone(project_id, milestone_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/activity", response_model=ActivityFeedResponse, tags=["Activity"])
def list_activity(
    project_id: str = Query(default="all"),
    event_type: str = Query(default="all"),
    developer_id: str = Query(default="all"),
    limit: int = Query(default=30, ge=1, le=100),
) -> ActivityFeedResponse:
    valid_types = {"all", "commit", "pr_merged", "deploy", "review", "focus_session"}
    if event_type not in valid_types:
        raise HTTPException(status_code=400, detail=f"Invalid event_type '{event_type}'.")
    try:
        return store.list_activity(
            project_id=project_id,
            event_type=event_type,
            developer_id=developer_id,
            limit=limit,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/activity/sessions", response_model=LogSessionResponse, status_code=201, tags=["Activity"])
def log_coding_session(payload: LogSessionRequest) -> LogSessionResponse:
    try:
        return store.log_session(payload)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
