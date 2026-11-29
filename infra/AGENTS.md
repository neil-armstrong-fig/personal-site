# AGENTS.md — infra

Deploys the built Astro site. `src/Infrastructure.ts` declares the production Alchemy stage and its dedicated
Cloudflare state store. `BuildWebappWorker` reads `wrangler.json`, the same configuration used for local verification.
The Worker reads only the versioned `ASSETS` binding. It negotiates the homepage and missing assets for GET and HEAD.
Keep `not_found_handling` set to `none`. Cloudflare's built-in 404 handling can return HTML before the Worker sees
the request. The Worker loads the built 404 page through `ASSETS` for HTML clients.

- The Cloudflare dashboard owns the apex custom domain and the HTTPS and www redirects. See the root setup guide.
- Use `pnpm --filter @personal-site/infra stamp` after a clean release build to record its commit, then
  `pnpm --filter @personal-site/infra smoke:local` for the HTTP checks against local Workers Static Assets.
- `pnpm --filter @personal-site/infra provision` deploys the existing build and changes live infrastructure.
  Supply credentials through the environment. The deploy and DNS cutover are documented in the root setup guide.
- `PAGES_BASE_PATH=/personal-site pnpm --filter @personal-site/infra prepare:pages` copies the build to
  `infra/dist/pages` and scopes its browser-facing URLs to the GitHub Pages project path. CI gets the path from
  GitHub. The preview is marked `noindex` and keeps the production canonical URLs.
