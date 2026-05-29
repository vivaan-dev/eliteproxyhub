# EliteProxyHub

Cloudflare Worker app for a protected proxy directory. The website and API run on Cloudflare, while GitHub Actions can run the heavier proxy update and validation job.

## What it does

- Serves proxy data from Cloudflare KV through a protected Worker UI/API.
- Supports GitHub Actions as the proxy fetcher and validator.
- Pulls HTTP, HTTPS, SOCKS4, and SOCKS5 candidates from a broad public-source catalog.
- Adds API and GitHub mirror feeds as extra inventory and keeps verified imports even when a source drops them.
- Automatically rechecks verified proxies, promotes newly working candidates, and demotes failed or stale proxies.
- Deduplicates, validates, and scores proxies into `best`, `normal`, `average`, `pending`, and `worst`.
- Serves a protected paginated UI and API.
- Blocks obvious scraper user agents, applies KV-backed rate limits, and keeps bulk export admin-only.

## Deploy

```powershell
cd eliteproxyhub
npx wrangler kv namespace create ELITE_PROXY_KV
```

Copy the returned namespace id into `wrangler.toml`, then:

```powershell
npx wrangler deploy
```

Optional admin endpoints:

```powershell
"your-long-random-token" | npx wrangler secret put ADMIN_TOKEN
```

Manual refresh:

```powershell
curl -X POST "https://eliteproxyhub.<your-subdomain>.workers.dev/api/refresh" -H "Authorization: Bearer your-long-random-token"
```

## GitHub Actions updater

Add this repository secret in GitHub:

```text
ELITEPROXYHUB_ADMIN_TOKEN=your-worker-admin-token
```

The workflow at `.github/workflows/update-proxies.yml` runs every 30 minutes and can also be started manually from the Actions tab. It runs:

```powershell
npm run update-proxies
```

The updater fetches proxy sources, validates a controlled batch, builds a ready-to-serve store, and uploads it to:

```text
/api/import-store
```

The Worker trims oversized imports to stay inside Cloudflare KV object limits, so the live pool grows as large as the free KV storage format safely allows without breaking future automated runs.

`ENABLE_WORKER_REFRESH` is set to `false` by default so Cloudflare does not spend CPU doing heavy proxy testing. The Worker remains the frontend/API/cache layer.
