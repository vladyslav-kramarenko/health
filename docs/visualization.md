# Visualization-only dashboard iteration

Existing normalized rows and access policies are unchanged. The view adds 30/90-day windows, equal-length previous calendar-period comparison, a trailing seven-day weight mean (at least three recorded calendar-day observations), a selectable metric chart, coverage, paired energy averages, and table column groups. Data is not imputed: null remains unknown; the previous period may have different coverage, displayed explicitly. Current-week coverage excludes future dates. The original weight and historical calculated series, existing summaries, day dialog, print and sample mode remain available.

## Optional cycling visualization contract (future data layer)

The browser consumes an optional top-level `cycling` object from the existing authorized profile report response. It must not fetch a second external service or workbook directly. Only the YK UI exposes this section. If the object or array is absent, no personal cycling numbers are shown. Illustrative values belong to the explicitly labeled demo only.

```js
cycling: {
  coverageStart: 'YYYY-MM-DD', // optional completeness context; not a claim of full history
  coverageEnd: 'YYYY-MM-DD',
  rides: [{
    date: 'YYYY-MM-DD',
    distanceKm: null,           // nonnegative number or null
    durationMinutes: null,
    elevationGainM: null,
    averageHr: null
  }]
}
```

The data layer should return one row per bike ride, classify by verified recorded activity type, deduplicate independently imported device records before returning rows, preserve missing fields, and enforce the existing profile access rules. It must not infer distance from duration or merge duplicate Apple and Garmin workouts. No raw routes/GPS coordinates required. The annual goal is a configurable visual reference (temporary browser-session state; no data write/persistence) and the section tracks recorded distance only. Yearly totals and monthly bars remain unknown if no distance observations exist. Elevation and time are separate metrics, not a fitness score or advice.

## Verification

`npm test` runs adapter/auth and pure presentation helper tests. Manual browser validation (desktop, mobile, dark mode; real authorized data separately; missing payload; API error; demo; table groups and dialog; print) is required before production. No production release, access change, external data access or source-data changes are part of this iteration.
