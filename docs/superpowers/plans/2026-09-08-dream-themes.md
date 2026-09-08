# 明亮梦幻主题实施计划

目标：面向 8 岁儿童，冰雪使用明亮冰蓝/薄荷/柔紫，地狱改为桃色/珊瑚/暖金的友善火山童话。按用户直接实施、不再问问题的要求执行。

架构：内置 image_gen 逐张编辑六张 JPEG，沿用原图集 alpha 和 UV。仅修改主题配色与主题结算遮罩，不改原 C++、Resources、正常模式、尺寸、Z、地图或规则。重绘能够改变焦黑森林的氛围，单纯曝光无法做到；无需重做布局。

- [x] 六张主题素材编辑、查看，保存到 weixin/assets/themes 原引用位置，记录提示词。
- [x] 在 weixin/tests/icon-ui.test.js / themes.test.js 建立明亮留白和柔和遮罩失败测试，再修改 themes.js / game-scene.js / scene-manager.js 对应绘制属性，正常主题不变。
- [x] npm test、npm run check、git diff --check；浏览器检查两主题游戏及结算、原 alpha 和完整教程。
- [x] 更新美术与交付记录，导出独立 ZIP 并验证。不提交、上传或发布。
