# AQUIFER AI — Environmental Intelligence Platform

> **“Understanding what lies beneath.”**
> Intelligence beneath the surface. Decisions that protect the future.

AQUIFER AI is a cinematic, interactive groundwater intelligence web application designed for groundwater monitoring, contamination screening, forecasting, and environmental decision support in **Al Dhafra, Abu Dhabi, UAE**.

## Backend Integration (All 9 Endpoints)

All API calls live inside [`src/services/api.ts`](src/services/api.ts) and target `VITE_API_BASE_URL` (your **Cloudflare Worker proxy** in production, or `/api/aquifer` locally via Vite's dev proxy). **No n8n URLs, credentials, or API secrets are stored in frontend code.**

| Endpoint | Function | View | Notes |
| :--- | :--- | :--- | :--- |
| `GET /dashboard` | `fetchDashboard()` | Dashboard / Overview | Validated metrics, wells, zones, rainfall, alerts, reports |
| `GET /map` | `fetchMapData()` | Groundwater Map | Supports GeoJSON `FeatureCollection` + structured wells/waste/zones |
| `GET /forecast` | `fetchForecast()` | Forecasting Lab | Sends `wellId` & `horizon` query params |
| `POST /simulate` | `runSimulation()` | What-If Simulator | Debounced 300 ms while dragging sliders |
| `GET /contamination` | `fetchContamination()` | Contamination | Loads ranked screening sites & explainable indicators |
| `POST /chat` | `sendChatMessage()` | AI Assistant | 30 s timeout + persistent `sessionId` in `localStorage` |
| `POST /voice` | `sendVoiceTranscript()` | Voice Mode | 30 s timeout + persistent `sessionId` + `want_audio: false` |
| `GET /report` | `fetchReports()` | Reports & Alerts | Validated monitoring reports |
| `GET /alerts` | `fetchAlerts()` | Reports & Alerts | Includes manual Refresh button |

When `VITE_USE_LIVE_API` is `false` (default) or a proxy request fails / fails runtime validation, the UI gracefully falls back to clearly labeled **SIMULATED** demonstration data with retry controls.

> **Important:** Do not assume the backend is active or treat simulated fallback values as verified real-world measurements. Always test each live endpoint through your Cloudflare Worker proxy before presenting live readings.

## Environment Variables

Copy `.env.example` to `.env.local` for local testing (never commit `.env` files):

```env
VITE_USE_LIVE_API=false
VITE_API_BASE_URL=/api/aquifer
VITE_BASE_PATH=/
```

To test against a local Cloudflare Worker proxy running on `http://localhost:8787`:

```env
VITE_USE_LIVE_API=true
VITE_API_BASE_URL=/api/aquifer
```

(Or set `VITE_API_PROXY_TARGET` in your shell before running `npm run dev`.)

## Deploying to GitHub Pages (GitHub Actions)

1. Push this repository to GitHub (default branch `main`).
2. In your GitHub repo go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Go to **Settings → Secrets and variables → Actions → Variables** and add:
   - `VITE_API_BASE_URL` — your public Cloudflare Worker proxy URL (e.g., `https://aquifer-proxy.<your-subdomain>.workers.dev`). **Do NOT store n8n credentials or API secrets here.**
   - `VITE_USE_LIVE_API` — `'true'` once the Cloudflare Worker proxy is tested and live, or `'false'` for demo mode.
   - `VITE_BASE_PATH` *(optional)* — defaults automatically to `/<repository-name>/` inside `.github/workflows/deploy.yml`. Set to `/` only if using a custom domain.
4. Push to `main` (or trigger **Actions → Deploy AQUIFER AI to GitHub Pages → Run workflow**).

## Local Scripts

```bash
npm install
npx tsc --noEmit
npm run dev
npm run build
npm run preview
```
