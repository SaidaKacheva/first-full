# Deployment notes

Requirements the production environment must meet. The API refuses to start when a required
variable is missing (see `apps/api/src/config/env.ts`).

## Client IP for rate limiting (`TRUSTED_IP_HEADER`)

Sign-in, sign-up and password endpoints are rate limited per client IP. The browser talks to
Next.js, which proxies `/api/*` to Express. Next.js does not add the client IP to proxied requests,
and it passes through any `X-Forwarded-For` the client sends, so the API cannot trust that header.

The reverse proxy in front of Next.js (nginx, a load balancer, Cloudflare) must:

1. Put the client IP in one header, as a **single address** (not a comma-separated chain).
2. **Overwrite** any value the client sent in that header.

Then set `TRUSTED_IP_HEADER` to that header's name. Examples:

| Reverse proxy | Header             | Configuration                              |
| ------------- | ------------------ | ------------------------------------------ |
| nginx         | `x-real-ip`        | `proxy_set_header X-Real-IP $remote_addr;` |
| Cloudflare    | `cf-connecting-ip` | set by Cloudflare automatically            |

If the header is missing or misconfigured, every visitor shares one rate-limit bucket and one
attacker can block sign-in for everyone. In development and tests the variable is optional: all
local requests then share one bucket, which does not matter for a single developer.

## Security headers and Content-Security-Policy

Next.js sends the security headers itself: a per-request Content-Security-Policy with a nonce
(`apps/web/src/proxy.ts`) and static headers such as HSTS and `X-Frame-Options`
(`apps/web/next.config.ts`). The reverse proxy must:

- **Not cache HTML pages.** Every page carries a fresh nonce; a cached page reuses an old one, and a
  page served from cache to many users makes the nonce predictable. Static files under
  `/_next/static/` can be cached forever.
- **Not overwrite or add a second `Content-Security-Policy` header.** Browsers enforce every policy
  they receive, so a second one would block the Next.js scripts.
- **Serve the site over HTTPS only.** HSTS (`max-age` one year, subdomains included) is sent in
  production; make sure every subdomain supports HTTPS before going live.

## Security event logs

The API writes sign-ins (success and failure), sign-outs, password changes and resets, and role
changes to the regular pino log, with a `securityEvent` field (values in `SECURITY_EVENT`,
`apps/api/src/modules/auth/securityEvents.ts`). Failures are logged at `warn`. Keep these logs in the
log store long enough for incident investigation and alert on spikes of `sign_in_failed` or any
`role_changed`. Failed sign-ins and reset requests include the email that was typed, so treat the
log store as personal data.
