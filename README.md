# 《山海鎏金录》— 小红书 3D WebGL 全息山海经神兽抽卡小工具

一款 100% 纯离线运行的国风 3D 全息典藏卡牌小红书小工具（ES2017 / Chrome 61 严格兼容，无构建依赖、零外部 CDN）。

- **小红书 App ID**：`6b0013a453ca3e00150c0516`
- **当前版本**：`v1.1.0`（20 只《山海经》神兽：`4 SP` · `6 SSR` · `6 SR` · `4 R`）
- **给 Claude 的完整接手开发指南**：请直接阅读根目录的 [`CLAUDE.md`](./CLAUDE.md)

## 核心特性

- **真 3D 金属厚卡全息渲染（`dist/js/tarot-webgl.js`）**：圆角金属厚卡建模、拉丝鎏金倒角侧壁、Sobel 微浮雕法线、4 种微蚀刻光栅底纹（星轨/日冕/水波/几何）、双相位虹彩箔光、主体保护遮罩、十字星闪与电影级破封/蓝光逆转演出（支持 Canvas 2D 优雅降级）。
- **手绘祈福符印召唤（`dist/js/talisman.js`）**：在星坛亲手绘符触发开卡与保底机制。
- **二十神兽图鉴 & 养成闭环（`dist/js/app.js` / `cards-data.js`）**：每日签到、山海经问答赢券、重复卡化灵韵兑换指定神兽、一键保存高清典藏海报（`dist/js/poster.js`）。
- **小红书容器原生集成（`dist/js/xhs-bridge.js`）**：安全区与右上角胶囊避让、原生关注作者（`followAuthor`）、相册存图（`writeTempFile` + `saveImageToPhotosAlbum`）、带图发评论与发笔记、9.46+ 本地 Storage 持久化。

## 快速开始

```bash
# 本地浏览器预览
python -m http.server 8080 -d dist

# 或启动小红书小工具模拟器
redapp dev --dir "./dist" --agent

# 运行静态合规自检并打包上传用 ZIP（生成 shanhai-cards.zip）
node scripts/build-zip.mjs
```

## 目录说明

- `dist/`：可直接打包上传至小红书创服平台的静态小工具产物
- `raw-art/`：21 张 3K 无损原图 PNG（20 只神兽 + 卡背）
- `scripts/build-zip.mjs`：ES2017/CSP/外链自检与根目录平铺 ZIP 打包脚本
- `CLAUDE.md`：给 Claude 的架构说明、容器红线与 `v1.2.0` 优化路线图
