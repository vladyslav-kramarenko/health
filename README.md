# Health reports

One read-only dashboard based on the earlier ChatGPT Sites weekly weight report, redesigned for mobile and desktop. YK and VK have separate source adapters and a shared Google Workspace domain access rule. Google Sheets is the authoritative data store; this repository contains **no personal health records, sheet IDs, account credentials, or historical snapshots**.

## Routes

- `/` — profile selection
- `/yk` — YK report (Garmin, nutrition, weight, recovery)
- `/vk` — VK report (Daily Activity, RENPHO/Weight, Sleep Nights, Workouts)
- `/api/v1/{profile}/report` — protected, normalized report data, read-only

The dashboard opens to the current calendar day in Vancouver. Day / week (Monday–Sunday) / month / rolling 30 days or custom date range / year / all-history tabs share one sticky date navigator, positioned beneath the header even when scrolling through charts or history: arrows move by the selected calendar unit, date selection jumps directly, and the current-period button returns to today. All-history displays both endpoint years and inclusive calendar coverage (including gaps). The rolling 30-day tab initially covers today and the previous 29 days; editable start/end dates change every report section, arrows shift by the interval length, and the reset button restores the last 30 days. History tables link to the standalone daily view. Period summaries, actual/estimated weight chart, 7/14/30-day zoom, energy chart, print/PDF, and honest missing/estimated labels remain available.

The weekly checkpoint route and progress ring show days with observed data, not weight loss, calorie deficits, or exercise intensity. The optional weekly observation goal (3/5/7 days) simply displays the current week’s coverage. The workout journal reads individual Activities (YK) and Workouts (VK), counts each distinct source record once, and filters all recorded types within the shared calendar period. Cycling is prioritised in YK, running and elliptical in VK; treadmill and rowing are classified when explicitly recorded, not inferred from generic running or indoor status. Weekly checkpoints and history dates display an icon per distinct recorded sport; repeat workouts of the same sport share an icon with the session count in the accessible label. Click a day to see its individual sessions. The latest-workout button and each workout row open an accessible detail dialog without changing the selected period; a separate action opens its daily report. Details show only recorded metrics (local start, duration, distance, calories, heart rates, elevation, indoor flag) and preserve the original activity name where available. Missing data is not invented, source record IDs remain server-side, and older daily cycling aggregates are explicitly labelled as summaries rather than individual workouts. YK uses a muted wine/dusty-rose accent and VK uses a complementary steel-blue accent in the same interface elements. Both retain the shared sage palette for data and status indicators. Russian (default), English and Ukrainian are supported by a shared interface translator. Language changes preserve the selected report period, localize dates and numbers, and keep original source notes intact. Only the language, theme and weekly observation goal are saved in browser preferences, never health data. The old HTML local-data editor is intentionally replaced by read-only Google Sheets integration. If the API is not configured, a clearly labeled sample-data mode may be selected. No health data is persisted in the browser. Reports automatically fetch current records on every page load; retry is offered only after a connection error or in demo mode.

## Analytics and interpretation

For multi-day finite selections, comparison uses the immediately preceding equal-length calendar interval, shows both date ranges, and reports recorded-value coverage. Numeric differences are neutral rather than performance scores. Recovery includes available sleep, HRV, resting heart rate, sleep score, Body Battery, stress and sauna records; Every recovery card shows its preceding equal-length period value, neutral difference and coverage; whole-history view does not invent a preceding period. Days with records but no logged workout are not assumed to be confirmed rest days.

The workout journal shows distribution by actual workout count, sport-specific distance, weighted average pace/speed from sessions with both recorded duration and distance, average recorded session heart rate and elevation coverage; session trends and detail dialogs remain available. The activity calendar displays the month in focus, with recorded sport icons and day-report navigation. The weight chart adds a trailing seven-calendar-day arithmetic mean on measured dates with at least two actual measurements, preserves the original calculated historical model, and makes that model optional (hidden when unavailable). Nutrition tabs show intake/expenditure, signed energy balance, and protein; daily/weekly charts use independent denominators and exclude preliminary balances. No metric suggests a deficit or exercise target. Mobile date controls collapse beneath the sticky header and can be expanded without changing the selected period. All changes are presentation-only, retaining Sheets as the authoritative store and read-only access.

## Visual experience

Profile-specific surface gradients, compact section shortcuts, and factual sparklines create visual hierarchy without new personal data or scoring. Daily cards compare every displayed metric with the immediately preceding calendar day; missing values are not zero, estimates retain their approximate status, and incomplete daily totals have no full-day delta. Only the weekly-goal ring fills smoothly on viewport entry or a changed goal; the effect respects the operating system’s reduced-motion preference. Other elements and charts render immediately. Footer navigation uses profile-specific accents and links to visible sections, profile switching, and the top of the dashboard. Workout details use a mobile bottom sheet and a centred desktop dialog.

## Deployment

Cloudflare Worker: `health`, production branch `main`, custom domain `health.kramarenko.info`. There is no frontend build dependency. Set build command to blank or `npm test`; deploy command `npx wrangler deploy`. Tests run locally with `npm test`.

### 1. Configure access first

Protect the entire Worker (production AND previews) using Cloudflare Zero Trust Access. Allow authenticated Google Workspace identities from the exact organization domain `kramarenko.group`, not public or bypass policies. Select the Google Workspace identity provider. All authorized organization members can see both profiles. Keep workers.dev and public preview URLs disabled. If the dashboard custom domain has a typo, use `health.kramarenko.info`.

The non-secret Access team domain, application audience tag and exact Workspace email domain are configured in `wrangler.jsonc`. These are public application identifiers, not authentication credentials. If the Cloudflare Access application is replaced, update its audience there.

Set the following runtime secrets in Cloudflare Settings (never commit their values):
- `YK_SHEET_ID`, `VK_SHEET_ID` — the actual source spreadsheet IDs, supplied privately
- `GOOGLE_SERVICE_ACCOUNT` — one JSON Google service account credential, as a **secret**, with Viewer access to both specific reporting workbooks only
- Optional `YK_REPORT_START`, `VK_REPORT_START` — ISO dates to restrict the analytical history per profile

Use a Google Cloud project with Sheets API enabled. Create one service account (e.g. `health-reader`) and grant it **Viewer** access to exactly the two intended Google Sheets. No project-level IAM roles, Drive folder sharing, or domain-wide delegation are required. This reduces configuration and rotation to a single secret but a leaked credential could read both workbooks, so restrict its scope and rotate it promptly if exposed. Both profiles share the exact organization-domain rule; anonymous requests, other domains and subdomains are rejected. When a workbook contains information outside the reporting scope, a separate private reporting-only workbook with the matching headers and restricted Viewer access is stronger isolation; the current adapter intentionally reads only specified ranges, but Google file-level Viewer permissions cover the workbook.

The API refuses access when configuration, a verified Access JWT, or the exact email-domain configuration is missing; it never uses a browser-supplied spreadsheet ID. It fetches Google data server-side using the Sheets read-only scope. Every API response is no-store. Static assets contain no personal values, credentials or spreadsheet IDs. Do not store data in logs, preview fixtures, or a public Git repo.

### 2. Data contract

The YK adapter maps current header names from Daily, Nutrition - Daily, Nutrition - Foods, Nutrition - Audit, Weight, Weight - Chat Archive, Sleep, HRV, Activities, Sauna, and Apple Daily. The VK adapter maps Daily Activity, Weight, RENPHO Daily, Sleep Nights and Workouts. A VK nutrition source can be added when one is identified; no protein, food, or energy balance is fabricated.

Dates are interpreted as calendar dates in America/Vancouver. VK sleep nights are assigned to the next (wake) day. RENPHO's selected daily weight takes priority over other weight measurements. YK Weight uses the first listed measurement and the archive as fallback. Garmin total and nutrition-reported expenditure are not summed. Old Apple incomplete totals are clearly labeled and excluded from the balance. Historical values reconstructed from an explicitly recorded balance are flagged. Unknown day-closing status is "recorded", never assumed closed; current preliminary days do not count in period balance. Macros with incomplete itemization are marked approximate. The historical weight arithmetic matches the original diary convention: find the start of nutrition/energy-balance logging, use the first actual weight on or after that date as the baseline, and include that day’s recorded balance. The all-history comparison chart starts at that baseline; earlier measurements remain available via calendar-period reports and the history table. No private baseline date, weight or balance is hard-coded; missing/open days have no calculated point. If the baseline measurement or energy history is missing, the calculated line is unavailable. It remains an arithmetic illustration, not a goal or body-composition prediction.

For an authorized profile, the API returns normalized rows with missing fields as null, a source map per value, explicit status, estimated fields and data quality notes. The front end calculates period summaries and historical visualizations. It cannot edit source rows. Corrections remain in the Google Sheet (including ChatGPT's existing write workflow).

### 3. Verification

Run unit tests locally; required integration checks in production after configuring credentials:
- verify each profile loads exactly its own sources;
- compare daily totals, baseline, and quality flags with the original report;
- confirm unauthorized access to both profiles is rejected, including direct API URLs;
- confirm updates to Sheets appear on the next page load without redeploy.
