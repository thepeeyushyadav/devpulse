import type {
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
} from "../types/api";

const FALLBACK_API_URL = import.meta.env.DEV ? "https://devpulse-backend-mqc5.onrender.com" : "";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || FALLBACK_API_URL)
  .trim()
  .replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  endpoint: string;

  constructor(message: string, status: number, endpoint: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.endpoint = endpoint;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  // Allow sufficient time for cloud free-tier container cold starts (~30-50s).
  const timeoutId = window.setTimeout(() => controller.abort(), 65000);
  const url = `${API_BASE_URL}${path}`;

  try {
    const response = await fetch(url, {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });

    if (!response.ok) {
      let detail = `HTTP ${response.status} ${response.statusText}`;
      try {
        const body = (await response.json()) as { detail?: string };
        if (body?.detail) {
          detail = body.detail;
        }
      } catch {
        // Non-JSON error body; retain HTTP status detail.
      }
      throw new ApiError(detail, response.status, path);
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new ApiError(
        "Backend API returned non-JSON content. Ensure VITE_API_URL points to the live FastAPI service.",
        response.status,
        path,
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(
        "Request timed out while waiting for the DevPulse backend API.",
        408,
        path,
      );
    }
    throw new ApiError(
      err instanceof Error ? err.message : "Unable to reach the DevPulse backend API.",
      0,
      path,
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const devpulseApi = {
  getHealth: async (): Promise<{ data: HealthResponse; latencyMs: number }> => {
    const started = performance.now();
    const data = await requestJson<HealthResponse>("/api/health");
    return { data, latencyMs: Math.max(1, Math.round(performance.now() - started)) };
  },

  getDashboard: (range: TimeRange, projectId: string): Promise<DashboardOverviewResponse> => {
    const params = new URLSearchParams({ range, project_id: projectId });
    return requestJson<DashboardOverviewResponse>(`/api/dashboard?${params.toString()}`);
  },

  getAnalytics: (range: TimeRange, projectId: string): Promise<AnalyticsResponse> => {
    const params = new URLSearchParams({ range, project_id: projectId });
    return requestJson<AnalyticsResponse>(`/api/analytics?${params.toString()}`);
  },

  listProjects: (status = "all", query = ""): Promise<ProjectsListResponse> => {
    const params = new URLSearchParams({ status });
    if (query.trim()) {
      params.set("q", query.trim());
    }
    return requestJson<ProjectsListResponse>(`/api/projects?${params.toString()}`);
  },

  getProject: (projectId: string): Promise<ProjectItem> =>
    requestJson<ProjectItem>(`/api/projects/${encodeURIComponent(projectId)}`),

  updateProject: (projectId: string, payload: ProjectUpdateRequest): Promise<ProjectItem> =>
    requestJson<ProjectItem>(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  toggleMilestone: (projectId: string, milestoneId: string): Promise<ProjectItem> =>
    requestJson<ProjectItem>(
      `/api/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}/toggle`,
      { method: "POST" },
    ),

  listActivity: (
    projectId = "all",
    eventType = "all",
    developerId = "all",
  ): Promise<ActivityFeedResponse> => {
    const params = new URLSearchParams({
      project_id: projectId,
      event_type: eventType,
      developer_id: developerId,
      limit: "40",
    });
    return requestJson<ActivityFeedResponse>(`/api/activity?${params.toString()}`);
  },

  logSession: (payload: LogSessionRequest): Promise<LogSessionResponse> =>
    requestJson<LogSessionResponse>("/api/activity/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
