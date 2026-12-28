# 索斐 Web 端

静态 HTML、CSS 与 JavaScript，浏览器直接加载。页面和内容由 Service Worker 一起缓存。[在线阅读](https://wsqs.github.io/suofei/) · [当前版本与验收范围](../release-line/item.md#当前可运行版本) · [早期实现与测试记录](history/web-2026-10.md)

## 1. 本机预览

在仓库根目录运行。预览仓库中已同步的版本可直接使用 [README 的两条命令](../../README.md)。要看修改后的诗源，使用以下命令。

```bash
npm run build:content
node web/scripts/prepare-dev-content.mjs --from dist/content.json
node web/scripts/serve.mjs
```

打开 <http://127.0.0.1:8080/>，`Ctrl+C` 停止。端口被占用时可加 `--port 8137` 并相应修改访问地址。`web/content.json` 是忽略提交的预览副本。显式传入 `--from` 可以避免在缺少产物时误看测试夹具。若仍看到旧内容，可换一个未用过的本机端口，或只清理该本机预览站点的缓存后刷新。

## 2. 页面与入口

| 路由 | 页面行为 |
|---|---|
| `#/`、`#/tags` | 目录的朝代和标签视图。各组默认收起，朝代显示首数，标签仅显示有成员的组，不显示数量。两个视图各自保存本次会话中的展开与滚动位置 |
| `#/p/<id>` | 诗页居中显示题名、作者信息和原文。行过长时优先按句读折行。笔记有内容才显示入口，展开在下方 |
| `#/p/<id>/detail` | 详情页展示底本、来源与详情文本。返回到该诗，再回原目录视图 |
| `#/about` | 关于页显示[共用字段](../../web/about-fields.json)，站点更新由浏览器管理 |

路由与版本常量在 [app/config.js](../../web/app/config.js)，导航在 [app/main.js](../../web/app/main.js)，视图在 [app/render.js](../../web/app/render.js)。分享链接使用完整的路径派生 ID 并做 URL 编码。单主题「静默终端」的样式见 [styles.css](../../web/styles.css)，图标与 favicon 采用不同图形。

## 3. 内容与顺序

[app/content.js](../../web/app/content.js) 读取独立的 `content.json`。使用[内容契约](../content-format/content-contract.md)的 v3 产物，顶层 `dynasties` 和 `tags` 都已排序。按诗数组的顺序浏览朝代，按 `tags[].members` 浏览标签。无标签作品仍在朝代页。有效产物不在客户端重排。历史异常数据的兼容处理见契约 §2.1.2。

## 4. 离线与更新

- [sw.js](../../web/sw.js) 预缓存站点资源和内容，命中当前版本缓存时优先读取缓存。单独请求内容让页面能先显示加载状态，失败时显示原因。
- 缓存名为 `pc-resources-<APP_VERSION>+<CONTENT_REVISION>`。两处常量分别在 `app/config.js` 与 `sw.js` 中。源码修订号为 `dev`，发布构建写入内容版本。同应用版本换内容也必须生成新的 `sw.js` 与缓存名。
- 新站点就绪后提示刷新，阅读过程中不主动刷新页面。Web 不读 Android 的 `content/latest.json`，也没有第二条独立的内容更新通道。

### 4.5 离线与存储限制

首次访问需要网络和成功的预缓存。Service Worker 需要 HTTPS 或本机可信地址，直接用 `file://` 打开无法验证。浏览器回收存储或清除站点数据会使离线副本丢失。用户暂不刷新时可能继续使用旧版。产品页面已移除早期调试面板。

## 5. 测试和部署

先准备上述真实内容，并按根 README 安装依赖。使用 Node.js 22 和本机 Chromium 或 Chrome，需要时将 `CHROME_BIN` 设置为实际的可执行文件路径。

```bash
node web/tests/e2e-cdp.mjs
node web/tests/md-conformance.mjs
```

测试自行启动本地服务和无头浏览器，输出到 `web/tests/artifacts/`。检查目录、返回、Markdown、缓存和更新等行为。发布检查另用真实旧版本作为同应用版本刷新测试的基准。正式部署使用[发布构建](../release-line/guide.md)的 `web/` 产物，直接上传源码目录会缺少已写入版本的站点和 Android 更新文件。

## Changelog

- 2026-12-28 将本机预览、缓存与浏览器验证归入本项。[宽度审计](../ui-responsive/width-audit.md)和[关于页截图](../ui-about/history/about-evidence/README.md)保留在对应的界面工作项。
