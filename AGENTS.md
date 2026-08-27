<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Base44 dev environment

- **Stack**: TanStack Start (SSR) + Vite 8 + React 19, managed with Bun. Lovable-generated.
- **Run**: `docker compose -f docker-compose.base44.yml up -d` — single `web` service on
  `oven/bun:1`, bind-mounts the repo, runs `bun install && bun run dev` (Vite dev server with
  live reload). Web entry point is host port 3000.
- **Config**: `vite.config.ts` pins `host: true`, `port: 3000`, `allowedHosts: true` so the
  preview's external hostname is accepted. Do not remove these.
- **Supabase**: publishable/anon key is committed in `.env.base44-defaults` (safe, public).
  `SUPABASE_SERVICE_ROLE_KEY` is a placeholder there and only needed for server-side admin
  operations — provide the real one via the Base44 secrets dashboard if needed; the app boots
  and renders without it.
- **Env precedence**: `.env.base44-defaults` (placeholders) → `/run/base44/app.env` (platform
  secrets, always wins). Never put user-supplied keys under compose `environment:`.
- **Verify**: `curl -sf -H "Host: external-preview.example.com" http://localhost:3000/`
  must return the SSR HTML (title "Cockpit Financeiro | BPO Flow"). Dev assets
  (`/@id/virtual:tanstack-start-dev-client-entry`, `/src/styles.css`) must also return 200.
