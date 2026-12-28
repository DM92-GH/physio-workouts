# Physio Workouts
Offline, installable web app. Plain HTML, CSS and JavaScript with no build step or server.

The code contains no personal data. Exercises are loaded on the phone from a private `physio-pack.json`. Never commit that file or a backup.

- `logic.js`: reading requests, choosing exercises, targets
- `app.js`: screens, storage and backup
- `sw.js`: offline copy. Bump `VERSION` whenever any app file changes.
- Tests: `node test.js <pack.json>` and `node e2e.js <pack.json>` (needs Playwright)
