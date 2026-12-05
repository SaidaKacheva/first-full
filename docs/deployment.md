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
