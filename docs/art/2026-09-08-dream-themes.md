# 明亮梦幻主题美术记录

工具：内置 image_gen，逐张编辑并替换六张主题 JPEG，保留原 PNG alpha。正常素材与 Resources 不变。

## 接入与校准

生成结果用 sips 转为 JPEG（质量 88），恢复背景 640×960、图集 1024×1024 / 1024×512 的原尺寸。首批部分请求出现授权错误，同一内置工具重试后六张均完成，未使用 API/CLI 备用生成。

实景发现冰雪树木等图块在生成时位移；在 ResourceManager 加载阶段按 THEME_SOURCES 将素材区域取样回原 UV，再应用原 alpha。所有游戏绘制尺寸、物理尺寸、锚点、排序不变。LV、SCORE、RESULT 和通用道具使用原图，避免重绘字形漂移。四张离屏图集 alpha 逐像素差异为 0。

配套：两主题长屏留白分别为浅冰蓝/奶油杏色；结算以浅色 82% 遮罩弱化后方棋盘，分数使用深蓝紫/莓红。正常模式原黑遮罩不变。

## 选用输出

- `ice-game_bg.jpg` ← `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-aecebbb3-b8fc-4beb-bb29-87c76a3185ca.png`
- `hell-game_bg.jpg` ← `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-70b12c87-3589-4234-9aaa-c4bd886b130b.png`
- `ice-sheet0.jpg` ← `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-31be3087-4941-4011-af11-6d225113b23b.png`
- `ice-sheet1.jpg` ← `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-c76defd3-b74f-455b-a80f-43a3498d9008.png`
- `hell-sheet0.jpg` ← `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-d1d378aa-4543-4558-85de-6249d1d0546c.png`
- `hell-sheet1.jpg` ← `/Users/panda.colour/.codex/generated_images/01a07b5d-068c-7f00-bfe2-152035383e3b/exec-e3b400e3-7d5e-4e19-934e-384cba74fd9f.png`

## ice-game_bg

```text
Use case: style-transfer. This is a production pixel-art texture edit for an existing 2D puzzle game for 8-year-old children. Edit target is Image 1. Make it dramatically brighter, dreamy, joyful and magical, with clean readable pixel-art shapes. Preserve EXACT canvas aspect ratio, every object's position, outer silhouette, scale, sprite boundaries, character poses, and all existing letters/symbols. Do not move or add objects, no new text, no watermark. This is an asset, NOT a screenshot or mockup. Portrait 640x960 game background. Preserve the exact checkerboard grid and framing. Snowy fairyland in luminous icy cyan, pale lavender, mint and creamy white, soft sunny daylight. Recolor dark blue tree canopies into bright aqua and lilac with fluffy white snow; trunks warm light mauve. Gentle frost sparkle in existing border only, clear quiet pale icy checkerboard play area. No dark navy shadows or vignette.
```

## hell-game_bg

```text
Use case: style-transfer. This is a production pixel-art texture edit for an existing 2D puzzle game for 8-year-old children. Edit target is Image 1. Make it dramatically brighter, dreamy, joyful and magical, with clean readable pixel-art shapes. Preserve EXACT canvas aspect ratio, every object's position, outer silhouette, scale, sprite boundaries, character poses, and all existing letters/symbols. Do not move or add objects, no new text, no watermark. This is an asset, NOT a screenshot or mockup. Portrait 640x960 game background. Preserve exact checkerboard grid and framing. Turn ominous hell into a welcoming magical candy-volcano world: pale peach and warm apricot checkerboard, sunlit coral pink and golden-orange rounded tree crowns in existing silhouettes, warm honey trunks, softly glowing buttery-gold lava seams in border. High-key cheerful warm daylight, no black/charcoal terrain, no burnt forest, no threatening flames, no horror. Calm checkerboard area has no decorations or new obstacles.
```

## ice-sheet0

```text
Use case: style-transfer. This is a production pixel-art texture edit for an existing 2D puzzle game for 8-year-old children. Edit target is Image 1. Make it dramatically brighter, dreamy, joyful and magical, with clean readable pixel-art shapes. Preserve EXACT canvas aspect ratio, every object's position, outer silhouette, scale, sprite boundaries, character poses, and all existing letters/symbols. Do not move or add objects, no new text, no watermark. This is an asset, NOT a screenshot or mockup. Square 1024x1024 packed sprite atlas. Keep unused black background PURE BLACK unchanged (later alpha masked). Bright icy cyan + lavender + mint palette. Hero hair bright periwinkle with white highlights, outfit turquoise and lavender; all animation frames consistent. Cute monsters bright blue, pink-lilac and mint with clearly readable eyes. Wooden crates light honey-lilac timber with creamy snow caps, still obviously WOOD. Buttons bright aqua/lavender with medium-blue outlines and white symbols, green panel becomes pastel turquoise. Brightness must cover all occupied sprites, shadows limited to narrow outlines. Preserve hearts/cherries warm red, stars sunny gold and all existing bitmap text exactly.
```

## ice-sheet1

```text
Use case: style-transfer. This is a production pixel-art texture edit for an existing 2D puzzle game for 8-year-old children. Edit target is Image 1. Make it dramatically brighter, dreamy, joyful and magical, with clean readable pixel-art shapes. Preserve EXACT canvas aspect ratio, every object's position, outer silhouette, scale, sprite boundaries, character poses, and all existing letters/symbols. Do not move or add objects, no new text, no watermark. This is an asset, NOT a screenshot or mockup. Wide 1024x512 packed sprite atlas. Keep unused black background PURE BLACK unchanged (later alpha masked). All icons bright aqua/lavender with white symbols and medium-blue outlines. Trees bright mint/aqua/lilac with fluffy cream-white snow in same silhouettes, trunks light warm mauve. Stone luminous pale blue crystal-like stone, star warm yellow with lavender outline. Shoe bright cyan. No dark navy large fills. Preserve exact existing text RESULT and every icon shape.
```

## hell-sheet0

```text
Use case: style-transfer. This is a production pixel-art texture edit for an existing 2D puzzle game for 8-year-old children. Edit target is Image 1. Make it dramatically brighter, dreamy, joyful and magical, with clean readable pixel-art shapes. Preserve EXACT canvas aspect ratio, every object's position, outer silhouette, scale, sprite boundaries, character poses, and all existing letters/symbols. Do not move or add objects, no new text, no watermark. This is an asset, NOT a screenshot or mockup. Square 1024x1024 packed sprite atlas. Keep unused black background PURE BLACK unchanged (later alpha masked). Magical friendly candy-volcano palette, NOT scary hell. Hero hair peach-orange with golden highlights, clothes coral and cream, all animation poses consistent. Cute monsters bright apricot, pink and lavender, gentle friendly readable eyes, no scary teeth. Wooden crates honey golden timber with soft coral details, still clearly wood. Buttons/panel bright apricot/coral pink/golden orange with plum or terracotta narrow outlines, white symbols, never charcoal or dark burgundy fills. Hearts/cherries remain juicy red, stars gold; all existing bitmap text unchanged. Replace dark material fills with bright mid/high tones; pure black unused background unchanged.
```

## hell-sheet1

```text
Use case: style-transfer. This is a production pixel-art texture edit for an existing 2D puzzle game for 8-year-old children. Edit target is Image 1. Make it dramatically brighter, dreamy, joyful and magical, with clean readable pixel-art shapes. Preserve EXACT canvas aspect ratio, every object's position, outer silhouette, scale, sprite boundaries, character poses, and all existing letters/symbols. Do not move or add objects, no new text, no watermark. This is an asset, NOT a screenshot or mockup. Wide 1024x512 packed sprite atlas. Keep unused black background PURE BLACK unchanged (later alpha masked). Friendly magical candy-volcano world for children. Buttons apricot/coral pink with white symbols and narrow warm plum outlines. Trees luminous golden-orange and coral-pink canopies in same silhouettes, warm honey trunks, no charred branches. Stone rosy peach with buttery-gold glowing seams, shoe golden orange, victory star bright sunny gold with coral edge. No dark red/charcoal fills except thin outlines and unused background. Preserve exact existing text RESULT and icon geometry.
```
