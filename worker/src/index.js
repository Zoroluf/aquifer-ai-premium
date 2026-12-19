/**
 * AQUIFER AI — Secure Cloudflare Worker API Proxy (Free Tier compatible)
 *
 * Strictly proxies ONLY the 9 approved read/write endpoints to n8n while
 * keeping N8N_AUTH_SECRET completely off the browser, GitHub, and .env files.
 *
 * Required Worker variables (plain text):
 *   N8N_BASE_URL     = "https://mohammadrehanh.app.n8n.cloud/webhook/aquifer/api/"
 *   N8N_AUTH_HEADER  = "X-AQUIFER-API-KEY"
 *   ALLOWED_ORIGIN   = "https://<your-github-username>.github.io"
 *
 * Required Worker secret (encrypted in Cloudflare):
 *   N8N_AUTH_SECRET  = <your-api-key-value>
 *
 * IMPORTANT: For GitHub Pages, the browser Origin header is ONLY
 * "https://<username>.github.io" (scheme + host, NO repository path).
 */

const ALLOWED_ROUTES = {
  '/dashboard': 'GET',
  '/forecast': 'GET',
  '/simulate': 'POST',
  '/contamination': 'GET',
  '/map': 'GET',
  '/chat': 'POST',
  '/voice': 'POST',
  '/report': 'GET',
  '/alerts': 'GET',
};

const DEFAULT_TIMEOUT_MS = 12_000;
const AI_TIMEOUT_MS = 30_000;
const MAX_BODY_BYTES = 100_000; // 100 KB guardrail against oversized POST payloads

function normalizePath(pathname) {
  // Collapse repeated slashes and strip trailing slash (except root)
  const cleaned = pathname.replace(/\/+/g, '/');
  return cleaned.length > 1 && cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned;
}

function isExplicitlyBlocked(path) {
  const lower = path.toLowerCase();
  if (lower === '/data/upload' || lower.startsWith('/data/upload/')) return true;
  if (lower === '/telephony' || lower.startsWith('/telephony/')) return true;
  return false;
}

function getCorsHeaders(allowedOrigin, requestOrigin) {
  if (!allowedOrigin || !requestOrigin || requestOrigin !== allowedOrigin) {
    return { Vary: 'Origin' };
  }
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(body, status, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function isConfiguredOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  if (origin.includes('REPLACE_WITH_')) return false;
  try {
    const u = new URL(origin);
    // Reject trailing path/query; Origin must be exact scheme://host[:port]
    return u.origin === origin && (u.protocol === 'https:' || u.protocol === 'http:');
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const allowedOrigin = (env.ALLOWED_ORIGIN || '').trim();
    const requestOrigin = request.headers.get('Origin') || '';

    // 1. Fail closed if Worker environment is not configured yet
    if (
      !env.N8N_BASE_URL ||
      !env.N8N_AUTH_HEADER ||
      !env.N8N_AUTH_SECRET ||
      !isConfiguredOrigin(allowedOrigin)
    ) {
      return jsonResponse(
        {
          error:
            'Proxy configuration incomplete. Set N8N_BASE_URL, N8N_AUTH_HEADER, N8N_AUTH_SECRET, and a valid exact ALLOWED_ORIGIN in Cloudflare.',
        },
        500,
      );
    }

    const corsHeaders = getCorsHeaders(allowedOrigin, requestOrigin);

    // 2. Enforce exact Origin match whenever an Origin header is present
    if (requestOrigin && requestOrigin !== allowedOrigin) {
      return jsonResponse(
        { error: 'Origin not permitted by proxy CORS policy.' },
        403,
        { Vary: 'Origin' },
      );
    }

    const url = new URL(request.url);
    const path = normalizePath(url.pathname);

    // 3. Explicitly block /data/upload and all /telephony routes (even for OPTIONS)
    if (isExplicitlyBlocked(path)) {
      return jsonResponse(
        { error: 'This endpoint is permanently blocked by the proxy.' },
        403,
        corsHeaders,
      );
    }

    // 4. Reject unlisted routes
    const requiredMethod = Object.prototype.hasOwnProperty.call(ALLOWED_ROUTES, path)
      ? ALLOWED_ROUTES[path]
      : null;

    if (!requiredMethod) {
      return jsonResponse({ error: `Route not allowed: ${path}` }, 404, corsHeaders);
    }

    // 5. Handle CORS preflight OPTIONS requests
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...corsHeaders,
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    // 6. Enforce exact HTTP method per endpoint
    if (request.method !== requiredMethod) {
      return jsonResponse(
        { error: `Method ${request.method} not allowed for ${path}. Expected ${requiredMethod}.` },
        405,
        { ...corsHeaders, Allow: `${requiredMethod}, OPTIONS` },
      );
    }

    // 7. Build upstream URL preserving query parameters verbatim
    const base = env.N8N_BASE_URL.endsWith('/') ? env.N8N_BASE_URL : `${env.N8N_BASE_URL}/`;
    const upstreamPath = path.replace(/^\/+/, '');
    const upstreamUrl = `${base}${upstreamPath}${url.search}`;

    // 8. Build upstream headers (never forward caller's auth header)
    const upstreamHeaders = new Headers();
    upstreamHeaders.set('Accept', 'application/json');
    upstreamHeaders.set(env.N8N_AUTH_HEADER, env.N8N_AUTH_SECRET);

    let bodyToSend;
    if (requiredMethod === 'POST') {
      const contentType = request.headers.get('Content-Type') || 'application/json';
      const rawBody = await request.text();
      if (rawBody.length > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Request payload too large.' }, 413, corsHeaders);
      }
      upstreamHeaders.set('Content-Type', contentType);
      bodyToSend = rawBody;
    }

    // 9. Forward request with appropriate timeout (30s for AI endpoints, 12s otherwise)
    const timeoutMs = path === '/chat' || path === '/voice' ? AI_TIMEOUT_MS : DEFAULT_TIMEOUT_MS;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const upstreamRes = await fetch(upstreamUrl, {
        method: requiredMethod,
        headers: upstreamHeaders,
        body: bodyToSend,
        signal: controller.signal,
      });

      const responseText = await upstreamRes.text();
      const upstreamContentType =
        upstreamRes.headers.get('Content-Type') || 'application/json; charset=utf-8';

      // Return exact upstream status & body without fabricating success responses
      return new Response(responseText, {
        status: upstreamRes.status,
        headers: {
          ...corsHeaders,
          'Content-Type': upstreamContentType,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return jsonResponse(
          { error: `Upstream request timed out after ${Math.round(timeoutMs / 1000)}s.` },
          504,
          corsHeaders,
        );
      }
      return jsonResponse(
        { error: 'Unable to reach upstream backend.' },
        502,
        corsHeaders,
      );
    } finally {
      clearTimeout(timer);
    }
  },
};
