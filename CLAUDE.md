# CLAUDE.md — 《山海鎏金录》接手开发与优化指南

> 本文档专供 **Claude** 接手持续迭代 **《山海鎏金录》**（小红书 3D WebGL 典藏全息神兽抽卡小工具）使用。改动任何代码前请先通读本指南与红线约束。

---

## 1. 项目概况与线上元数据

- **小工具名称**：`山海鎏金录`
- **小红书 App ID**：`6b0013a453ca3e00150c0516`（生产环境 `prod`，三方来源 `thirdAgent`）
- **当前已送审版本**：`v1.1.0`（已从初版 10 只神兽扩充至 **20 只神兽**，含 4 SP / 6 SSR / 6 SR / 4 R；下次迭代请递增至 `1.2.0`）
- **核心卖点**：
  1. **真 3D WebGL 金属厚卡全息引擎**（`dist/js/tarot-webgl.js`）：圆角挤出金属厚卡、正反双面+拉丝鎏金倒角侧壁、Sobel 线稿微浮雕法线、4 种微蚀刻底纹（星轨/日冕/丝绸水波/古典几何）、双相位虹彩箔光、保守主体保护区遮罩、锚定十字星闪与前后景粒子。
  2. **高仪式感抽卡与破封演出**（`dist/js/talisman.js` + `tarot-webgl.js`）：手绘祈福符印、二十八星宿法阵、封条爆裂碎片、540° 螺旋升空、蓝光逆转闪电（保底/逆袭爽点）。
  3. **完整养成与社交闭环**（`dist/js/app.js` + `poster.js`）：抽卡券与保底机制、灵韵兑换、每日签到、山海问答赢券、20 兽图鉴、高清战报/单卡海报生成（支持一键存相册、发评论区、发小红书笔记）、原生关注作者。

---

## 2. 目录结构与模块职责

```text
shanhai-cards/
├── CLAUDE.md                  # 本开发指南（Claude 自动加载）
├── README.md                  # 项目说明、本地调试与打包提审步骤
├── scripts/
│   └── build-zip.mjs          # 一键静态合规自检 + 打包 shanhai-cards.zip（index.html 位于 zip 根）
├── raw-art/                   # 21 张 3K 无损原图 PNG（20 神兽 + 1 卡背，保留供二创/重裁）
└── dist/                      # 小红书小工具静态交付目录（打包此目录内容，不可多套一层 dist/）
    ├── index.html             # 单页入口（经典外链脚本，无内联 script / onclick）
    ├── css/
    │   └── style.css          # Chrome 61 基线样式 + 安全区变量
    ├── img/                   # 21 张 768×1024 压缩 JPG 贴图（总计约 2.4 MiB）
    └── js/
        ├── xhs-bridge.js      # 小红书容器桥接（windowInfo、Storage、相册、评论、发笔记、关注作者、震动）
        ├── cards-data.js      # 20 只神兽档案、稀有度配置、shader 材质参数与山海问答库
        ├── tarot-webgl.js     # 3D WebGL 金属厚卡建模、全息着色器、粒子与破封演出（含 Canvas 2D 降级）
        ├── talisman.js        # 祈福画符 Canvas 2D 交互与粒子轨迹
        ├── poster.js          # Canvas 2D 高清宣纸/暗金战报与单卡典藏海报生成器
        └── app.js             # 主状态机（intro/summon/claim/hub）、存档、保底、图鉴、签到与问答
```

---

## 3. 小红书小工具容器硬红线（改代码必守！）

小红书小工具运行在**完全离线、严格 CSP 的受限 WebView 容器**里，最低兼容基线为 **Android 8.1 Chrome / WebView 61** 与 **iOS 18.4+ Safari**：

1. **零联网 & 零外链**：
   - 严禁 `fetch`、`XMLHttpRequest`、`WebSocket`、外部 CDN、外部图片/字体/音频 URL；所有资源必须放在 `dist/` 内用相对路径 `./...` 引用。
2. **严格 CSP**：
   - 严禁内联 `<script>...</script>`、严禁 HTML 行内事件 `onclick="..."`、严禁 `eval()` / `new Function()` / `WASM` / `Web Worker`；
   - 严禁 `type="module"` 与 `import` / `export`，必须保持经典 `<script src="./js/xxx.js">` 按依赖顺序加载并通过 `window` 命名空间协作。
3. **ES2017 / Chrome 61 语法基线**：
   - 本项目无打包转译链，直接交付源码，**严禁使用 ES2018+ 语法**：禁用可选链 `?.`、空值合并 `??`、对象展开 `{ ...obj }`、`String.prototype.replaceAll`、`Array.prototype.at`、`Object.hasOwn`、`structuredClone`。
4. **CSS Chrome 61 基线**：
   - **禁用** Flexbox `gap` 作为唯一间距实现（请用子项 `margin` 做基线）；基础 Grid 可用 `grid-gap`；
   - **禁用** `aspect-ratio`、`clamp()`、`min()`/`max()`、`dvh`/`svh`、`:has()`、`inset` 逻辑属性作为唯一布局；全屏高度用 `100vh` + JS 维护 `--app-height`。
5. **禁用 Web API 与替代写法**：
   - 禁用 `navigator.clipboard` / `document.execCommand('copy')` → 用 `user-select: text` 引导长按复制；
   - 禁用 `<a download>` / blob 下载 → 必须通过 `XHSBridge` 调用 `writeTempFile` + `saveImageToPhotosAlbum`，并保留弹窗长按保存兜底；
   - 禁用 `window.open`、`window.prompt`、`DeviceMotionEvent` / 陀螺仪传感器（3D 卡面倾斜必须用触摸/拖拽手势驱动，不可依赖摇一摇或陀螺仪！）。
6. **真机安全区与右上角原生胶囊避让**：
   - iPhone 真机右上角有小红书原生 `··· ⊙` 胶囊按钮，**严禁在顶部最右上方放置可点击按钮**；务必保持顶部胶囊留白并通过 `getWindowInfo()` 写入 `--safe-top` / `--safe-bottom`。
7. **WebGL 移动端性能预算**：
   - `DPR` 限制在 `min(devicePixelRatio, 1.5)`（低端机降到 `1`），单张纹理边长 `<= 2048`（当前贴图 `768×1024` 非常健康）；
   - 页面切后台时必须通过 `visibilitychange` 暂停 `requestAnimationFrame`；
   - 必须保留 `webglcontextlost` / `webglcontextrestored` 处理与 Canvas 2D 降级路径；
   - **切忌**在渲染循环每帧做 `toDataURL()` / `readPixels()` 或频繁分配大对象。
8. **打包规范**：
   - `index.html` **必须直接在 ZIP 根目录**，禁止多包一层 `dist/`；总 ZIP 建议控制在 `< 4 MiB`（平台硬上限 10 MiB）。

---

## 4. 扩充神兽与美术管线规范

如需继续扩充神兽（例如从 20 只扩到 30 只）：
1. **原图存放**：无损原图放入 `raw-art/`；
2. **线上贴图压缩**：统一裁剪/缩放到 `768×1024`（3:4 竖版）、JPEG `quality=85~90`（单张控制在 `80–150 KiB`），命名如 `ssr_xxx.jpg` 放入 `dist/img/`；
3. **注册数据**：在 `dist/js/cards-data.js` 的 `CARDS` 数组中新增条目，重点调优 `shader` 参数：
   - `patternType`：`0`=星轨 Cosmos、`1`=放射日冕、`2`=丝绸水波、`3`=古典几何；
   - `metalColor`：归一化 RGB `[r, g, b]` 控制鎏金/冷银/青玉底色；
   - `studioBg`：`[内晕暗色, 边缘深色]` 控制摄影棚聚光氛围；
   - `protectCenter`：`[cx, cy, rx, ry]` 保护神兽面部/主体不被过强虹彩箔光糊脸；
   - `anchors`：最多 5 个 `[u, v]` 锚点放置 4 芒十字星闪（放在瞳孔、宝珠、焰尖等高光处）。

---

## 5. 本地验证、打包与小红书提审命令

### 本地调试
```bash
# 任选静态服务器预览（例如 Python 或 Node）
python -m http.server 8080 -d dist
# 或使用小红书官方本地模拟器（Node 20+）
redapp dev --dir "./dist" --agent
```

### 一键自检与打包
```bash
node scripts/build-zip.mjs
```
该脚本会自动校验：JS 语法（`node --check`）、禁调 API / 外链 / ES2018 语法扫描、资源路径完整性，并把 `dist/` 内容平铺打成根目录直接含 `index.html` 的 `shanhai-cards.zip`。

### 小红书 CLI 提审新版本（如 `v1.2.0`）
> 注意：送审前**必须**先生成预览二维码让用户真机扫码确认「预览通过，可以送审」后才可执行 `submit --confirm`！

```bash
# 1. 上传新代码包（upload 不带 --source）
redapp upload --file "./shanhai-cards.zip" --type pkg --dry-run --agent
redapp upload --file "./shanhai-cards.zip" --type pkg --confirm "<PLAN_HASH>" --agent

# 2. 生成手机预览码（preview.json 填入新的 pkgFileId 与 md5，version 填 1.2.0）
redapp preview --source thirdAgent --file "./preview.json" --dry-run --agent
redapp preview --source thirdAgent --file "./preview.json" --confirm "<PLAN_HASH>" --qr-out "./preview-qr.png" --agent

# 3. 用户扫码确认通过后，送审新版本（submit.json 带上 appId: "6b0013a453ca3e00150c0516" 和 version: "1.2.0"）
redapp submit --source thirdAgent --file "./submit.json" --dry-run --agent
redapp submit --source thirdAgent --file "./submit.json" --confirm "<PLAN_HASH>" --agent

# 4. 查询审核状态
redapp status --source thirdAgent --app-id "6b0013a453ca3e00150c0516" --agent
```

---

## 6. 给 Claude 的优先优化方向建议（`v1.2.0` Roadmap）

1. **3D 卡面光学质感再升级**：在 `tarot-webgl.js` 中为 `SP / SSR` 增加更细腻的微表面菲涅尔边缘鎏金高光、卡背星图暗纹呼吸光，并优化低端机自动降档帧率稳定性。
2. **手势阻尼与微音效（WebAudio 零体积合成）**：为抽卡画符、破封爆裂、蓝光逆转、翻卡看背增加纯离线 WebAudio 古琴/金石/玉磬音效（默认提供静音开关，且遵守 `visibilitychange` 静默暂停）。
3. **社交裂变与晒图转化**：优化 `poster.js` 典藏海报（例如新增「本命守护神兽签」或「集齐进度博物馆展墙」模式，底部统一使用 **「点击下方小工具」** 引导词，严禁写「左下角」）。
4. **内容扩充与玩法深度**：增加神兽羁绊图鉴加成（例如集齐「四象」或「祥瑞双绝」解锁专属称号与额外抽卡券），进一步拉高小红书小工具留存与二次传播。
