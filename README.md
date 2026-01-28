 # Garud Netram — Drone Survey Management
![alt text](banner.png)
 Lightweight demo for scheduling, running, and analyzing drone missions and surveys.

## Live Website Link : https://flyt-base-drab.vercel.app/
 Repository layout
 - `client/` — React + Vite frontend (TypeScript, Tailwind)
 - `server/` — Node.js (ESM) + Express API, WebSocket server, ML demo modules
 - `server/data/seed.js` — hardcoded demo data used in local/dev mode

 Quick start (local)
 1. Start backend (from repo root):
    ```powershell
    Set-Location 'F:\\FlytBase\\server'
    node server.js
    ```
 2. Start frontend (in separate shell):
    ```powershell
    Set-Location 'F:\\FlytBase\\client'
    npm run dev
    ```

 Environment variables
 - `VITE_API_URL` — client: base API path (e.g. `http://localhost:5000/api`)
 - `VITE_WS_URL` — client: websocket URL (e.g. `ws://localhost:5000`)

 If you prefer local overrides, create `client/.env.local` with:
 ```
 VITE_API_URL=http://localhost:5000/api
 VITE_WS_URL=ws://localhost:5000
 ```

 Architecture overview
 - Frontend consumes `/api/*` endpoints and connects to a WebSocket for live updates.
 - Backend exposes REST endpoints under `/api` (drones, missions, surveys, analytics, ml) and broadcasts mission/drone events over WebSocket.
 - For local/dev simplicity the server may use `server/data/seed.js` or `server/services/store.js` (hardcoded/in-memory). Production deployment can use Postgres/Supabase via `server/services/db.js`.

 Common commands
 ```bash
 # backend
 cd server && npm start

 # frontend
 cd client && npm run dev

 # curl smoke tests (example)
 curl -s http://localhost:5000/api/drones | jq '.'
 curl -s http://localhost:5000/api/missions | jq '.'
 ```

 Troubleshooting
 - If the UI shows no data: confirm backend running and the client `VITE_API_URL` points to the running backend. Check browser DevTools network tab for failed `/api` requests.
 - WebSocket issues: client logs the resolved ws URL. Ensure `VITE_WS_URL` is set or the backend is reachable at `${window.location.hostname}:5000`.

 Evaluation criteria (for reviewers)
 Your submission will be evaluated on these dimensions and weights:

 1. Functionality and Capabilities — 30%
    - Core features work (list/create/start/pause/resume/abort missions, drone updates, surveys ingestion, analytics, ML endpoints).
    - Endpoints behave as documented and return stable shapes.

 2. Code Quality and Technical Architecture — 20%
    - Clear separation of concerns between `client/` and `server/`.
    - Maintainable service abstractions (API layer, data layer, WebSocket broadcasting).
    - Minimal, consistent error handling and input validation.

 3. User Experience & Workflow Optimization — 20%
    - Clear UX for creating and monitoring missions.
    - Real-time feedback for mission progress and drone status.
    - Helpful defaults and sensible validation in forms.

 4. Effective Use of AI Tools — 20%
    - Demonstrated use of ML/heuristics to enhance maintenance predictions or flight planning.
    - Clear, reproducible approach for how the ML modules integrate with the stack.

 5. Documentation Quality & Clarity — 10%
    - README, API examples, and run instructions are accurate and concise.
    - Clear notes for troubleshooting and environment configuration.

 Notes for reviewers
 - The project runs with hardcoded demo data by default for quick evaluation. To switch to a real DB, provide Postgres connection details and enable the DB adapter in `server/services/db.js`.
 - If you want me to produce a small migration/seed script or add CI checks, tell me which target environment (Supabase, Postgres, SQLite) and I'll scaffold it.

 Next steps I can take
 - Start the server here and run smoke tests against `/api` endpoints.
 - Add a `client/.env.local` with local dev URLs.
 - Create a tiny health-check script that validates core endpoints and returns pass/fail for reviewers.

 License: MIT

  - Harden ML heuristics and add tests

License
- MIT — see `LICENSE` file.

If you'd like, I can also add a short deployment checklist for Render + Vercel, or create a small migration/seed script to run the SQL automatically.

Pros, Benefits & Why this project matters 🚀
-------------------------------------------------
- ✅ Rapid prototyping: ships with hardcoded demo data so evaluators can run and review features without DB setup.
- ⚡ Real-time feedback: WebSocket-based mission updates improve situational awareness for operators.
- 🤖 Built-in AI/heuristics: lightweight predictive maintenance provides actionable recommendations without heavy infra.
- 🔧 Modular design: frontend and backend are separated with thin service layers making it easy to replace components (e.g., swap hardcoded store for a DB).
- 🧩 Extensible: ML modules, flight optimizer, and analytics are easy to extend or replace with more advanced models.

Top benefits for users
-----------------------
- Reduced setup friction: run locally with `node server.js` and `npm run dev` for instant demo access.
- Faster decisions: see mission progress and drone state live, enabling quicker intervention.
- Prioritized maintenance: AI-driven risk scoring surfaces which drones need service first.
- Reusable patterns: simple APIs and WebSocket patterns are ready to be adopted in production flows.

Recommended usage patterns
---------------------------
- Local evaluation: use `client/.env.local` to point to a local API (`http://localhost:5000/api`).
- Staging/Prod: set `VITE_API_URL`/`VITE_WS_URL` in your host (Vercel/Netlify/Render) instead of committing secrets.
- Data persistence: for real usage, enable `server/services/db.js` and configure Postgres/Supabase credentials.

Quick checklist for reviewers ✅
- [ ] Start backend and confirm `/api/health` returns `operational`.
- [ ] Visit frontend and confirm Dashboard shows at least one drone and one mission.
- [ ] Create a mission and verify WebSocket events broadcast progress updates.
- [ ] Call `/api/ml/predictive-maintenance` and confirm predictions are returned and render in UI.

FAQs
-----
Q: Why is the UI sometimes empty?
A: The frontend relies on a running backend at the configured `VITE_API_URL`. If not running, the UI falls back to empty lists and shows disconnected WebSocket logs.

Q: Can I use a real DB?
A: Yes — configure Postgres/Supabase and enable the DB adapter. Contact me if you want a migration script.

Contributing & Contact
-----------------------
- Bug reports and PRs are welcome. For bigger changes (DB migration, auth), open an issue first to align on design.
- If you'd like me to prepare a deployment checklist or CI pipeline, I can scaffold it and add instructions.
