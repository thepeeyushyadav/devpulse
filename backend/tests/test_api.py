from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app
from store import store


async def asgi_request(
    method: str,
    path: str,
    body: Optional[Dict[str, Any]] = None,
    origin: str = "http://localhost:5173",
) -> Tuple[int, Dict[str, str], Dict[str, Any]]:
    raw_body = json.dumps(body).encode("utf-8") if body is not None else b""
    headers = [
        (b"host", b"127.0.0.1:8000"),
        (b"origin", origin.encode("utf-8")),
    ]
    if body is not None:
        headers.append((b"content-type", b"application/json"))

    path_part, _, query_part = path.partition("?")
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method,
        "scheme": "http",
        "path": path_part,
        "query_string": query_part.encode("utf-8"),
        "headers": headers,
    }

    sent = False
    chunks = []
    status_code = 0
    resp_headers: Dict[str, str] = {}

    async def receive() -> Dict[str, Any]:
        nonlocal sent
        if not sent:
            sent = True
            return {"type": "http.request", "body": raw_body, "more_body": False}
        return {"type": "http.disconnect"}

    async def send(message: Dict[str, Any]) -> None:
        nonlocal status_code, resp_headers
        if message["type"] == "http.response.start":
            status_code = message["status"]
            resp_headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in message.get("headers", [])}
        elif message["type"] == "http.response.body":
            chunks.append(message.get("body", b""))

    await app(scope, receive, send)
    raw = b"".join(chunks).decode("utf-8")
    payload = json.loads(raw) if raw.strip() else {}
    return status_code, resp_headers, payload


class DevPulseApiTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        store._init_data()

    async def test_root_and_health_endpoints(self) -> None:
        status_root, _, root_data = await asgi_request("GET", "/")
        self.assertEqual(status_root, 200)
        self.assertEqual(root_data["status"], "ok")

        status_head_root, _, _ = await asgi_request("HEAD", "/")
        self.assertEqual(status_head_root, 200)

        status_head_health, _, _ = await asgi_request("HEAD", "/api/health")
        self.assertEqual(status_head_health, 200)

        status_health, headers, health_data = await asgi_request("GET", "/api/health")
        self.assertEqual(status_health, 200)
        self.assertEqual(health_data["status"], "healthy")
        self.assertEqual(health_data["projects_count"], 6)
        self.assertEqual(health_data["developers_count"], 6)
        self.assertEqual(headers.get("access-control-allow-origin"), "*")

    async def test_dashboard_ranges_and_project_filter(self) -> None:
        for time_range, expected_len in [("7d", 7), ("30d", 30), ("90d", 13), ("1y", 13)]:
            status, _, data = await asgi_request("GET", f"/api/dashboard?range={time_range}&project_id=all")
            self.assertEqual(status, 200)
            self.assertEqual(len(data["kpis"]), 4)
            self.assertEqual(len(data["heatmap"]), 365)
            self.assertEqual(len(data["velocity_series"]), expected_len)

        status_missing, _, _ = await asgi_request("GET", "/api/dashboard?range=30d&project_id=unknown")
        self.assertEqual(status_missing, 404)

    async def test_analytics_endpoint(self) -> None:
        status, _, data = await asgi_request("GET", "/api/analytics?range=30d&project_id=nexus-engine")
        self.assertEqual(status, 200)
        self.assertEqual(len(data["dora_metrics"]), 4)
        self.assertEqual(len(data["pr_cycle_stages"]), 4)
        self.assertEqual(len(data["hourly_rhythm"]), 168)
        self.assertGreaterEqual(len(data["languages"]), 3)

    async def test_projects_crud_and_milestone_toggle(self) -> None:
        status, _, listed = await asgi_request("GET", "/api/projects?status=at_risk&q=streamline")
        self.assertEqual(status, 200)
        self.assertEqual(listed["total"], 1)

        status_patch, _, updated = await asgi_request(
            "PATCH",
            "/api/projects/streamline-api",
            {"status": "on_track"},
        )
        self.assertEqual(status_patch, 200)
        self.assertEqual(updated["status"], "on_track")

        status_toggle, _, toggled = await asgi_request(
            "POST",
            "/api/projects/streamline-api/milestones/m-st-3/toggle",
        )
        self.assertEqual(status_toggle, 200)
        self.assertEqual(toggled["progress"], 75)

        status_invalid, _, _ = await asgi_request("GET", "/api/projects?status=invalid")
        self.assertEqual(status_invalid, 400)

    async def test_activity_and_session_logging_updates_telemetry(self) -> None:
        status_before, _, dash_before = await asgi_request("GET", "/api/dashboard?range=7d&project_id=nexus-engine")
        self.assertEqual(status_before, 200)
        commits_before = dash_before["kpis"][0]["value"]

        status_post, _, logged = await asgi_request(
            "POST",
            "/api/activity/sessions",
            {
                "project_id": "nexus-engine",
                "developer_id": "dev-arjun",
                "event_type": "focus_session",
                "title": "Implemented vectorized filter operator",
                "description": "Added SIMD mask bitpacking.",
                "commits": 4,
                "focus_minutes": 90,
            },
        )
        self.assertEqual(status_post, 201)
        self.assertEqual(logged["event"]["title"], "Implemented vectorized filter operator")

        status_after, _, dash_after = await asgi_request("GET", "/api/dashboard?range=7d&project_id=nexus-engine")
        self.assertEqual(status_after, 200)
        self.assertEqual(dash_after["kpis"][0]["value"], commits_before + 4)
        self.assertEqual(dash_after["recent_activity"][0]["title"], "Implemented vectorized filter operator")


if __name__ == "__main__":
    unittest.main()
