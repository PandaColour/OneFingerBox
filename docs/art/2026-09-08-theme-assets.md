# 三主题美术资产 · 2026-09-08

采用内置 image_gen 编辑原项目图集/背景，没有使用 CLI 或外部 API Key。以下六张为运行版本，全部在工作区内。正常模式继续用原图集与原背景，原始 Resources 未改动。

| 文件（weixin/assets/themes/） | 尺寸 | 内容 |
| --- | --- | --- |
| ice-sheet0.jpg | 1024×1024 | 冰雪 hero、三种怪物、覆雪木箱、花与 UI |
| ice-sheet1.jpg | 1024×512 | 冰石、大小雪树、鞋子与 UI |
| ice-game_bg.jpg | 640×960 | 冰雪棋盘场景 |
| hell-sheet0.jpg | 1024×1024 | 暗红 hero、余烬怪物、铜褐木箱、花与 UI |
| hell-sheet1.jpg | 1024×512 | 熔岩石、余烬树、鞋子与 UI |
| hell-game_bg.jpg | 640×960 | 炭灰/暗红棋盘场景 |

## 规格与接入

生成图尺寸并非精确的原图集尺寸，且输出背景为不透明黑色，因此没有直接当透明 PNG 使用。使用系统 sips 仅缩放到原分辨率并压缩为质量 92 的 JPEG，控制包体；图案由 image_gen 生成。ResourceManager 在启动时使用原始图集的透明通道 destination-in 遮罩一次，得到缓存的离屏图集；所有原切片 UV、绘制尺寸和碰撞/Z 排序不变。浏览器逐像素对比四张缓存图集的 alpha，差异数均为 0。背景仍在同一 640×960 画布上显示。

地狱素材追加修订：提高木箱中间色亮度、花改为暖色，树冠改为实心余烬树叶，避免暗色地面难以辨认和裸枝内部黑底。

## 最终提示词集

初轮图集的统一设计规格（归档表述）：

```text
Use case: style-transfer. Edit target: original OneFingerBox atlas. Create biome variants in the same chunky pixel-art style. Preserve every sprite position, UV rectangle, size, pose, silhouette, and all UI text; do not rearrange or add sprites. Ice: frost-white, ice-blue, snowy teal trees, icy stone, snow-capped wooden boxes, pale-blue hero and frost monsters. Hell: charcoal, crimson and copper-orange, charred wooden boxes, lava-cracked stone, ember monsters and trees, dark-red hero clothing. Transparent background requested. This is an appearance-only variation, not a new composition.
```

以下为保留的实际场景/补生成和精修调用提示词：

### ice game_background.png

```text
Use case: style-transfer. Asset type: production pixel-art game game_background.png. Edit target: attached original game_background.png. Create a snow and ice biome: icy blue, snow-white surfaces, frosted stone and snowy teal trees variant. Preserve EXACT original normalized locations and sizes of EVERY sprite and all UI text, poses, silhouettes and layout. Preserve 640x960 portrait proportions, original top trees and bottom vegetation, empty 8-column 10-row checkerboard playing field from x12 y126 to628 y826. No characters, props, obstacles, labels or UI on the board. Subtle legible checkerboard tiles. Match original charming low-resolution chunky pixel art, NOT smooth painterly. No watermark.
```

### hell OneFingerBox1.png

```text
Use case: style-transfer. Asset type: production pixel-art game OneFingerBox1.png. Edit target: attached original OneFingerBox1.png. Create a hell biome: charcoal and deep crimson, copper-orange accents, charred trees, lava-cracked basalt variant. Preserve EXACT original normalized locations and sizes of EVERY sprite and all UI text, poses, silhouettes and layout. Preserve original 1024x512 aspect ratio, every UV rectangle, transparent background (real alpha). Change only colors and within-silhouette surface textures, absolutely no rearrangement or added glow outside silhouettes. Match original charming low-resolution chunky pixel art, NOT smooth painterly. No watermark.
```

### hell game_background.png

```text
Use case: style-transfer. Asset type: production pixel-art game game_background.png. Edit target: attached original game_background.png. Create a hell biome: charcoal and deep crimson, copper-orange accents, charred trees, lava-cracked basalt variant. Preserve EXACT original normalized locations and sizes of EVERY sprite and all UI text, poses, silhouettes and layout. Preserve 640x960 portrait proportions, original top trees and bottom vegetation, empty 8-column 10-row checkerboard playing field from x12 y126 to628 y826. No characters, props, obstacles, labels or UI on the board. Subtle legible checkerboard tiles. Match original charming low-resolution chunky pixel art, NOT smooth painterly. No watermark.
```

### hell refinement sheet0

```text
Use case: precise-object-edit. Asset type: game sprite atlas hell theme refinement. Input image: edit target. Fix ONLY the wooden box (original UV x831,y0,w80,h95 in1024x1024 atlas), make it a readily visible copper-brown wooden crate with warm oak highlights and charred edges, ember cracks and original X plank, raise its midtones so it reads clearly against charcoal terrain. Also change the flower(originalUVx314y189w56h47) to orange ember blossoms with copper-brown leaves. Keep hero, monsters and ALL other sprites exactly as in edit target. Preserve all normalized sprite coordinates, full atlas proportions and exact sprite sizes. Original pixel art, not painted. No added items, no moving or resizing any sprites. Preserve every other pixel area and UI text. Black unused background unchanged because runtime applies original transparent alpha.
```

### hell refinement sheet1

```text
Use case: precise-object-edit. Asset type: game sprite atlas hell theme refinement. Input image: edit target. Fix ONLY the two tree sprites (big tree at original x422,y316,w129,h125 and small tree at x552,y316,w41,h100 in a 1024x512 atlas). The big tree must have a FULL SOLID rounded canopy matching the original leafy tree outline, filled with chunky charcoal-gray and rusty red leaves with a few ember-orange highlights. NOT naked branches, NO black empty gaps inside the canopy. Small tree keeps full narrow leafy silhouette, charcoal/brick-red foliage and orange sparks. Bright enough to read against dark ground. Preserve all normalized sprite coordinates, full atlas proportions and exact sprite sizes. Original pixel art, not painted. No added items, no moving or resizing any sprites. Preserve every other pixel area and UI text. Black unused background unchanged because runtime applies original transparent alpha.
```
