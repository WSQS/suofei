# 索斐

索斐是一款个人诗集阅读应用。按朝代或标签找到作品，点开读原文，在「详情」里查底本、来源与异文。有个人笔记时，可以在诗页展开。

**[在线阅读](https://wsqs.github.io/suofei/)** · **[下载 Android APK](https://github.com/WSQS/suofei/releases/latest)** · **[当前版本、收录与验收范围](docs/status.md)**

Android 内置完整诗集，首次打开即可断网阅读。Web 首次访问需联网，站点资源和内容缓存完成后才能离线使用。清除站点数据或浏览器回收存储会影响离线阅读。

## 在本机阅读

在仓库根目录使用 Node.js（CI 使用 22）。预览仓库内置的真实诗集只需两条命令。第一条会更新本地预览文件 `web/content.json`。

```bash
node web/scripts/prepare-dev-content.mjs --from android/app/src/main/assets/content/content.json
node web/scripts/serve.mjs
```

打开 <http://127.0.0.1:8080/>，按 `Ctrl+C` 停止服务。修改过诗源时请按 [Web 指南](web/README.md)重新编译。Android 的构建、单测和签名边界见 [Android 指南](docs/android.md)。

## 内容与开发

首批《古诗十九首》取《文选》卷二十九李善注本。正文保留选定底本的读法，另见[通行读法对照](docs/sources/modern-readings.md)与[逐篇来源记录](docs/sources/)。作品按一诗一文件维护，编译器将 Markdown 转为两端共用的 `content.json`。

| 要做的事 | 从哪里开始 |
|---|---|
| 增补或校订作品 | [录入指南](docs/content-intake.md) · [诗源](content/poems/) · [内容契约](docs/design/content-contract.md) |
| 核对格式与测试 | [编译工具](tools/) · [Schema](schema/) · [测试](tests/) |
| 开发阅读界面 | [Android](docs/android.md) · [Web](web/README.md) · [视觉规范](docs/design/visual-tokens.md) |
| 了解发布过程 | [发布指南](release/README.md) · [历次交付回执](docs/local-stage-delivery.md) |

```bash
npm ci
npm run check:content
node tools/check-bundled-content.mjs
npm test
```

`npm ci` 会按锁文件重建本地依赖。内置内容检查会说明哪些副本实际参与了比对。发布、签名密钥操作与设备安装各有单独的授权边界。

## 工程工作台

[产品共识](CONTEXT.md) · [工作约定](AGENTS.md) · [接口决定](docs/interface-decisions.md) · [评审规则](docs/review-gates.md)

本项目沿用 `engineering-workflow` 的工作项结构。[工作项图](items/graph.md)记录依赖，`items/<项>/item.md` 保留选择和依据，`current-version.md` 对应 [docs/status.md](docs/status.md) 的「当前可运行版本」。实现和契约留在各自目录。

原型在各项的 `prototypes/`，完成一轮后连同说明、图片与自检脚本一并移入该项的 `history/`。归档前先核对调用路径。根目录的 [prototype/css/theme-tech.css](prototype/css/theme-tech.css) 仍是 Web 测试与发布检查的输入。[历史记录](docs/history/)保留当时的判断和验收证据。

## 许可

仓库尚未指定许可证，默认保留所有权利。每篇作品的来源与权利情况需分别核对。
