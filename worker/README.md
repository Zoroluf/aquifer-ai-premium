# AQUIFER AI — Cloudflare Worker API Proxy

Free-tier Cloudflare Worker that securely proxies the 9 approved AQUIFER AI endpoints to n8n while keeping `N8N_AUTH_SECRET` strictly server-side.

## Security Guarantees

- **Allowed endpoints only:**
  - `GET /dashboard`
  - `GET /forecast`
  - `POST /simulate`
  - `GET /contamination`
  - `GET /map`
  - `POST /chat` (30 s timeout)
  - `POST /voice` (30 s timeout)
  - `GET /report`
  - `GET /alerts`
- **Explicitly blocked:** `/data/upload`, `/telephony`, and all `/telephony/*` paths (`403 Forbidden`).
- **All unlisted routes:** `404 Not Found`; wrong HTTP verbs: `405 Method Not Allowed`.
- **CORS:** Exact `ALLOWED_ORIGIN` match only, plus `OPTIONS` preflight handling.
- **Secret handling:** `N8N_AUTH_SECRET` is read from an encrypted Cloudflare Worker Secret — never stored in `wrangler.toml`, GitHub, `.env`, or frontend code.
- **Error passthrough:** Upstream status codes and bodies are returned verbatim without fabricating success responses.

## GitHub Pages Origin Note

For a project hosted at `https://<username>.github.io/<repo-name>/`, the browser sends the **`Origin`** header **without the repository path**:

```text
https://<username>.github.io
```

Set `ALLOWED_ORIGIN` to that exact scheme + hostname (no trailing slash, no repo path).

## Option A — Deploy via Cloudflare Dashboard (No CLI Needed, Free Tier)

1. Log in to Cloudflare Dashboard → **Workers & Pages** → **Create** → **Create Worker**.
2. Name it `aquifer-ai-proxy` and click **Deploy**.
3. Click **Edit code**, replace the template with `worker/src/index.js`, and click **Deploy**.
4. Open **Settings → Variables and Secrets**:
   - Add **Text** variable `N8N_BASE_URL` = `https://mohammadrehanh.app.n8n.cloud/webhook/aquifer/api/`
   - Add **Text** variable `N8N_AUTH_HEADER` = `X-AQUIFER-API-KEY`
   - Add **Text** variable `ALLOWED_ORIGIN` = `https://<your-github-username>.github.io`
   - Add **Secret** `N8N_AUTH_SECRET` = *(your API key value — encrypted, never paste in chat/GitHub)*
5. Click **Save and deploy**.

## Option B — Deploy via Wrangler CLI

From inside the `worker/` directory:

```bash
cd worker
# 1. Confirm ALLOWED_ORIGIN in wrangler.toml first!
npx wrangler login
npx wrangler secret put N8N_AUTH_SECRET
npx wrangler deploy
```

## After Deployment (Manual Verification Checklist)

1. Confirm `GET https://<worker-url>/data/upload` returns `403`.
2. Confirm `GET https://<worker-url>/telephony/call` returns `403`.
3. Confirm `GET https://<worker-url>/unknown` returns `404`.
4. Confirm `OPTIONS https://<worker-url>/dashboard` with your exact `Origin` returns `204` and matching `Access-Control-Allow-Origin`.
5. Only **after** you intentionally publish the n8n workflows, test the 9 endpoints and set `VITE_API_BASE_URL` (the Worker URL) and `VITE_USE_LIVE_API=true` as **GitHub Actions repository variables**.
