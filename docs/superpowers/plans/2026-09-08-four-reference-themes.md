# Four reference themes implementation plan

**Goal:** Match the supplied garden/ice/hell PNG references and cycle normal → garden → ice → hell, two levels each, continuously across level 30 into endless.

**Architecture:** Keep original hero, enemies, UI and props; generate three backgrounds and three isolated obstacle sheets. Replace only box/stone/big tree/small tree at original destination UVs. Do not import AI-generated UI or mask a whole generated atlas with old alpha. Isolate art using a flat magenta production backdrop and explicit chroma extraction; preserve original frame sizes, anchors, collision and Z.

**Constraints:** Original C++/Resources/screenshots untouched; no gameplay additions, no words added to game UI; no git commit or WeChat upload. User requests direct implementation without questions. Three supplied filenames are actually .png. Latest hell reference establishes charcoal + lava, replacing prior pastel hell palette, while preserving visible local contrast.

- [x] Generate 3 background edits from original background plus respective style reference: exact 640×960 board geometry, no baked gameplay entities/HUD/text. Generate 3 square 2×2 obstacle sheets: box, stone, big tree, small tree, on uniform #ff00ff, no checkerboard; save prompts and source paths.
- [x] Test first: `themeForLevel` expectations for levels 1–80 including 29–42, two-level cycle `[normal,normal,garden,garden,ice,ice,hell,hell]`; runtime scene maps/geometry unchanged.
- [x] Test first: keying helper on known magenta/white/black/pink/transparent pixels, missing cell errors, tight cell bounds; resource loading starts with original atlases and clears/replaces only four obstacle UVs. UI and character pixels remain original.
- [x] Implement `js/theme-art.js` extraction helper; `themes.js` order/assets/palettes; `resource-manager.js` original-atlas-first compositing. Keep final obstacles within original destination UV dimensions with their own keyed silhouette (not old-alpha masking); render original UI untouched including shadows. Remove old generated full atlases from package to docs backup.
- [x] Update preview garden/ice/hell level fixtures to 4/6/8; add raster comparison that proves every non-obstacle original pixel identical, no production magenta remaining, rather than whole-atlas alpha equality alone. Inspect all3 themes, pause/result and dense actual levels in browser. Full tutorial smoke and unit/package checks.
- [x] Update README/art/delivery notes; export ZIP and verify integrity plus all SHA-256 entries. Retain local changes, no publish.
