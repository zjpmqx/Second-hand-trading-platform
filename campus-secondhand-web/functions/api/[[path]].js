// Cloudflare Pages Function
// Proxy every /api/* request to the backend tunnel.
//
// Why this file exists:
//   Static assets (HTML/JS/CSS/images) are served by Cloudflare Pages directly
//   from the edge (no tunnel). Only these dynamic API calls still need to reach
//   the backend, which lives behind the Cloudflare tunnel at BACKEND_URL.
//   The function runs on CF's edge near the visitor, so the round trip is
//   CF-edge -> tunnel -> backend instead of visitor -> far-away-edge -> tunnel.
//
// Set BACKEND_URL in the Pages project settings (Production + Preview) or in
// wrangler.toml [vars]. Defaults to the existing tunnel public hostname.

export async function onRequest(context) {
  const { request, env } = context
  const backend = (env && env.BACKEND_URL) || 'https://www.zjpnb.dpdns.org'

  const url = new URL(request.url)
  const sub = url.pathname.replace(/^\/api\/?/, '')
  const targetUrl = `${backend}/api/${sub}${url.search}`

  // Forward all original headers, but drop Host so it reflects the target origin.
  const headers = new Headers(request.headers)
  headers.delete('host')

  const init = {
    method: request.method,
    headers,
  }

  // GET/HEAD must not carry a body; stream the rest (uploads) directly.
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body
  }

  const resp = await fetch(targetUrl, init)

  // Same-origin response: auth cookie + CORS all work without extra headers.
  // Return the backend response as-is (status, headers, body all forwarded).
  return resp
}
