# Classroom Car Race — Reliability + Live Display Upgrade (v2)

**Baseline:** GLN-Karen-Typing-Center-main(7).zip
**Scope:** Classroom Car Race only. Flashcards, Classroom Quiz, Tug of War, and other site tools remain unchanged.

## What's new

- Stable racing lanes: a student keeps the same lane for the entire round. Cars advance horizontally rather than moving up/down when the standings change.
- A separate teacher live leaderboard, with rank, progress, and WPM; existing team results and removal controls remain.
- A student HUD with time, progress, WPM, and accuracy.
- Reliable ranking: earliest finish first; ties in progress use accuracy and then WPM. The printed podium and CSV export follow the same ranking.
- Pause-aware speed and timers: the host adjusts startedAt on resume; clients recalculate elapsed ACTIVE time, so a pause is not counted against WPM.
- Stops keyboard input when paused, before GO, after time expires, after 100% completion, or when the host ends the race.
- Reload recovery: an active host/student is reconnected when refreshing the **same browser tab**, provided Firebase's anonymous sign-in identity has not changed and the room still exists. The player's exact typed prefix and error count are preserved locally; `typedCount` in Firebase serves as a fallback.
- Joining again with the same anonymous identity does not overwrite existing progress. Host-approved rejoining after removal is preserved.
- Timer and round ID reset for Race Again. `roundId` is stable through pause/resume.
- Firebase initialization reuses an in-progress initialization promise to avoid duplicate-app errors.
- UTF-8 CSV download; WPM uses Unicode grapheme clusters when supported by the browser, better suited to Karen combining characters.

## Files added / changed

- `index.html` — cache-busted links for new CSS/JS. The upgrade script loads last, after navigation restoration.
- `race.js` — stable lane rendering, rankings, race start IDs, input guards, Firebase init protection.
- `race-features.js` — consistent standings/lane enhancement, restart resets, frozen timer.
- `race-upgrade.js` — restoration, HUD and leaderboard, progress state and timer improvements.
- `race-upgrade.css` — leaderboard and fullscreen/projector layout.
- `CLASSROOM-CAR-RACE-V2-README.md` — these notes.

## Deployment

For GitHub Pages, upload all files in the **full ZIP's project folder**, or upload the files in the **patch-only ZIP** to the **repository root**, overwriting the existing files of the same name. Keep the existing vehicle PNG assets and Firebase configuration.

Firebase Database room rules should continue to support host updates and each player's updates to their own `players/$uid` record. This update stores the additional room field `roundId` and player fields `typedCount`, `errors`, and `lastProgressAt`. The supplied `firebase-rules.json` already allows those updates through the existing permissions.

## Recommended live test before class

1. Teacher creates a race; join from two student Chromebooks (or separate browsers with separate Firebase anonymous identities).
2. Begin racing: cars should stay in fixed lanes while the leaderboard reorders as a racer overtakes.
3. Pause for 10 seconds: students cannot type; time and WPM should not count that pause. Resume and confirm typing works.
4. Refresh a student's **same tab** mid-race: it should return to the active race with typed progress intact and without creating a duplicate player.
5. Refresh the host's **same tab** and confirm the race remains accessible.
6. Let the timed race end; confirm input is locked and podium/CSV ordering agrees. Use Race Again and confirm all progress resets.
7. Check Sgaw Karen, Pwo Karen, and English keyboard selection, plus the car/model gallery.

## Limits

- Session restoration is for the **same tab and saved anonymous Firebase identity**. It cannot automatically follow a student to a different Chromebook or recover after browser storage is cleared.
- This upgrade was validated with static syntax checks and a browser simulation of host race rendering, pause/resume, finish lock, rankings, progress writes, and saved-session recovery. It has **not** been tested against a live Firebase classroom room on multiple physical devices.
- All site assets are intended to be served over HTTPS (e.g. GitHub Pages), not by double-clicking `index.html` locally.
- `npm run build` is not part of the GitHub Pages deployment. The baseline project's separate Worker build expects `worker/index.js`, which is not included in this ZIP; this upgrade does not modify that build.
