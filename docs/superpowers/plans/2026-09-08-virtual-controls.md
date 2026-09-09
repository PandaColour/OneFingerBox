# Virtual Controls Implementation Plan

> **For agentic workers:** Use test-driven-development; runtime input transport can be delegated independently, gameplay/layout changes stay together. Review with requesting-code-review before completion.

**Goal:** Deliver the approved explicit finger/gamepad switch and bottom virtual controls without changing the game's rules.

**Architecture:** GameScene owns input mode and grid movement, SceneManager owns responsive layout and pointer ownership, a small virtual-controls module draws icon-only UI and computes joystick direction. Runtime forwards all identified pointers, independent of gameplay.

**Tech Stack:** CommonJS JavaScript, WeChat Canvas, node:test, local browser preview.

## Global Constraints

- Directly edit master as explicitly requested; preserve unrelated files. No remote push or advertising integration.
- Two modes have identical layout. Default finger, persisted gamepad option. Grey locked vs red enabled buttons, icon-only HUD switch between pause and score.
- Retain 640×960 design, foot Z order, four themes, 1.1× base speed and 2× shoes. Four-direction grid motion; strike only adjacent facing box.
- Release/cancel/switch/pause/resize clears held directions and pending strike; finish current step without teleporting.

## Task 1: Gameplay mode and tutorial compatibility

Files: game-scene.js, storage.js, tests/controls.test.js.

- [x] RED: controls.test.js initially failed all 12 tests due to missing mode state/methods.
- [x] GREEN: expose `setControlMode(mode)`, `setManualDirection(direction)`, `manualStrike()`, `clearControlInput()`. Call manual step scheduling from update only when idle. On tutorial arrival compare current target; share progression with clicks. Persist `controlMode` in normalized game data.
- [x] Verify focused tests and existing game tests (43/43 before layout integration).

## Task 2: Runtime pointer transport (independent task)

Files: runtime.js, preview/wx-browser.js, tests/runtime.test.js; task brief in docs/superpowers/plans/virtual-controls-runtime-brief.md.

- [x] RED: two original tests passed and four new tests failed for missing identifiers/moves/cancellation.
- [x] GREEN: forward `scenes.handleTouch(type, x, y, identifier)` for start/move/end/cancel, retaining active IDs. Preserve interrupted-touch suppression and load retry. Browser adapter emits WeChat-like changedTouches and touches.
- [x] Verify `node --test tests/runtime.test.js` (6/6).

## Task 3: Layout, icon UI and routing

Files: virtual-controls.js (new), scene-manager.js, game-scene.js HUD integration; tests/controls-layout.test.js.

- [x] RED: all eight initial layout tests failed before layout/routing implementation.
- [x] GREEN: `controlLayout` contains joystick `{x,y,r}`, strike `{x,y,r}`, ad `{top,height}` in logical window coordinates; separate world transform and screen-space controls. Switch rectangle is `[378, 6, 120, 88]` in design units. Joystick clamps four directions with center dead zone. Pointer ownership fixed at start; no release on a new control.
- [x] Verify layout/runtime/game tests; initial release-on-leave behavior superseded by user feedback below.

## Task 4: Acceptance and handoff

- [x] Full test and package checks (final evidence in README).
- [x] Fallback render: actual ResourceManager/SceneManager, 16 PNGs covering four themes, two modes, 390×844 and 320×568. Spot-checked long/short normal, garden, ice, hell; no control/HUD overlap.
- [ ] Browser / WeChat device interaction acceptance remains unverified: existing Chrome CDP endpoint returned 404; bundled browser and Computer Use initialization failed in the tool environment. No browser state or system settings changed to work around it.
- [x] Independent read-only review; reproduced and fixed tutorial wrong-side push soft-lock and joystick leave/re-entry ownership with RED→GREEN tests. Re-review found no remaining blocking findings.
- [x] README updated with controls, ad reservation, verification evidence and limitations. User requested master edits; changes remain local, no commit/push/upload this round.

## Follow-up: captured joystick outside circle

User feedback supersedes the initial leave-to-release rule: a thumb must keep controlling direction outside the visible circle once acquired inside. Circle artwork and speed remain unchanged; dead zone, release, cancel, mode switch and pause retain their existing semantics.

- [x] Replace obsolete leave-to-release test with outside motion/turn/release coverage; add dead-zone/ownership and cross-strike/no accidental action regressions. RED: 3 intended failures (`null !== 'right'`) in 11 layout tests.
- [x] Remove SceneManager's move-time circle release and joystickDirection's outer distance cutoff; retain acquisition-only hit test.
- [x] Update current spec/README to distinguish joystick capture from strike cancellation. Verify focused tests, full suite and package checks before handoff.

## Follow-up: visible center neutral zone

- [x] User requests a small nonresponsive circle in the center to prevent thumb-placement motion. Expand the hidden 24% radius to 40%, inclusive of its boundary; drawing and input share a constant. Keep circle fixed at the base during directional motion.
- [x] RED: new placement/boundary and fixed-circle-rendering tests failed before implementation. GREEN: 13/13 layout tests, 84/84 full tests, package check passed (3.043 MiB). Outside-circle capture and release regressions remain passing.
- [x] Refresh local Canvas reference images and document the neutral zone. No WeChat upload or remote push.

## Follow-up: larger hidden neutral zone

- [x] Latest user feedback supersedes the visible 40% circle: remove only the added neutral ring, retain the original 47% thumb artwork, increase the hidden neutral radius to 55% (26.4 logical pixels at the standard 48-pixel joystick radius).
- [x] TDD: updated boundary/placement and no-extra-ring tests failed first; implementation removes the extra drawing and changes the input constant. Keep outside-circle capture, cardinal movement, speed and lifecycle behavior unchanged.
- [x] Update documentation and refresh local render references; run full tests and package check before handoff.

## Follow-up: prioritize full-width gameplay

- [x] User prefers horizontal fill after noticing side margins. Prioritize width/640 scaling, then allocate a 104–128px control area, 8px gap and only surplus space to a 0–50px hypothetical ad reserve. Short screens fall back to the largest proportional board that fits without clipping controls/gameplay.
- [x] RED: full-width test observed offsetX 18.67 instead of 0; short-screen board height 330 instead of 358. GREEN: 15/15 layout tests, 86/86 full suite, package check passed (3.043 MiB).
- [x] Refresh actual Canvas render references and documentation. Existing 390×844 reference changes from board width 352.67 to 390, no side margin; 320×568 reference grows the board but still requires proportional short-screen fallback.
