# Garud Netram — Drone Survey Management (Demo)

<img width="1024" height="369" alt="Gemini_Generated_Image_nihlpnnihlpnnihl" src="https://github.com/user-attachments/assets/20945660-5984-487f-87ab-ac4b9c1ca7c5" />

This repository is a demo Drone Survey Management system (frontend + backend) intended for evaluation and hosting on platforms like Vercel (frontend) and Render (backend).

Contents
- `client/` — React + Vite frontend
- `server/` — Express backend with WebSocket, ML heuristics and in-memory data store

Quick start (local)

1. Start the backend

```bash
cd server
npm install
npm run start
# server listens on $PORT (default 5000)
```

2. Start the frontend (dev)

```bash
cd client
npm install
npm run dev
```

Environment variables
- Frontend (`client`):
  - `VITE_API_URL` — base URL for API (e.g. `https://api.example.com/api`)
  - `VITE_WS_URL` — websocket URL (e.g. `wss://api.example.com`)

- Backend (`server`):
  - `PORT` — port to listen on (Render will set this)

Deployment

- Vercel (frontend)
  - Set project root to `client/`.
  - Build command: `npm run build`.
  - Output directory: `dist`.
  - Set `VITE_API_URL` (point to your backend URL) and `VITE_WS_URL` in Vercel Environment Variables.

- Render (backend)
  - Create a Web Service, connect the repo, set the build/start commands:
    - Build command: none (server is pure Node)
    - Start command: `npm start`
  - Ensure the service root is `server/` (or use a Render service per subfolder).
  - Render will set `PORT` automatically.

Docker (optional)

There are example Dockerfiles for both `server/` and `client/` and a `docker-compose.yml` to run both locally.

API sample

Request:

```bash
curl -s http://localhost:5000/api/ml/predictive-maintenance | jq '.'
```

Sample response (trimmed):

```json
{
  "predictions": [
    {
      "droneId": "DRN-006",
      "droneName": "Osprey Foxtrot",
      "maintenanceScore": 88,
      "riskLevel": "critical",
      "riskLabel": "Critical - Schedule Now",
      "daysUntilMaintenance": 0,
      "nextServiceDate": "2026-01-28T00:00:00.000Z",
      "confidence": 92,
      "recommendations": [ ... ],
      "metrics": { "flightHours": 412, "batteryHealth": 0, "daysSinceMaintenance": 3 }
    }
  ],
  "statistics": { "total": 6, "critical": 1, "high": 2, "avgScore": 53, "urgentCount": 3 }
}
```

Notes & Recommendations
- This demo uses an in-memory data store (`server/data/store.js`) and simulated mission progress. For production:
  - Replace with a persistent DB (Postgres, SQLite for small deployments).
  - Add authentication/authorization for API endpoints.
  - Use a pub/sub (Redis) or a hosted WebSocket service for multi-instance scaling.
  - Add CI, tests, and monitoring.

What I changed for deployment readiness
- Added site title `Garud Netram` in the frontend HTML and layout.
- Added ML endpoint improvements to produce richer predictive maintenance data.
- Added Dockerfile examples and `docker-compose.yml` for local integration (see repo).

If you want, I can:
- Add a `README` section with hosting checklist and a sample write-up for the submission.
- Add a small SQLite persistence layer and migration script.
- Add a minimal authentication layer (JWT).
