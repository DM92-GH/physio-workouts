# Physio Workouts
Offline, installable web app. Plain HTML, CSS and JavaScript with no build step or server.

The code contains no personal data. Exercises are loaded on the phone from a private `physio-pack.json`. Never commit that file or a backup.

- `logic.js`: reading requests, choosing exercises, targets
- `app.js`: screens, storage and backup
- `sw.js`: offline copy. Bump `VERSION` whenever any app file changes.
- Tests: `node test.js <pack.json>` and `node e2e.js <pack.json>` (needs Playwright)

## Weekly plan links
A session is `date_time_place_minutes[_tags]`, for example `2027-01-04_2000_gym_45_quads.glutes`.

- `#week/<session>,<session>` replaces the unlogged sessions in the weeks it covers.
- `#session/<session>` opens one session, adding it if needed.
- Places: `home`, `gym`, `hotel` (room only, uses the travel equipment list), `run` (next session in the run plan).
- Area tags: `quads hamstrings glutes adductors calves shins ankles feet hips hip-flexors core side-core lower-back upper-back chest shoulders`. Type tags: `strength mobility plyometric isometric-hold balance warm-up`. Join with dots. No tags means a mix.

Everything after `#` stays on the phone and is never sent to the web host. Extra tests: `node e2e_plan.js <pack.json>`, `node e2e_notes.js <pack.json>` and `node e2e_swap.js <pack.json>`.
