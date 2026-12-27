# GLN Classroom Car Race — Racing Experience Upgrade (v3)

**Baseline:** Classroom Car Race v2 (the full ZIP previously provided in this chat).
**Scope:** Classroom Car Race only. Other website pages, classroom quizzes, keyboards, games, Firebase configuration, and vehicle images are preserved.

## New in v3

1. **Synchronized pre-race start signal:** a GET READY stage, 3 / 2 / 1 traffic-light countdown, and GO! The host sends a future race-start timestamp, and browsers use Firebase Realtime Database's `.info/serverTimeOffset` to estimate a common clock. This is best-effort synchronization; network latency and clock-estimate error can still create small differences.
2. **Scoring and input clock alignment:** the same server-adjusted clock is used for client typing guards, WPM/elapsed-time calculations, timestamps, teacher pause/resume, and race-end updates. If the offset is temporarily unavailable, the system falls back to local device time.
3. **Smooth car movement:** stable lane positions are retained; transitions and short overtaking accents have been improved.
4. **Overtake effects:** racers who move up the standings trigger a brief racing-lane accent and an optional banner. The live leaderboard remains separate from the fixed lanes.
5. **Sounds without audio files:** brief synthesized countdown beeps, GO cue, optional overtake cue, and short finish fanfare. Sound plays only when a browser allows Web Audio and sound is enabled. Teachers have a room-wide Sound button; students have a per-device mute. The race creation form's Sounds checkbox still sets the initial room-wide choice.
6. **Better student position display:** the player HUD includes current place out of total racers, alongside the existing timer, WPM, accuracy, and progress.
7. **Finish celebration:** winner announcement, short confetti burst, and podium animation. Identical Firebase snapshots do not duplicate celebrations or rebuild unchanged results.
8. **Accessibility and performance:** CSS-only animation and light Web Audio; `prefers-reduced-motion` disables movement effects; buttons remain accessible. No new downloaded assets or third-party dependencies.

## Patch files (7)

- `index.html` — loads the v3 CSS and JS with cache-busting version parameters.
- `race.js` — estimated server clock, start timestamp, time checks, race end timestamp.
- `race-features.js` — time alignment and removes earlier premature GO/finish tones; ambience respects room sound.
- `race-upgrade.js` — scoring and dashboard time alignment.
- `race-experience.css` — traffic lights, movement, overtakes, results celebration, accessibility and mobile styles (NEW).
- `race-experience.js` — countdown controller, sound controls, banners, HUD, finish celebration (NEW).
- `CLASSROOM-CAR-RACE-V3-README.md` — these instructions (NEW).

## Install

For an existing v2 website, **use the patch-only ZIP**. Extract it and upload its seven files to the GitHub repository root, overwriting matching files. GitHub cannot automatically unpack a ZIP: upload the extracted files.

For a clean full-site upload, use all three GitHub-friendly ZIP batches in sequence. Extract each batch and upload the files *at their original relative paths*. Never put a parent `Batch-01` folder inside the repository. In the website repository, `index.html`, `race.js`, and `race-experience.js` must be in the root next to each other.

GitHub Pages can cache files briefly after committing; reload with the browser's normal hard-refresh action if the old interface remains.

## Recommended classroom acceptance test

1. Host creates a room with Sounds checked; connect two real student Chromebooks.
2. Press Start. Verify that all devices show GET READY, then 3–2–1–GO close together. Verify students cannot type until GO.
3. Verify the cars keep fixed lanes as the leaderboard changes; overtakes show brief effects.
4. Pause for several seconds. Verify that typing stops, timer freezes and WPM excludes paused time. Resume.
5. Refresh a student tab while racing. Confirm progress restores in that same tab (same Firebase anonymous identity).
6. Try the teacher's Sound on/off control; confirm room-wide behavior. On a student, mute just that device.
7. Finish a race and verify the podium and downloadable result order match the leaderboard.
8. Test both reduced-motion accessibility and a lower-power Chromebook if available.

## Testing and known limits

- Passed JavaScript static syntax tests and browser simulations for countdown transitions, client clock offsets, stable lanes, overtaking, pause/resume and typing lock, winner display, same-tab refresh recovery, sound state, and Firebase-snapshot-safe celebration.
- **Live Firebase multi-Chromebook testing has not been performed in this environment.** Please complete the classroom acceptance test before depending on v3 for a live class.
- Browser audio may remain silent until a teacher/student interacts with the page, because of browser autoplay rules; the race operates normally without audio.
- `.info/serverTimeOffset` is an *estimate*, not guaranteed frame-perfect synchronization.
- Session recovery remains limited to the same browser tab and unchanged anonymous Firebase identity.
- Existing optional `npm run build` for the website's Worker is not a prerequisite for GitHub Pages. As in v2, the baseline's separate Worker build expects a missing `worker/index.js`.
