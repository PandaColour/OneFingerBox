# 清楚边界主题素材

使用内置 image_gen，图集以原始 PNG 为编辑目标；背景以旧梦幻背景为目标。目标不是全局调暗，而是清楚的 3–4 级色块和低饱和地面，减少杂纹。提示词如下。

## 输出与接入

生成目录：`/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/`。

| 目标 | 生成文件 |
| --- | --- |
| ice-game_bg | exec-cf57a3bc-7e7a-4354-8406-f93338139342.png |
| hell-game_bg | exec-40d9a010-8377-4ce3-9cde-a2981fea4355.png |
| ice-sheet0 | exec-75e6c126-9398-4295-8c6f-08b341819544.png |
| hell-sheet0 | exec-54c817ed-995d-4aa8-a529-094fc02fcb0b.png |
| ice-sheet1 | exec-2a48bc90-0c9c-45d2-8320-e1c453e6ab44.png |
| hell-sheet1 | exec-bc0649fa-db4f-4258-a06f-7e26ea22fe82.png |

地狱背景首轮服务返回 Unauthorized，使用同一内置工具重试成功。未改用其他生成服务。

六张原始生成图经 ffmpeg 最近邻缩放至背景 640×960、图集 1024×1024 / 1024×512；使用 `palettegen=max_colors=128:reserve_transparent=0` 和 `paletteuse=dither=none` 生成索引 PNG，总计 1,533,001 字节。PNG 编码本身无损，但为包预算做过减色，不宣称与生成源逐像素相同。没有 JPEG 压缩或平滑插值，创意编辑全部由 image_gen 完成。

生成图集没有按提示输出真实透明度，而是 RGB 棋盘格底。加载时将箱子/树/石的源区域注册回原图集 UV，然后施加原始 PNG alpha，不将生成图的背景直接作为透明度使用。源坐标见 `weixin/js/themes.js` 的 `THEME_SOURCES`；目标位置、尺寸及锚点不变。箱子注册新增到 sheet0，修复上一版冰雪箱子黑色上/左边缘。原 LV/SCORE、通用道具等切片继续取原图。

实景检查：[冰雪原第4关](../crisp-ice-level4.png)、[地狱原第5关](../crisp-hell-level5.png)。保留原关卡密集障碍，冻结更新检查接缝；箱子边缘没有旧版黑块，人物/石头/箱子与浅色地面可辨。左栏文字是开发工具，不属于游戏。浏览器四张离屏图集与原 alpha 的逐像素差异全部为 0；这验证轮廓，不替代 RGB 外观检查。

52 项单测通过，完整教程 2000 分通关、自动补箱、暂停恢复及下一关通过，浏览器错误为空。首次教程尝试未通过开始按钮断言，重新载入并确认前台后通过；未为此修改游戏逻辑。独立只读审查未发现阻塞问题。

旧六张 JPEG 移至 `docs/art/dream-v1/` 保留备份，未删除用户的 `冰雪1.jpg` / `地狱1.jpg`，未改动 C++、Resources 或正常素材。

## ice-game_bg

```text
Use case: style-transfer. Production texture for a 2D pixel-art puzzle game played by 8-year-old children. Image 1 is the edit target. CRISP PIXEL ART, not soft illustration. Preserve exactly the layout, positions, relative sizes, silhouettes and existing text. Use clean flat color clusters with just 3-4 clearly separated light/mid/shadow tones per material, thin continuous dark colored outlines. Bright cheerful daylight, but strong local contrast, clearly readable at small phone size. NO bloom, NO haze, NO soft glow, NO blur, NO gradients, NO washed-out white highlights, NO texture noise, NO new objects or letters, NO watermark. Keep portrait 640:960 proportions and the same 8-column by 10-row board inside the existing border. Make alternating board squares flat pale blue-grey and medium-light icy blue, visible but quiet. Remove all grain/sparkles in board. Border snow trees have teal midtones and crisp navy-lavender thin outline, creamy snow only on small top patches, light lavender trunks. Trees must NOT become white blobs. Ice fairyland, not dark/nighttime. Preserve exact board extent and border positions.
```

## hell-game_bg

```text
Use case: style-transfer. Production texture for a 2D pixel-art puzzle game played by 8-year-old children. Image 1 is the edit target. CRISP PIXEL ART, not soft illustration. Preserve exactly the layout, positions, relative sizes, silhouettes and existing text. Use clean flat color clusters with just 3-4 clearly separated light/mid/shadow tones per material, thin continuous dark colored outlines. Bright cheerful daylight, but strong local contrast, clearly readable at small phone size. NO bloom, NO haze, NO soft glow, NO blur, NO gradients, NO washed-out white highlights, NO texture noise, NO new objects or letters, NO watermark. Keep portrait 640:960 proportions and same 8-column by 10-row board inside existing border. Simplify floor into quiet flat alternating desaturated light warm-stone beige and peach-grey tiles, NOT glowing yellow/orange. Remove cracked/grainy floor textures. Border trees coral-red with defined berry shadows, restrained gold accents and medium-brown trunks. Small golden lava details only on outer border, no light rays or glow. Friendly fairy-tale volcano; cheerful but board much less saturated than interactive orange boxes. Preserve exact board extent and border positions.
```

## ice-sheet0

```text
Use case: style-transfer. Production texture for a 2D pixel-art puzzle game played by 8-year-old children. Image 1 is the edit target. CRISP PIXEL ART, not soft illustration. Preserve exactly the layout, positions, relative sizes, silhouettes and existing text. Use clean flat color clusters with just 3-4 clearly separated light/mid/shadow tones per material, thin continuous dark colored outlines. Bright cheerful daylight, but strong local contrast, clearly readable at small phone size. NO bloom, NO haze, NO soft glow, NO blur, NO gradients, NO washed-out white highlights, NO texture noise, NO new objects or letters, NO watermark. Edit original packed square 1024x1024 sprite atlas by PALETTE REPLACEMENT ONLY, do not redraw or reposition sprites. Keep unused background transparent. Keep all original UI icons and bitmap words unchanged. Hero hair medium saturated periwinkle blue, hair shadow deep blue-violet, outfit medium teal and violet with cream trim; skin original. Crate must stay original simple rectangular WOODEN crate shape, medium lavender wood front, deeper plum-violet side and indigo outline, minimal small flat icy accent not huge white snow cap. Monsters saturated teal/blue/lilac with strong indigo contours, simple friendly eyes. Preserve ALL eight hero poses and exact locations. NO bevel/rendered/glossy look. Flat original pixel clusters. Output actual transparency.
```

## hell-sheet0

```text
Use case: style-transfer. Production texture for a 2D pixel-art puzzle game played by 8-year-old children. Image 1 is the edit target. CRISP PIXEL ART, not soft illustration. Preserve exactly the layout, positions, relative sizes, silhouettes and existing text. Use clean flat color clusters with just 3-4 clearly separated light/mid/shadow tones per material, thin continuous dark colored outlines. Bright cheerful daylight, but strong local contrast, clearly readable at small phone size. NO bloom, NO haze, NO soft glow, NO blur, NO gradients, NO washed-out white highlights, NO texture noise, NO new objects or letters, NO watermark. Edit original packed square 1024x1024 sprite atlas by PALETTE REPLACEMENT ONLY, do not redraw or reposition sprites. Keep unused background transparent. Keep all original UI icons and bitmap words unchanged. Hero hair vivid copper orange with auburn shadow, outfit raspberry red with cream trim; skin original. Wooden crate warm honey front, medium mahogany side, plum-brown thin outline; retain original SIMPLE flat X-brace box, no gold glow. Monsters coral pink/violet/red with consistent berry outlines and original friendly eyes. Preserve ALL eight hero poses and exact locations. NO bevel/rendered/glossy look. Flat original pixel clusters. Output actual transparency.
```

## ice-sheet1

```text
Use case: style-transfer. Production texture for a 2D pixel-art puzzle game played by 8-year-old children. Image 1 is the edit target. CRISP PIXEL ART, not soft illustration. Preserve exactly the layout, positions, relative sizes, silhouettes and existing text. Use clean flat color clusters with just 3-4 clearly separated light/mid/shadow tones per material, thin continuous dark colored outlines. Bright cheerful daylight, but strong local contrast, clearly readable at small phone size. NO bloom, NO haze, NO soft glow, NO blur, NO gradients, NO washed-out white highlights, NO texture noise, NO new objects or letters, NO watermark. Edit original packed wide 1024x512 sprite atlas by PALETTE REPLACEMENT ONLY. Keep unused background transparent. All UI icons/letters unchanged. Preserve original three obstacle sprites positions precisely: stone at x341 y316 w80 h96, big tree at x422 y316 w129 h125, small tree at x552 y316 w41 h100. Stone medium blue/slate body with light cyan broad facets and thin deep-blue outline; keep stone, not bright glowing ice. Trees medium turquoise/teal, navy-violet outlines, limited cream snow patches with crisp stepped edges inside original foliage shape; plum trunks. Reduce bushy grain to a few defined pixel clusters. No soft snowballs or glow. Output actual transparency.
```

## hell-sheet1

```text
Use case: style-transfer. Production texture for a 2D pixel-art puzzle game played by 8-year-old children. Image 1 is the edit target. CRISP PIXEL ART, not soft illustration. Preserve exactly the layout, positions, relative sizes, silhouettes and existing text. Use clean flat color clusters with just 3-4 clearly separated light/mid/shadow tones per material, thin continuous dark colored outlines. Bright cheerful daylight, but strong local contrast, clearly readable at small phone size. NO bloom, NO haze, NO soft glow, NO blur, NO gradients, NO washed-out white highlights, NO texture noise, NO new objects or letters, NO watermark. Edit original packed wide 1024x512 sprite atlas by PALETTE REPLACEMENT ONLY. Keep unused background transparent. All UI icons/letters unchanged. Preserve original three obstacle sprites positions precisely: stone at x341 y316 w80 h96, big tree at x422 y316 w129 h125, small tree at x552 y316 w41 h100. Stone medium desaturated mauve/slate with small crisp golden fissure, deep berry thin outline, so it differs strongly from orange wooden crates. Trees coral red and raspberry with warm brown trunks, a few clear flat leaf clusters. Friendly candy-volcano, not frightening, not charcoal forest. No noise or bloom. Output actual transparency.
```
