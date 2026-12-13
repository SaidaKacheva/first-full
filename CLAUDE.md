# Project rules

Fullstack TypeScript monorepo: **Next.js (React) web app** + **Express API** + **PostgreSQL**.
The web app will later be wrapped into native iOS/Android apps and rendered in a **WebView**, so every
UI change must respect the [WebView compatibility](#webview-compatibility) rules.

## Stack

| Area     | Tools                                                                                  |
| -------- | -------------------------------------------------------------------------------------- |
| Runtime  | Node.js 24 (`.nvmrc`, >= 24.15), Yarn 1 workspaces                                     |
| Language | TypeScript 6 (strict)                                                                  |
| Backend  | Express 5, Prisma 7 (`@prisma/adapter-pg`), zod, pino, helmet                          |
| Frontend | Next.js 16 (App Router, Turbopack), React 19, SCSS modules, clsx                       |
| Database | PostgreSQL 17 via docker-compose (`postgres` dev :5432, `postgres-test` tmpfs :5433)   |
| Tests    | Vitest, React Testing Library, Supertest, Playwright                                   |
| Quality  | ESLint 10 (flat config, typescript-eslint type-checked), Prettier, Husky + lint-staged |

## Repository layout

```
apps/api/           Express API
  prisma/           schema.prisma + migrations
  src/app.ts        createApp(): Express app without listen (used by tests)
  src/server.ts     process entry: env, Prisma, listen, graceful shutdown
  src/modules/<feature>/   <feature>.router.ts -> .service.ts -> .repository.ts (+ colocated *.test.ts)
  tests/integration/       Supertest against the real test database
apps/web/           Next.js app
  src/app/          routes, layout, global styles
  src/components/   UI components (see "Components and styles")
  src/lib/api/      typed fetch client; all requests go to same-origin /api/*
  src/lib/platform/ native WebView shell detection and bridge
  src/styles/       SCSS variables and mixins only (no classes)
  e2e/              Playwright specs
packages/shared/    zod schemas + inferred types shared by api and web (DTOs, error codes)
docs/deployment.md  production environment requirements (reverse proxy, required variables)
docs/webview/       notes for the future iOS/Android shells (see "WebView compatibility")
```

## Commands

Run from the repository root. Copy `.env.example` to `.env` first.

```bash
yarn install            # install all workspaces
yarn db:up              # start dev + test PostgreSQL (Docker)
yarn db:migrate         # create/apply migrations on the dev database (prisma migrate dev)
yarn dev                # shared (watch) + api :4000 + web :3000
yarn lint               # ESLint, zero warnings allowed
yarn format             # Prettier write; `yarn format:check` to verify
yarn typecheck          # tsc in every workspace
yarn test               # unit tests (no database needed)
yarn test:integration   # API integration tests (needs `yarn db:up`)
yarn test:e2e           # Playwright on desktop Chromium, iPhone WebKit, Pixel Chromium (needs `yarn db:up`)
yarn build              # production build of shared, api and web
```

## Definition of done

A change is done only when all of these pass: `yarn lint`, `yarn format:check`, `yarn typecheck`,
`yarn test`, `yarn test:integration`, `yarn test:e2e` and `yarn build`.
New behavior ships with tests; bug fixes start with a failing test that reproduces the bug.

## General code style

- Write all code, comments, identifiers, commit messages and docs in **English**. All user-facing text
  (UI labels, validation and error messages, emails) is English too.
- Comments explain **why**, not what. Do not leave commented-out code or TODOs without context.
- TypeScript is strict. No `any`, no `@ts-ignore`; use `unknown` + narrowing. Avoid non-null `!`.
- Prefer named exports. Default exports only where a framework requires them (Next.js pages/layouts, config files).
- Use `import type` / inline `type` imports for types (enforced by ESLint).
- Naming: `camelCase` for variables/functions, `PascalCase` for types/components/classes,
  `UPPER_SNAKE_CASE` for module-level constants.
- Enum-like values: an `as const` object in `UPPER_SNAKE_CASE` plus a derived `PascalCase` type:
  ```ts
  export const LOAD_STATUS = { Loading: 'loading', Ready: 'ready' } as const;
  export type LoadStatus = (typeof LOAD_STATUS)[keyof typeof LOAD_STATUS];
  ```
  Do not use TypeScript `enum`.
- Small, single-purpose functions; early returns over nested conditionals.
- Never commit secrets. Configuration comes from environment variables, validated at startup.
- Do not edit generated files (`apps/api/src/generated/`, `next-env.d.ts`) or lock files by hand.

## Shared contracts (`packages/shared`)

- Every request/response shape exchanged between api and web is a zod schema in `packages/shared`;
  types are inferred with `z.infer`. Never duplicate these types in api or web.
- Error responses always have the shape `{ error: { code, message, details? } }` with `code` from `ERROR_CODE`.

## Backend (`apps/api`)

- Layering: **router** (HTTP: parse input with zod, pick status code) -> **service** (business rules,
  throws `HttpError`) -> **repository** (Prisma only). Routers never touch Prisma; services never touch `req`/`res`.
- Services and the app receive dependencies as arguments (`createCoursesService(repository)`,
  `createApp({ logger, coursesService })`) so they can be tested without a database.
- Validate every input (`body`, `params`, `query`) with the shared zod schemas. Express 5 forwards
  async errors, so handlers do not need try/catch; `errorHandler` maps errors to responses.
- Never leak internal errors: unexpected errors return a generic 500 and are logged with pino.
- Use the logger (`req.log` / injected `logger`), never `console.*`.
- All API routes live under `/api`.

## Database

- Schema changes only through Prisma migrations: edit `prisma/schema.prisma`, run `yarn db:migrate`,
  commit the generated migration. Never edit an applied migration.
- Tables and columns use `snake_case` via `@@map` / `@map`; Prisma models use `PascalCase`/`camelCase`.
- Integration and E2E tests use only the `postgres-test` database (`TEST_DATABASE_URL`).

## Frontend (`apps/web`)

- Server Components by default; add `'use client'` only to components that need state, effects or browser APIs.
- Data goes through `src/lib/api` (typed, validated with shared schemas). Do not call `fetch` from components.
- Use `@/` imports for `src/`; relative imports only inside the same component folder.
- Accessibility: semantic elements, labels for every control, `role="alert"` for errors,
  tap targets >= 44px (`$tap-target-min`).
- Always handle loading, empty, error and offline states.
- Autofill: every input gets the `autocomplete` token that matches what the user types there — an
  email field is always `autocomplete="email"` (add `webauthn` on sign-in for passkeys), never
  `username`; new passwords use `new-password`, existing ones `current-password`. Do not change a
  field's token to help password managers if it changes what the browser fills in. Check every
  `autocomplete` change in a real browser before calling it done.

### Components and styles

- One component per file. A component with styles gets its own folder:
  `ComponentName/ComponentName.tsx` + `ComponentName/ComponentName.module.scss`.
- Child components live in `ComponentName/components/`; component-specific hooks and helpers live in
  `ComponentName/common/` (one hook per `useHookName.ts`, helpers may share `helpers.ts`).
- Styles are SCSS modules owned by a single component; no shared class files. Shared design tokens
  and mixins come from `src/styles/_variables.scss` and `src/styles/_mixins.scss`.
- Use `clsx` for conditional class names. No inline styles except for truly dynamic values.
- Icons come from `lucide-react`. Icon-only buttons show just the icon: no border and no background,
  a tap target of at least `$tap-target-min`, and an `aria-label` naming the action (the icon itself is
  `aria-hidden`).

## WebView compatibility

The production app is loaded by remote URL inside iOS WKWebView (iOS 16+) and Android System WebView
(Android 10+, see `apps/web/.browserslistrc`).

The native shells do not exist yet. Until they do:

- Do not build shell-specific work (new native bridge messages, WebView-only flows, native fallbacks)
  unless explicitly asked. Every feature must still respect the constraints below so the shells can
  wrap it later without a rewrite.
- Whenever a decision has a caveat that the future shells will need to handle (native entitlements,
  `.well-known` files, WebView settings, a browser feature WebViews lack, a needed bridge call), record it
  in `docs/webview/<topic>.md` and list the file in `docs/webview/README.md`. Write what the shell must do,
  why, and which web code depends on it.

Treat these as hard rules:

- **Viewport and layout:** keep `viewport-fit=cover` in `layout.tsx`; pad edge-to-edge screens with the
  `safe-area-padding` mixin; use `dvh` (`full-viewport-height` mixin) instead of bare `100vh`;
  inputs must have `font-size >= 16px` (iOS zooms otherwise).
- **Same origin only:** the browser calls `/api/*`, which Next.js rewrites to Express. Never call the API
  host directly from the client and never rely on third-party cookies. Future auth uses HttpOnly,
  `Secure`, `SameSite=Lax` cookies.
- **Forbidden APIs** (enforced by ESLint where possible): `alert`/`confirm`/`prompt` (build in-app dialogs),
  `window.open` and `target="_blank"` (use `openExternalUrl()` from `@/lib/platform/platform`),
  `<a download>` file downloads, service workers / PWA features, and `localStorage` as the only source of
  truth (the OS may clear it).
- **Native features** (sharing, external links, push, camera, etc.) go through `src/lib/platform`, which
  detects the shell via the `FullNativeApp` User-Agent marker and talks to the native bridge, with a web fallback.
- **Navigation:** use the Next.js router and real URLs so the Android back button and deep links work.
  Do not build in-page navigation that bypasses history.
- **Network:** assume flaky mobile connections: every request can fail with `NetworkError`; show a retry state.
- Verify layout changes in Playwright's `mobile-safari` and `mobile-chrome` projects, not only desktop.

## Testing

- Unit tests (`*.test.ts(x)`) sit next to the code they test and must not need a database or network.
- API: service tests mock the repository; HTTP tests use Supertest against `createApp` with a mocked service;
  integration tests in `apps/api/tests/integration` hit the real test database.
- Web: React Testing Library — query by role/label/text as a user would, interact with `user-event`,
  mock the `src/lib/api` modules rather than `fetch` in component tests.
- E2E (`apps/web/e2e`) covers critical user flows end to end and runs on desktop and mobile projects.
- Tests are deterministic and independent: no shared mutable state, no reliance on execution order,
  no arbitrary sleeps. Never commit `.only`.

## Git

- This project does not use Jira: no ticket IDs in branches or commits, no Jira labels or transitions.
- Branch from `main`; never commit directly to it. Name branches `<type>/<short-name>`, where `<type>` is
  `feature`, `bugfix` or `hotfix` and `<short-name>` is a short kebab-case summary of the change
  (e.g. `feature/auth`, `bugfix/todo-order`). Agent artifacts for the change go to `.ai/<short-name>/`.
- Small, atomic commits with imperative messages. Never commit without being asked to.
- The pre-commit hook runs ESLint and Prettier on staged files; do not bypass it with `--no-verify`.
