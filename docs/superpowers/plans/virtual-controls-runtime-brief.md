# Runtime multi-touch transport task

Work in /Users/panda.colour/github/OneFingerBox on master, explicitly authorized by user. Only edit weixin/js/runtime.js, weixin/preview/wx-browser.js, weixin/tests/runtime.test.js (new dedicated runtime test file allowed). No commits or remote changes; shared worktree has concurrent gameplay/layout changes.

This is the platform layer of an explicit finger/gamepad control feature. Do not implement gameplay or SceneManager. Interface: `scenes.handleTouch(type, screenX, screenY, identifier)` with type start/move/end/cancel. SceneManager will own one capture per pointer and mode gating. Forward all active IDs (not only first touch); register wx.onTouchMove optionally; use changedTouches when supplied on start and touches fallback, avoiding duplicate starts from existing touches. Forward release/cancel for the identified pointer even outside original bounds. For global cancel call handleTouch('cancel') with no identifier and clear all tracked IDs. Hide and window resize must globally cancel and forget pointers; stale ends must not click anything. Keep load retry, automatic pause, audio and render semantics.

Browser preview adapter must emit WeChat-like active touches/changedTouches for pointerdown/move/up/cancel, retain pointer capture, handle two distinct IDs and register onTouchMove. Don't lose cancellation when pointer leaves.

Use TDD: add failing tests before changes; verify failures reflect missing multi-touch/move behavior. Tests should instantiate real startGame/SceneManager when possible, or spy on the scene boundary for the transport contract (no mock behavior assertions). Existing runtime tests must pass. Add tests for simultaneous IDs, moves, per-pointer cancel with another pointer alive, global cancel, hide and resize followed by stale releases.

Run `node --test tests/runtime.test.js` from weixin (plus any new test file). Self-review. Write report /private/tmp/ofb-runtime-report.md via apply_patch with RED and GREEN evidence, files, concerns. Return concise DONE/status and test summary. No other file edits.
