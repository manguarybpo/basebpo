# AgroBPO Flow (AgroFlow Pro)

BPO financeiro / gestão agro SaaS. Frontend TanStack Start (SSR via Nitro) +
Vite + React 19 + TypeScript + Tailwind v4 + shadcn/ui. Backend: Supabase
(Postgres, Auth, RLS, Storage).

## Running in Base44

```sh
docker compose -f docker-compose.base44.yml up -d
```

- Service `web` uses `oven/bun:1`, bind-mounts the repo, runs `bun install` then
  `vite dev` (TanStack Start dev server with live reload) on `0.0.0.0:3000`.
- `node_modules` lives in a named volume so the bind mount doesn't shadow it.
- Preview entry point: http://localhost:3000/ (host port 3000).

## Environment / Supabase

- Supabase **publishable** (anon) keys + URL + project id ship in the committed
  `.env` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_*` mirrors). These are
  public client keys; the app boots and renders with them.
- `SUPABASE_SERVICE_ROLE_KEY` is **not** in the repo. Server-side admin operations
  (`src/integrations/supabase/client.server.ts`, the `supabaseAdmin` proxy) will
  throw until it is provided. Provide it via the Base44 secrets dashboard if admin
  server functions are needed.
- `vite.config.ts` sets `server.host: true` + `allowedHosts: true` so the preview
  proxy hostname is accepted.

## Notes

- `bunfig.toml` enforces a 24h supply-chain guard (`minimumReleaseAge`); the
  Lovable packages are excluded. `bun install` respects `bun.lock`.
- The Lovable vite-tanstack-config bundles Nitro, TanStack Start, React, Tailwind
  and path aliases — do not re-add those plugins manually (see vite.config.ts).
- SSR error handling wraps the Nitro entry in `src/server.ts`.
