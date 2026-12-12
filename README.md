# Wildfire Pulse（野火看盘）

个人美股恐慌、回撤与事件投研看板（精简 12 栏目全实装版，支持本地运行与零成本公网分享）。

## 本地运行

```bash
# 1. 拉取最新美股数据并编译紧急静态快照
npm run update

# 2. 启动本地服务（默认 http://127.0.0.1:4173）
npm start
```

- 交互式主站：`http://127.0.0.1:4173/`
- 零依赖紧急静态快照：`http://127.0.0.1:4173/static-snapshot.html`

## 零成本公网分享给朋友

本项目前端采用静态优先架构（直接读取 `./data/market-snapshot.json`），无需购买服务器：

### 方式一：GitHub Pages（推荐，全自动定时更新）
1. 将 `wildfire-pulse` 推送到你的 GitHub 仓库。
2. 在仓库 **Settings → Pages → Source** 中选择 **GitHub Actions**。
3. `.github/workflows/update-market-data.yml` 会在美股交易时段每 30 分钟及收盘后自动运行 `npm run update` 并部署 `public/` 目录，把生成的 `https://<你的用户名>.github.io/<仓库名>/` 链接发给朋友即可。

### 方式二：Cloudflare Pages
1. 在 Cloudflare Pages 连接你的 GitHub 仓库。
2. 构建命令留空，输出目录填 `public`。
3. 配合 GitHub Actions 定时提交 `public/data/market-snapshot.json`，Cloudflare Pages 会自动触发重新部署。
