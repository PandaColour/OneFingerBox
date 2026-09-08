# 四主题参考风格素材

参考文件实际为根目录 `花园.png`、`冰雪.png`、`地狱.png`。使用内置 image_gen 生成，参考图保持原样。背景编辑目标为 `Resources/game_background.png`，另一张图只提供风格。

## 生成输出

- garden-game_bg: `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-97ec6e7f-bf99-485f-a691-ef7bc7bd2ebd.png`
- garden-objects: `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-475f6e71-5cf8-4824-be82-0e9e090774a3.png`
- ice-game_bg: `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-e528ddd2-6bd3-4776-876c-e48e6e633b41.png`
- ice-objects: `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-d38e3f27-a06c-4028-966d-b149e9e5e3b8.png`
- hell-game_bg: `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-ea127c5d-d5af-4049-bbda-67b17215943b.png`
- hell-objects: `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-3ca7d325-9b9d-4e6e-bc61-094dac3cf400.png`

## 资源处理

三张背景最近邻规范化为640×960。为保持原地图，分别将生成背景的上边界/下边界 garden185/1310、ice173/1388、hell180/1325（生成图1024×1536）三段映射到125/825（目标640×960）。障碍图集缩小为512×512，四象限分别箱子、石头、大树、小树。全部128色无抖动索引PNG，减色用于包预算，非原生成图逐像素无损。

障碍使用明确洋红临时底色，不请求/依赖伪透明网格。`theme-art.js` 在加载时清除洋红像素并取各象限紧边界，`resource-manager.js` 只在原图集的四个障碍UV区域替换。新的透明轮廓随新素材，目标尺寸/锚点/碰撞/Z不变。原人物、怪物、UI、道具和阴影RGBA保留，不再对生成全图集施加原alpha。六张旧图移到 `docs/art/crisp-v2/` 备份。

## 验证结果

实际浏览器花园第4关、冰雪第6关、地狱第8关已截图验收，另复查地狱暂停和冰雪失败结算。原按钮黑色边框保留，旧灰白网格不再出现。六张合成图集非障碍区域RGBA差异全部0，障碍区域生产洋红判据残留全部0；不再以原alpha一致替代RGB验证。

独立审查实际PNG提取的12个障碍均非空且位于正确象限，未发现阻塞问题。55项单测通过，完整教程2000分、自动补箱、暂停恢复、下一关通过，浏览器错误为空。包41文件3,175,614字节，ZIP和SHA-256验证通过。仅本地验收，尚未微信真机测试或发布。

## 提示词

### garden-game_bg

```text
Use case: style-transfer. Image 1 is the exact original game background edit target, image 2 is STYLE REFERENCE ONLY. Produce a production pixel-art background texture, portrait 2:3, final used at640x960. Sunny spring flower garden, fresh lime and leaf green, cream daisies and small soft pink flowers. Woven golden wooden flower planters, mossy light-grey stones, leafy lime-green flowering bushes. Keep clear dark green contours and restrained warm sun accents. Preserve Image1's precise layout: eight columns of 77px, ten rows of70px, playfield x12..628 y125..825 on640x960 canvas; top decorative border y0..125 and bottom y825..960. Completely empty playable field, no characters, enemies, crates, stones or obstacle trees inside board. Restyle only existing border vegetation and floor. Subtle quiet floor grid, no visually blocking high contrast ornaments in playable area. All large flowers and trees stay outside board. Clear pixel clusters and crisp outlines matching reference. No HUD, letters, numbers, icons, logos, watermark, no UI, no white wash or blur. Reference2's items and characters must NOT be copied into background.
```

### garden-objects

```text
Use case: stylized-concept. Image1 is style reference for production pixel game obstacles. Create a square 1024x1024 sprite sheet with EXACTLY FOUR isolated objects in a 2x2 grid. Each entire object centered inside its512x512 cell with generous empty gap around it. Top-left one X-braced wooden crate / flower planter, front and shallow top visible, almost square face plus short vertical front base, overall width:height=80:95. Top-right one tall square stone obstacle width:height=80:96. Bottom-left one broad round tree with short trunk width:height=129:125. Bottom-right one slender upright small tree width:height=41:100. Sunny spring flower garden, fresh lime and leaf green, cream daisies and small soft pink flowers. Woven golden wooden flower planters, mossy light-grey stones, leafy lime-green flowering bushes. Keep clear dark green contours and restrained warm sun accents. Same orthographic 2D pixel RPG perspective as reference. Simplified well-defined 3-5 color clusters per material, strong dark contour, sharp stepped pixel edges, no blur or noisy microtexture. IMPORTANT production extraction: background is perfectly uniform pure magenta #FF00FF everywhere outside objects, including gaps, no checkerboard, no gradients, no ground plane, no drop shadow, no label or cell lines. Magenta is a temporary chroma-key backdrop, not part of the artwork. Objects must not touch cell edges. No hero, monsters, HUD, text, logos, watermark. Only the four specified obstacles.
```

### ice-game_bg

```text
Use case: style-transfer. Image 1 is the exact original game background edit target, image 2 is STYLE REFERENCE ONLY. Produce a production pixel-art background texture, portrait 2:3, final used at640x960. Crystal ice kingdom, cyan blue and snowy white, periwinkle ice highlights, ice-encrusted X-brace crates, faceted cyan ice stones, teal snowy trees. Crisp blue contours and small bright ice highlights, no overall white haze. Preserve Image1's precise layout: eight columns of 77px, ten rows of70px, playfield x12..628 y125..825 on640x960 canvas; top decorative border y0..125 and bottom y825..960. Completely empty playable field, no characters, enemies, crates, stones or obstacle trees inside board. Restyle only existing border vegetation and floor. Subtle quiet floor grid, no visually blocking high contrast ornaments in playable area. All large flowers and trees stay outside board. Clear pixel clusters and crisp outlines matching reference. No HUD, letters, numbers, icons, logos, watermark, no UI, no white wash or blur. Reference2's items and characters must NOT be copied into background.
```

### ice-objects

```text
Use case: stylized-concept. Image1 is style reference for production pixel game obstacles. Create a square 1024x1024 sprite sheet with EXACTLY FOUR isolated objects in a 2x2 grid. Each entire object centered inside its512x512 cell with generous empty gap around it. Top-left one X-braced wooden crate / flower planter, front and shallow top visible, almost square face plus short vertical front base, overall width:height=80:95. Top-right one tall square stone obstacle width:height=80:96. Bottom-left one broad round tree with short trunk width:height=129:125. Bottom-right one slender upright small tree width:height=41:100. Crystal ice kingdom, cyan blue and snowy white, periwinkle ice highlights, ice-encrusted X-brace crates, faceted cyan ice stones, teal snowy trees. Crisp blue contours and small bright ice highlights, no overall white haze. Same orthographic 2D pixel RPG perspective as reference. Simplified well-defined 3-5 color clusters per material, strong dark contour, sharp stepped pixel edges, no blur or noisy microtexture. IMPORTANT production extraction: background is perfectly uniform pure magenta #FF00FF everywhere outside objects, including gaps, no checkerboard, no gradients, no ground plane, no drop shadow, no label or cell lines. Magenta is a temporary chroma-key backdrop, not part of the artwork. Objects must not touch cell edges. No hero, monsters, HUD, text, logos, watermark. Only the four specified obstacles.
```

### hell-game_bg

```text
Use case: style-transfer. Image 1 is the exact original game background edit target, image 2 is STYLE REFERENCE ONLY. Produce a production pixel-art background texture, portrait 2:3, final used at640x960. Volcanic underworld, charcoal slate and warm dark plum ground with vivid red-orange lava fissures, ember-glowing charred X-brace crates, dark cracked stones, charred trees lit by orange edge light. Keep medium-grey readable object faces and strong silhouette contrast; no horror or gore. Preserve Image1's precise layout: eight columns of 77px, ten rows of70px, playfield x12..628 y125..825 on640x960 canvas; top decorative border y0..125 and bottom y825..960. Completely empty playable field, no characters, enemies, crates, stones or obstacle trees inside board. Restyle only existing border vegetation and floor. Subtle quiet floor grid, no visually blocking high contrast ornaments in playable area. All large flowers and trees stay outside board. Clear pixel clusters and crisp outlines matching reference. No HUD, letters, numbers, icons, logos, watermark, no UI, no white wash or blur. Reference2's items and characters must NOT be copied into background.
```

### hell-objects

```text
Use case: stylized-concept. Image1 is style reference for production pixel game obstacles. Create a square 1024x1024 sprite sheet with EXACTLY FOUR isolated objects in a 2x2 grid. Each entire object centered inside its512x512 cell with generous empty gap around it. Top-left one X-braced wooden crate / flower planter, front and shallow top visible, almost square face plus short vertical front base, overall width:height=80:95. Top-right one tall square stone obstacle width:height=80:96. Bottom-left one broad round tree with short trunk width:height=129:125. Bottom-right one slender upright small tree width:height=41:100. Volcanic underworld, charcoal slate and warm dark plum ground with vivid red-orange lava fissures, ember-glowing charred X-brace crates, dark cracked stones, charred trees lit by orange edge light. Keep medium-grey readable object faces and strong silhouette contrast; no horror or gore. Same orthographic 2D pixel RPG perspective as reference. Simplified well-defined 3-5 color clusters per material, strong dark contour, sharp stepped pixel edges, no blur or noisy microtexture. IMPORTANT production extraction: background is perfectly uniform pure magenta #FF00FF everywhere outside objects, including gaps, no checkerboard, no gradients, no ground plane, no drop shadow, no label or cell lines. Magenta is a temporary chroma-key backdrop, not part of the artwork. Objects must not touch cell edges. No hero, monsters, HUD, text, logos, watermark. Only the four specified obstacles.
```
