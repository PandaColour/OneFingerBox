# Continuous Gamepad Movement Implementation Plan

**Goal:** Implement the user-approved continuous joystick design on master, preserving finger A*, four directions, base speed ×1.1 and shoes ×2.

**Architecture:** Manual movement owns the hero's actual position, with a small pure collision helper in normalized grid coordinates. Integer cells are derived from that position for AI/tutorial/interaction. Finger movement retains its existing tween/path mechanism. No assets, UI layout, dead zone or depth ordering changes.

## Tasks

- [x] Replace step-completion control tests with immediate turn/reverse/release/cancel and seamless mode handoff assertions. Run `node --test weixin/tests/controls.test.js` and observe old code fail.
- [x] Add continuous collision helper: swept axis motion, world bounds, solid barrier footprints, small bounded corridor alignment (at most 0.25 tile), no pathfinding or teleport. Integrate at <=10ms simulation intervals to retain pickups and moving-box checks.
- [x] Make manual strike immediate using physical position/facing; preserve adjacent-only push/shatter and tutorial upward restriction. Protect every tile overlapped by the hero from random box spawning.
- [x] Cover wall/corner/short-frame/long-frame movement, shoes, strike range, off-center pickups/spawning, both tutorial completion paths, mode changes and lifecycle cancellation. Update touch-layout tests that assumed completing a step after release.
- [x] Update README; run full `npm test`, `npm run check`, `git diff --check`; request independent code review and address concrete issues.

## Acceptance

At 80ms into movement, switching direction changes the next frame's position; release preserves the exact current position even after another second. New manual input cancels an A* tween at its actual position. Switching to finger does not move the hero until a new destination is supplied, then smoothly rejoins a safe grid anchor. Collision blocks obstacles without preventing reversal; tiny near-center offsets can be corrected gradually on attempted blocked turns, but larger offsets never auto-route. No new advertising, publishing, commit or push in this task.

### User-requested follow-up: settle on release

Supersedes immediate stopping on pointer release only: releasing the captured joystick now walks smoothly to the closest safely reachable tile center. Held-stick turns remain immediate. Returning to the held dead zone stops in place; fresh joystick input, cancellation, pause and mode switching interrupt settling. Retain base/shoe speeds and facing; reselect if the destination is blocked, or wait for a safe nearby center. Share anchor selection with finger A* entry. Tests first reproduced absent settling, then passed after implementation. Follow-up verification: 105 tests pass; package check 3.052 MiB; no asset/layout changes or true-device hand-feel verification.

## Verification and review

- 99 automated tests pass; 43 runtime files, 3,197,751 bytes (3.05 MiB); `git diff --check` clean.
- Review found a moving-box occupied rounded anchor and off-center scripted-spawn overlap. Both reproduced with failing tests and corrected: choose a physically reachable free A* anchor; defer only an occupied scripted box until the hero leaves, then insert once.
- Existing box→stationary-hero pass-through retained deliberately; no new box damage/pushing mechanic. An additional red→green regression test ensures finger mode can escape an initially overlapping box without moving deeper into it.
- No visual assets or layout changed. WeChat real-device touch feel remains unverified.
