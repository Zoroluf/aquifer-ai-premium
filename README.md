# AQUIFER AI — Environmental Intelligence Platform

> **“Understanding what lies beneath.”**
> Intelligence beneath the surface. Decisions that protect the future.

AQUIFER AI is a cinematic, interactive groundwater intelligence web application designed for groundwater monitoring, contamination screening, forecasting, and environmental decision support in **Al Dhafra, Abu Dhabi, UAE**.

## Backend Integration (Direct n8n Hackathon Demo Mode)

All API calls live inside [`src/services/api.ts`](src/services/api.ts) and target `VITE_API_BASE_URL` (defaulting to `https://mohammadrehanh.app.n8n.cloud/webhook/aquifer/api`), attaching the `X-AQUIFER-API-KEY` header from `VITE_N8N_API_KEY`.

> **Security Notice:** Vite embeds every `VITE_*` variable into the public browser JavaScript bundle. Anyone who inspects the deployed site can read `VITE_N8N_API_KEY`. Use this direct mode **only** for the temporary hackathon demo and **rotate the n8n API key immediately afterward** (or move auth behind a server-side proxy for production).

| Endpoint | Function | View | Notes |
| :--- | :--- | :--- | :--- |
| `GET /dashboard` | `fetchDashboard()` | Dashboard / Overview | Validated metrics, wells, zones, rainfall, alerts, reports |
| `GET /map` | `fetchMapData()` | Groundwater Map | GeoJSON `FeatureCollection` + structured wells/waste/zones |
| `GET /forecast` | `fetchForecast()` | Forecasting Lab | Sends `well_id` & `horizon_days` (default `15`) |
| `POST /simulate` | `runSimulation()` | What-If Simulator | Debounced 300 ms while dragging sliders |
| `GET /contamination` | `fetchContamination()` | Contamination | Loads ranked screening sites & explainable indicators |
| `POST /chat` | `sendChatMessage()` | AI Assistant | 30 s timeout + persistent `session_id` in `localStorage` |
| `POST /voice` | `sendVoiceTranscript()` | Voice Mode | 30 s timeout + persistent `session_id` + browser Speech APIs |
| `GET /report` | `fetchReports()` | Reports & Alerts | Validated report briefing summary |
| `GET /alerts` | `fetchAlerts()` | Reports & Alerts | Includes manual Refresh & honest empty state |

When `VITE_USE_LIVE_API` is `false`, the app runs with clearly labeled **SIMULATED** demonstration data. When `VITE_USE_LIVE_API` is `true`, Voice Mode reports real backend errors honestly instead of silently fabricating AI replies.

## Environment Variables

Copy `.env.example` to `.env.local` for local testing (never commit `.env.local`):

```env
VITE_USE_LIVE_API=true
VITE_API_BASE_URL=https://mohammadrehanh.app.n8n.cloud/webhook/aquifer/api
VITE_N8N_API_KEY=your-n8n-api-key-here
VITE_BASE_PATH=/
```

## Deploying to GitHub Pages (GitHub Actions)

1. Go to **Settings → Pages → Build and deployment → Source** → select **GitHub Actions**.
2. Go to **Settings → Secrets and variables → Actions → Variables** and set:
   - `VITE_USE_LIVE_API` = `true` (or `false` for demo mode)
   - `VITE_API_BASE_URL` = `https://mohammadrehanh.app.n8n.cloud/webhook/aquifer/api`
3. Go to **Settings → Secrets and variables → Actions → Secrets** and set:
   - `VITE_N8N_API_KEY` = your n8n `X-AQUIFER-API-KEY` value
4. Ensure your n8n production webhooks are **active/published** and allow **CORS** (`OPTIONS` preflight, your `https://zoroluf.github.io` origin, and the `X-AQUIFER-API-KEY` request header).
5. Push to `main` (or trigger **Actions → Deploy AQUIFER AI to GitHub Pages → Run workflow**).

## Local Scripts

```bash
npm install
npm run typecheck
npm run dev
npm run build
npm run preview
```
