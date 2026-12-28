# 索斐发布指南

[当前版本与回执](item.md#当前可运行版本) · [工作流](../../.github/workflows/release.yml) · [构建脚本](../../release/build-release.mjs) · [就绪检查](../../release/check-ready.mjs) · [同应用版本刷新](same-app-content-refresh.md)

## 选择发布方式

正式发布从 `v<应用版本>+content-<YYYY.MM.DD.N>` 形式的 Git tag 读取两个版本。内容版本按年、月、日、序号逐段比较，`N` 从 1 起。用新版本演练，旧回执中的 tag 只供查证。

| 情形 | 应用版本 | 触发方式和检查 |
|---|---|---|
| 应用升版 | Web 两处 `APP_VERSION`、Android `versionName` 和 tag 对齐，`versionCode` 递增 | 推送发布 tag 走 `release`，也可手动选择 `release` |
| 同应用版本刷新内容 | 应用版本和 `versionCode` 保持不变，内容版本递增，仍重新打包 APK | 仅 `workflow_dispatch` 显式选择 `same-app-content-refresh`。推送同版本 tag 触发的升版流程会停下 |

两种方式都要核对 `minAppVersionCode`。它表示能读取新内容的最低 Android 版本码，格式 v3 对应 `5`。同版本刷新还检查真实旧站点、基线 tag、应用源码和内容差异，适用于有新增作品且满足[改动限制](same-app-content-refresh.md)的批次。删改已发布正文、改变字段集或修改应用代码时需重新评估发布方式。

## 本地演练

以下命令从仓库根目录运行，使用 Bash、Node.js 和 Git。先按[根目录说明](../../README.md)安装依赖。构建默认会尝试只读获取线上 `content/latest.json`，可用环境变量 `SUOFEI_SITE_URL` 指向本机测试站点根。`--online` 控制 Gradle 依赖下载。

**只检查站点与内容**。使用全新的临时输出目录。`date` 从 UTC 日期和本地当天已有 tag 推导演练版本。构建仍检查版本递增，跳过 APK 的产物无法通过发布就绪检查。

```bash
out_dir="$(mktemp -d)"
node release/build-release.mjs --version-source date --skip-apk --min-app-version-code 5 --out "$out_dir"
```

**完整候选演练**。需事先准备符合上表的版本与源码、可访问的基线、[Android 开发环境](../android/item.md)、Chrome 或 Chromium（必要时设置 `CHROME_BIN`）。Android 单测会从构建副本向上查找诗源、规范和夹具，请在仓库内创建独立产物目录。下面以普通升版为例，`RELEASE_TAG` 由本次候选确定。无值时 Bash 会中止该命令。使用开发签名，不上传任何产物。

```bash
mkdir -p release/out
out_dir="$(mktemp -d release/out/candidate.XXXXXXXX)"
node release/build-release.mjs --tag "${RELEASE_TAG:?请先设置本次候选的完整 tag}" \
  --android-variant debug --min-app-version-code 5 --online --out "$out_dir" &&
node release/check-ready.mjs --out "$out_dir"
```

同应用版本刷新时，给**构建与检查两条命令**都加 `--same-app-content-refresh`。同一批重复演练请使用新的 `--out`，保留原产物和检查报告。版本基线取可用证据中最高者，包括已发布 tag、已提交的内置内容、已有清单、线上版本与显式 `--previous-version`。按脚本规则排除本次自身，指定更低的基线不能绕过递增约束。线上读取失败时查看具体未核项。

## 核对产物

下列路径相对于 `--out`，默认目录是 `release/out/`。脚本复制 Android 工程，在副本里注入内容和构建。产物路径由 [artifacts.mjs](../../release/lib/artifacts.mjs) 定义。

| 路径 | 用途 |
|---|---|
| `dist/content.json` | 一次编译得到的压缩内容，供下列副本逐字节核对 |
| `web/` | Pages 站点根，含 `content.json`、站点资源及写入修订号的 `app/config.js` 和 `sw.js` |
| `web/content/latest.json`、`web/content/<版本>/content.json` | Android 更新清单和快照。清单包含 SHA-256，无独立摘要文件 |
| `apk/suofei-<内容版本>.apk` | CI 正式签名 APK。开发包文件名另带 `-debug`，内置路径为 `assets/content/content.json` |
| `release-manifest.json`、`.work/` | 构建清单、工作副本与日志 |

`check-ready.mjs` 会核对同源内容、版本、签名等，并执行 Web 端到端、Android JVM 和 Markdown 对照测试。逐项检查结果与跳过原因。**开发签名演练即使退出码为 0，结论仍是 `ready=false`**，详见[就绪判定](../../release/lib/readiness.mjs)。已知静态校验遗漏 `sw.js` 单独出现的修订号偏差，仍需核对两份产物中的修订号与清单一致，详见[已发布版本](item.md#当前可运行版本)。

## 正式发布与核验

公开推送、发布和签名密钥操作须单独授权。CI 使用 Node.js 22、JDK 17、Android SDK 36 和固定签名。手动触发时 `dry_run=true` 仍执行构建与检查，跳过 Release 和 Pages 部署。正式手动发布使用 `dry_run=false`。

- 普通升版采用 [release-notes.md](../../release/notes/release-notes.md)。同版本刷新优先读 `release/notes/release-notes-same-app-<内容版本>.md`，没有专稿时使用[通用模板](../../release/notes/release-notes-same-app.md)。
- 工作流通过就绪检查后上传产物、创建或更新 Release 附件，再部署 Pages。两项服务生效可能有延迟。发布后分别读回站点、更新清单、快照和 APK，核对版本、签名与内容，并记录[交付回执](history/local-stage-delivery.md)。
- Pages 只保留本次部署的更新快照，旧快照地址可能返回 404。历史 APK 见对应 Release。签名和恢复背景见 [CI 记录](ci-and-signing.md)与[密钥恢复说明](signing-key-recovery.md)。
