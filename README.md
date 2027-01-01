# Health

Cloudflare Workers + static assets (no runtime dependencies).

- `/` — profile selection.
- `/yk` — daily report dashboard, Russian UI, date navigation, energy balance and weekly summary, Garmin metrics, weight/macros, notes, history.
- Supports importing JSON or the `report-data` JSON block from the earlier daily report HTML template, and exporting a JSON backup.

## Deployment

Connected Cloudflare Worker: `health`, production branch `main`.

Build command: leave blank (plain static HTML/CSS/JS).
Deploy command: `npx wrangler deploy`.
Root directory: repository root.
The Wrangler configuration requests the custom domain `health.kramarenko.info`.

## Data and privacy

This repository contains no personal health records. Records are stored in the local browser, not uploaded to a server or synced between devices. Use the export/import buttons to back up or move records. The browser's storage can be cleared by the user or browser. Imported files are parsed locally. The site is marked noindex, which does not constitute authentication.

Before adding shared server-side health records, put the repository and data API behind appropriate access controls (such as Cloudflare Access plus authenticated storage); do not commit private health data to a public repository.

Closed days contribute to the weekly balance; missing and preliminary days are excluded, not treated as zero. Imported original weekly totals are identified when local per-day history is incomplete.
