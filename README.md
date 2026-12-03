# DevPulse — Developer Productivity & Analytics Dashboard

DevPulse is a standalone full-stack engineering telemetry dashboard built with **React, TypeScript, Vite, Tailwind CSS**, and a **FastAPI** REST backend. It visualizes engineering velocity, 365-day coding activity heatmaps, DORA delivery metrics, pull request cycle breakdowns, repository milestones, and live team activity without requiring a database, authentication, or external API keys.

## Project Structure

```text
DevPulse/
├── backend/
│   ├── main.py             # FastAPI application, CORS configuration, and REST endpoints
│   ├── schemas.py          # Pydantic request/response contracts
│   ├── store.py            # Deterministic in-memory telemetry engine & state mutators
│   ├── requirements.txt    # Standard Python dependencies
│   ├── .env.example        # Optional CORS_ORIGINS configuration
│   └── tests/
│       └── test_api.py     # ASGI endpoint & mutation test suite
└── frontend/
    ├── index.html
    ├── package.json        # Vite + React + TypeScript + Tailwind dependencies
    ├── vite.config.ts      # Dev/preview /api proxy for local usage
    ├── tailwind.config.js
    ├── .env.example        # Optional VITE_API_URL override
    └── src/
        ├── App.tsx         # Application shell, hash navigation, filters, health status
        ├── lib/api.ts      # Typed REST client using VITE_API_URL
        ├── types/api.ts    # TypeScript interfaces matching backend schemas
        ├── components/     # Charts, 365-day heatmap, KPI cards, drawers, modals, skeletons
        └── views/          # Overview, Analytics, Projects, and Team & Feed views
```

## Key Features

- **Executive Overview**: KPI cards with inline sparklines, interactive multi-series velocity spline chart (`Commits`, `Focus Hours`, `PRs Merged`), focus allocation donut, and a 365-day coding activity heatmap with streak inspection.
- **Engineering Analytics**: DORA delivery benchmarks, PR cycle time stage breakdown, language/stack distribution donut, 7x24 hourly commit rhythm matrix, and weekly work mix breakdown.
- **Project & Milestone Tracking**: Filterable repository cards with status controls (`On Track`, `At Risk`, `Shipped`) and interactive milestone toggles backed by `PATCH` and `POST` endpoints.
- **Team Velocity & Live Session Logging**: Contributor leaderboard, filterable event feed, and a live **Log Session** modal (`POST /api/activity/sessions`) that immediately updates telemetry and today's heatmap.
- **Deployment-Ready Configuration**: Uses `VITE_API_URL` (with local dev fallback and Vite `/api` proxy) and configurable `CORS_ORIGINS`, with no hardcoded production URLs.

## Local Development

### 1. Start the FastAPI Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API root and interactive docs are available at `http://localhost:8000` and `http://localhost:8000/docs`.

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health status and dataset counts |
| `GET` | `/api/dashboard` | KPIs, velocity series, 365-day heatmap, focus summary (`?range=7d\|30d\|90d\|1y&project_id=...`) |
| `GET` | `/api/analytics` | DORA metrics, PR cycle stages, language stats, hourly rhythm, work mix |
| `GET` | `/api/projects` | Filterable and searchable repository list (`?status=...&q=...`) |
| `GET` | `/api/projects/{project_id}` | Single project detail with milestones and contributor breakdown |
| `PATCH` | `/api/projects/{project_id}` | Update project status, progress, or sprint label |
| `POST` | `/api/projects/{project_id}/milestones/{milestone_id}/toggle` | Toggle milestone completion and recalculate progress |
| `GET` | `/api/activity` | Developer leaderboard and filtered activity event stream |
| `POST` | `/api/activity/sessions` | Log a coding/focus session and update live telemetry |

## Verification

```bash
# Backend test suite
cd backend
python -m unittest discover -s tests -v

# Frontend typecheck and production build
cd frontend
npm run build
```
