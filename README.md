# 星际电梯：直达月球 · 抖音小站

竖屏 Canvas 2D 互动作品（极简科幻 · 纪念碑谷几何风），目标是[抖音小站 Doubridge](https://creator.douyin.com/doubridge/)，不是抖音开放平台的独立小程序。`game/` 是工程根目录，不能直接压缩源码投稿。

点一下放下太空舱。首层静止，之后磁力缆开始摆动。普通对接爬升 250 m；与下层中心的偏移小于舱宽的 10% 时算完美对齐，连续完美分别得 50、75、100… 分，舱体亮起对接光环。失误脱轨，第三次信号丢失结算。点「全屏挑战」进入详情时保留本局，点「再来一局」重置本局。顶部 HUD 展示高度米数与 3 格护盾。

## 开发与交付

先按[官方创作指引](https://creator.douyin.com/doubridge/portal/guide)安装并授权 CLI。下列命令从仓库根目录执行。本次使用 CLI 1.3.1、SDK 3.0.0、Node 24 和本地 Chrome；游戏本身不依赖 npm 或 CDN。

```sh
node --test test/*.mjs
douyin-interact-bridge-cli check game --json
douyin-interact-bridge-cli pack game --out tower_mobile.zip --json
douyin-interact-bridge-cli preview tower_mobile.zip --selftest-browser auto --scene feed --actions test/feed.json --dpr both --json
douyin-interact-bridge-cli preview tower_mobile.zip --selftest-browser auto --scene detail --dpr both --json
```

交互试玩可用 `douyin-interact-bridge-cli preview game`。独立浏览器静态服务只适合看画面和试手感，不能替代小站的切页、音效与云存档。投稿前在小站上传作品包、扫码真机检查；上传和投稿是两个独立步骤。

## 实现与测试边界

- `game/tower.js` 移植自 [iamkun/tower_game](https://github.com/iamkun/tower_game/tree/c6fa84afe179b661fa71cf7cc8788d0c47ca2875) 的 `src/block.js`、`src/utils.js` 和 `src/animateFuncs.js`。保留碰撞分类、分段摆速、计分和生命规则；将 CoolJS 的逐帧状态改为独立物理模型，限制高层摆动范围并在边缘平移镜头。未沿用原网页的外链统计、微信分享、启动页或背景音乐。
- `game/main.js`、安全区、指针换算、云档和 SDK 基于小站官方模板。`game/scenes/` 共用游戏和渲染器，仅详情入口按场景显示。隐藏时停帧、停止短音效并清掉触点；恢复时重新调度。仅保存最高分，云档不可用时本次会话仍可玩。
- `game/art/` 为原创几何贴图（太空舱、发射台、磁力缆扣、星空天空）和离线生成的 44.1 kHz MP3；中文黑体是 Noto Sans SC Black（可变字重固定为 900）的字形子集，许可在 `game/fonts/`。上游代码的 MIT 许可随 `game/LICENSE.txt` 进入 ZIP，避免编译器移除注释。
- 自动化覆盖碰撞边界、连击、三次失误、重开、30/60/120 Hz 长局、取消手势与跨场景续玩。`test/feed.json` 在官方模拟器内点击自绘按钮，断言进入详情。
- CLI 对音频实例、画布、绘制上下文和字体加载的跨函数调用无法完整静态推断；振动在模拟器中为空实现。正式投稿前用真机检查声音、震动、中文字体、后台恢复、不同屏幕的安全区和跨会话最高分。
