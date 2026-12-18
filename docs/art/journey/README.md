# 冒险仓库 · 信使素材库

![封面和三个实战场景](gameplay.jpg)

新版运行时共使用 8 张图片。角色、场景和 UI 都为本次改版编写，矢量造型保留在源码里。图中画面由本机 WebKit 使用实际游戏逻辑和手机尺寸渲染。

## 角色与道具

![信使、怪物和道具分解](actors.png)

[透明动作图集](../../../weixin/assets/actors.png) 含 48 格。每格 192 × 192，按 8 列、6 行排列，脚底中心为定位点。第 0–15 格为小猫信使四个方向的待机、左右脚和推箱动作，第 16–39 格为六种怪物各四帧。第 40–43 格为四个方向的眨眼动作，第 44–47 格为炸弹、樱桃、爱心和靴子。封面的[跃起动作](../../../weixin/assets/courier.png)单独保留 576 × 576 的透明图。

[角色源文件](../../../weixin/scripts/actors/)按信使、怪物、道具和通用绘制函数组织。运行时调用 [drawActor](../../../weixin/js/actors.js) 选择动作帧。修改怪物时注意同步 [AI](../../../weixin/js/monster-ai.js) 和游戏内图鉴。

## 地形和布景

![地形与物体](../../../weixin/assets/landscape.png)

[场景图集](../../../weixin/assets/landscape.png) 共 64 个格位，含 32 个地面变体和 32 个物体及装饰格位。装饰格位里包括缩放变体和备用造型。每格步长 184 像素，绘制区域 180 × 180。每个主题占两行，上行为地面，下行为物体。四个世界的可推箱都使用橙黄色交叉木条。岩石、树和晶簇表示固定障碍。地面颜色和裂纹只作装饰。

| 布景 | 图集行号，从 0 起 | 地标 | 氛围 |
| --- | --- | --- | --- |
| [翠风森林](../../../weixin/assets/vista-0.jpg) | 0、1 | 风旗城堡、草坡 | 萤光、溪水 |
| [樱花庭院](../../../weixin/assets/vista-1.jpg) | 2、3 | 朱红山门、樱树 | 花瓣、荷塘 |
| [极光雪境](../../../weixin/assets/vista-2.jpg) | 4、5 | 雪峰、冰晶城堡 | 极光、飘雪 |
| [熔火地狱](../../../weixin/assets/vista-3.jpg) | 6、7 | 火山、黑曜石 | 熔岩、余烬 |

[封面远景](../../../weixin/assets/valley.jpg) 长 2880 像素，世界远景各为 1280 × 1320。绘制时分别适配顶部和底部，棋盘有独立的等比变换。高亮、预警、命中特效、按钮和标题由 Canvas 实时绘制。源文件见 [地形](../../../weixin/scripts/landscape.js)、[布景](../../../weixin/scripts/vistas.js)、[棋盘](../../../weixin/js/playfield.js)、[界面](../../../weixin/js/ui-controls.js)。

## 重新生成

日常运行使用现成图片，无需安装图形依赖。改动美术源码时，可在仓库的 weixin 目录执行以下命令。角色图集构建会检查每个格位的透明外沿，防止动画串色。

```sh
npm install --prefix /tmp/ofb-art-world sharp@0.35.6
npm install --prefix /tmp/ofb-art-cat sharp@0.35.5
NODE_PATH=/tmp/ofb-art-world/node_modules node scripts/landscape.js
NODE_PATH=/tmp/ofb-art-world/node_modules node scripts/vistas.js
NODE_PATH=/tmp/ofb-art-cat/node_modules node scripts/actors/build.js
NODE_PATH=/tmp/ofb-art-cat/node_modules node scripts/actors/preview.js
npm test
npm run check
```

原始像素素材仍在 [Resources](../../../Resources/)，上一版主题图已移至 [reference-v3](../reference-v3/)。12 个音乐与音效文件沿用原工程，推箱、胜利、失败三段音频去掉了解码器误识别的尾部数据。已比对清理前后解码出的 PCM，采样相同。
