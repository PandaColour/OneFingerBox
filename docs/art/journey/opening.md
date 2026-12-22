# 冒险仓库 · 云端码头

![加载、首次进入和继续闯关](opening.jpg)

上图为 390 × 844 下的 WebKit 画布截图。通过延迟四张世界远景的加载来观察 50% 的画面。游戏没有添加开屏倒计时，资源就绪后可直接开始或继续闯关。

## 插画与字标

[码头插画](../../../weixin/assets/depot.jpg)由内置 imagegen 工具生成，以原项目的[小猫信使](courier.png)为造型参考。插画保留 941 × 1672 的原始尺寸，打包时编码为质量 95、4:4:4 采样的 JPEG。[标题字](../../../weixin/assets/wordmark.png)通过[自绘笔画和飞翼徽章](../../../weixin/scripts/wordmark.js)生成。

[开场绘制代码](../../../weixin/js/opening.js)将标题放在安全区顶部和猫耳之间。画面以脚下的木板为定位基准，长屏向上延伸天空、向下延伸地面。平板两侧增加渐变边饰。图片解码前，画布可以单独绘制一封带火漆的信。按钮和命中区域见[首页](../../../weixin/js/main-scene.js)。

## 插画生成提示词原文

```text
Use case: stylized-concept. A finished full bleed portrait mobile game key art illustration, TALL 9:16 ratio. Image 1 (courier) is only a character design reference for our own mascot, no reuse of the original pose. Compose a fresh premium whimsical adventure illustration. No words or typography of any kind.

SCENE: A little mountaintop parcel depot high in sea-blue clouds. Depict a single exuberant ivory kitten courier in an action pose, running to the right while pushing a big cute chunky square wooden shipping crate, both paws on the crate, one foot kicking up, safety goggles-like golden yellow pilot helmet with two cat ears and a winged turquoise gem emblem, teal jacket, leather mail satchel with a tiny heart-letter, long vermilion scarf caught in the wind streaming to the left. Wide expressive glossy warm dark brown eyes, joyful open mouth, pink inside the ears, whiskers, fluffy fur. Big crate on the right, orange honey wooden planks, brass corner caps, X bracing, a tiny cream winged envelope emblem. We look straight toward the cat's face in three-quarter view, close to the floor. The kitten and crate are standing on a physical wooden loading dock, warm cast shadows, tiny luminous dust motes and swirls of wind at their feet, impeccable readable silhouettes, tangible contact between the paws and the crate. In the far distance: magical greenery on misty floating islands, tiny tile roofs with fantastical spires at the extreme right, and one very small striped red hot air balloon with a parcel hanging beneath far away to left.

COMPOSITION IS CRITICAL. Center the action in the middle band only. The helmet top at 31 percent of image height, eyes at 44%, feet and crate bottom at 62 percent. Helmet centered horizontally around x=39%, big wooden crate at x=68%. Total width of mascot plus crate about 78% of the image. Reserve the TOP 30% exclusively as clean tranquil teal-blue sky with a gentle gradient from deep ocean blue overhead to luminous cyan below, only a few clouds at the far edges. This is intentional negative space for a separate title overlay. Reserve BOTTOM 33% as a quiet shaded dark deep teal and navy wooden platform in perspective for controls that will be added later, a few soft out-of-focus leaves on the extreme lower corners. It is essential that the center of the top third and bottom third are calm and empty. No border, no decorative frame, no floating icons.

ART: a hand-painted high-end storybook game poster with sculpted, polished, dimensional cartoon characters, luminous golden rim lighting from the upper right, rich teal shadows, beautifully painted fluffy peach clouds glowing behind the cat, big shapes, clean saturated colors, charming expressive personality and tactile details. Cinematic depth, atmospheric perspective, magical late afternoon sun. No photorealism, no flat vector outlines, no montage, no graphic overlays, no UI, no logo or text or watermark anywhere.
```
