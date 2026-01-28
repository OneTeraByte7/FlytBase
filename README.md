# Garud Netram — Drone Survey Management (Demo)
![alt text](banner.png)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D16-brightgreen)](https://nodejs.org/)
[![Vite](https://img.shields.io/badge/vite-4.x-blueviolet)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/react-18.x-blue)](https://reactjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-lightgrey)](https://supabase.com/)
[![Docker Compose](https://img.shields.io/badge/docker--compose-ready-blue)](https://docs.docker.com/compose/)

Lightweight demo for managing drone surveys, missions and predictive maintenance. Frontend is a React + Vite app (in `client/`) and backend is an Express API with WebSocket support, ML heuristics, and Postgres (Supabase) integration (in `server/`).

Contents
- `client/` — React + Vite frontend (TypeScript)
- `server/` — Node.js (ESM) Express backend, WebSocket server, ML heuristics, DB helpers
- `server/supabase_schema.sql` — SQL to provision demo tables and seed data for Supabase/Postgres
- `docker-compose.yml`, `Dockerfile.client`, `Dockerfile.server` — example container configuration

Features
- Fleet and mission management (create/start/pause/abort)
- Survey ingestion and analytics (coverage, distance, flight hours)
- Predictive maintenance heuristics (demo ML module)
- Real-time mission updates via WebSocket

MVP — Minimum Viable Product ✅

Implemented (core):

- Fleet management: list, view, and update drones (status, battery, location).
- Mission lifecycle: create, start, pause, resume, abort, and delete missions with WebSocket progress updates.
- Survey ingestion: store survey metadata and compute coverage/distance analytics.
- Persistence: Postgres (Supabase) integration with `server/services/db.js` and `server/supabase_schema.sql` seeds.
- Predictive maintenance: lightweight heuristics returning per-drone scores and recommendations.
- API & client: React + Vite frontend with routes for Dashboard, Missions, Mission Detail, and Predictive Maintenance.

Planned / MVP-adjacent (next priorities):

- Migrations & seed runner: automated script to apply `supabase_schema.sql` on startup.
- Authentication & RBAC: protect APIs and enable operator roles (JWT or Supabase Auth).
- ML improvements: upgrade heuristics with telemetry-driven models and unit tests.
- CI / CD: GitHub Actions or other pipeline to run tests and deploy client/server.
- UX polish: clearer mission creation UX, map drawing tools, and mobile-friendly UI improvements.

What this project is about 🚁
--------------------------------
Garud Netram is a demo Command Center for drone survey operations. It provides an operator-facing UI to:
- Schedule and monitor missions
- Track drone state and battery/flight-hours
- Collect survey data and compute coverage/distance
- Run lightweight predictive maintenance heuristics to prioritize service

How it was built 🛠️
--------------------------------
- Frontend: React + Vite + TypeScript, TailwindCSS for styles, Recharts for charts, react-leaflet for maps.
- Backend: Node.js (ESM) + Express, WebSocketServer for real-time updates, `pg` for Postgres (Supabase) integration.
- ML: Simple heuristic modules under `server/ml` (predictive maintenance and flight path optimizer) to demonstrate results without heavy infra.
- Data: Optional persistence via Supabase/Postgres; `server/supabase_schema.sql` contains the schema and seed data used by the demo.

Full API Examples (bash/curl) 🧭
--------------------------------
Replace `API_URL` with your backend base, e.g. `http://localhost:5000/api`.
API Endpoints (overview) 🧭

Below are the main API endpoints with ready-to-run `curl` examples. Replace `API_URL` with your backend base (e.g. `http://localhost:5000/api`).

- Drones 📡

  - List all drones
  ```bash
  curl -s "$API_URL/drones" | jq '.'
  ```

  - Get a drone
  ```bash
  curl -s "$API_URL/drones/DRN-001" | jq '.'
  ```

  - Update drone (status / battery / location)
  ```bash
  curl -s -X PATCH "$API_URL/drones/DRN-001" \
    -H 'Content-Type: application/json' \
    -d '{"status":"in-mission","battery":78,"location":{"lat":40.7128,"lng":-74.0060}}' | jq '.'
  ```

- Missions 🚁

  - List missions
  ```bash
  curl -s "$API_URL/missions" | jq '.'
  ```

  - Get mission detail
  ```bash
  curl -s "$API_URL/missions/MIS-001" | jq '.'
  ```

  - Create mission (example payload)
  ```bash
  cat <<EOF > mission.json
  {
    "name": "Infra Inspect",
    "droneId": "DRN-002",
    "pattern": "crosshatch",
    "altitude": 120,
    "speed": 45,
    "overlap": 75,
    "area": { "center": { "lat": 40.7128, "lng": -74.0060 }, "bounds": [] },
    "parameters": { "photoInterval": 2, "videoQuality": "4K", "sensors": ["RGB","Thermal"] }
  }
  EOF

  curl -s -X POST "$API_URL/missions" -H 'Content-Type: application/json' -d @mission.json | jq '.'
  ```

  - Start / Pause / Resume / Abort mission
  ```bash
  curl -s -X POST "$API_URL/missions/MIS-001/start" | jq '.'
  curl -s -X POST "$API_URL/missions/MIS-001/pause" | jq '.'
  curl -s -X POST "$API_URL/missions/MIS-001/resume" | jq '.'
  curl -s -X POST "$API_URL/missions/MIS-001/abort" | jq '.'
  ```

  - Delete mission
  ```bash
  curl -s -X DELETE "$API_URL/missions/MIS-001" -v
  ```

- Surveys 🗺️

  - List surveys (optionally filter by site)
  ```bash
  curl -s "$API_URL/surveys" | jq '.'
  curl -s "$API_URL/surveys?site=San%20Francisco%20HQ" | jq '.'
  ```

  - Get survey
  ```bash
  curl -s "$API_URL/surveys/SURV-001" | jq '.'
  ```

- Analytics & ML 📊

  - Get aggregated analytics
  ```bash
  curl -s "$API_URL/analytics" | jq '.'
  ```

  - Fleet health
  ```bash
  curl -s "$API_URL/analytics/fleet-health" | jq '.'
  ```

  - Predictive maintenance (fleet)
  ```bash
  curl -s "$API_URL/ml/predictive-maintenance" | jq '.'
  ```

  - Predictive maintenance (single drone)
  ```bash
  curl -s "$API_URL/ml/predictive-maintenance/DRN-001" | jq '.'
  ```

  - Flight optimization (POST)
  ```bash
  cat <<EOF > area.json
  { "center": { "lat": 40.7128, "lng": -74.0060 }, "bounds": [] }
  EOF

  curl -s -X POST "$API_URL/ml/flight-optimization" -H 'Content-Type: application/json' -d '{"area":$(cat area.json),"overlap":75,"coverageRequirement":"high"}' | jq '.'
  ```

  - Compare user parameters with optimal
  ```bash
  curl -s -X POST "$API_URL/ml/flight-optimization/compare" -H 'Content-Type: application/json' -d '{"userParams":{"altitude":120,"speed":45},"area":$(cat area.json),"overlap":75}' | jq '.'
  ```

API Endpoints (overview)
- GET `/api/drones` — list drones
- GET `/api/drones/:id` — get drone
- PATCH `/api/drones/:id` — update drone fields (battery, status, location)
- GET `/api/missions` — list missions
- GET `/api/missions/:id` — mission detail
- POST `/api/missions` — create mission (body: mission payload)
- POST `/api/missions/:id/start|pause|resume|abort` — control mission lifecycle
- GET `/api/surveys` — list surveys
- GET `/api/analytics` — aggregated analytics
- GET `/api/ml/predictive-maintenance` — fleet maintenance predictions

WebSocket messages
- The backend broadcasts mission and drone events over WebSocket. Typical message shape:

```json
{ "type": "MISSION_PROGRESS_UPDATE", "data": { /* mission object */ } }
```

Development notes & server behavior
- The server includes `server/services/db.js` — a lightweight Postgres helper used by route handlers.
- When using Supabase/Postgres, ensure `SUPABASE_CONNECTION_STRING` is set and URL-encoded if the password contains special characters.
- The project ships a demo ML predictor at `server/ml/predictivemaintenance.js` which returns a stable shape for the frontend.

Docker & Deployment
- Example Dockerfiles are provided for both frontend and backend. A `docker-compose.yml` can start the stack locally.
- Frontend: build and deploy to Vercel or Netlify; set `VITE_API_URL` and `VITE_WS_URL` in the hosting env.
- Backend: deploy to Render, Fly, or Heroku (set `PORT` and DB credentials).

Troubleshooting
- If you see Postgres errors about JSON or numeric types, inspect the API payloads — the server normalizes JSON fields before inserting. Use the SQL file to seed initial data.
- Common cause of DB connection issues: unencoded special characters in password — URL-encode `@`, `#`, `%`, etc.

Useful commands

```bash
# Run backend locally
cd server && npm start

# Run frontend locally
cd client && npm run dev

# Apply SQL schema to Supabase (copy/paste into Supabase SQL editor)
cat server/supabase_schema.sql
```

Local dev URLs

- Frontend (Vite dev server): `http://localhost:5173`
- Backend API (example): `http://localhost:5000/api`

Deployed URLs

- Frontend (Vercel): https://flyt-base-drab.vercel.app/
- Backend API (Render): https://flytbase-jj63.onrender.com (API base: `https://flytbase-jj63.onrender.com/api`)

If you're deploying the frontend to Vercel, set these environment variables in the Vercel project settings (recommended over committing `.env.production`):

- `VITE_API_URL` = `https://flytbase-jj63.onrender.com/api`
- `VITE_WS_URL` = `wss://flytbase-jj63.onrender.com`

When Vercel builds the frontend, those values are embedded into the production bundle so all API requests from the browser go to the Render backend.


Contributing
- Feel free to open issues or PRs. Suggested improvements:
  - Add migrations and seed runner (node script)
  - Add authentication (JWT or Supabase Auth)
  - Harden ML heuristics and add tests

License
- MIT — see `LICENSE` file.

If you'd like, I can also add a short deployment checklist for Render + Vercel, or create a small migration/seed script to run the SQL automatically.
