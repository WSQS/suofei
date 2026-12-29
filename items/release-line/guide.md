# 索斐发布指南

[当前版本与回执](item.md#当前可运行版本) · [工作流](../../.github/workflows/release.yml) · [构建脚本](../../release/build-release.mjs) · [就绪检查](../../release/check-ready.mjs) · [同应用版本刷新](same-app-content-refresh.md)

## 选择发布方式

正式发布从 `v<应用版本>+content-<YYYY.MM.DD.N>` 形式的 Git tag 读取两个版本。内容版本按年、月、日、序号逐段比较，`N` 从 1 起。用新版本演练，旧回执中的 tag 只供查证。

**推送发布 tag 会直接启动正式发布。** 工作流检出 `refs/tags/<tag>`，核对它与检出时的 `origin/master`、`HEAD` 及构建清单中的提交一致。以 tag 和线上版本选择模式。

| 情形 | 判定与检查 | 采用的模式 |
|---|---|---|
| 应用升版 | Web 两处 `APP_VERSION`、Android `versionName` 和 tag 对齐，应用版本、`versionCode` 和内容版本递增，允许作品数不变 | `release` |
| 同应用版本刷新内容 | 应用版本和 `versionCode` 保持不变，内容版本递增且新增作品，仍重新打包 APK | `same-app-content-refresh` |

手动运行时从 `master` 选择已有的候选 tag，默认 `mode=auto`、`dry_run=true`。指定上表中的模式时，若与自动判断不同则停止。干跑会构建正式签名 APK，运行检查并保存核对材料，跳过 Release 和 Pages。`dry_run=false` 才会手动发布。干跑不能取消推送 tag 已触发的正式发布。推送前可先做下方的本地演练。

构建前，工作流将 tag 中的两个版本与线上 `app/config.js`、`content/latest.json` 比较。构建后，两种模式都重新[核对线上基线](../../release/lib/published-baseline.mjs)。根据线上两个版本精确定位 Git tag，核对 Android 版本、旧站资源、内容快照和摘要。请取齐历史 tag。证据缺失或冲突会阻止发布。失败后留下的 tag 仍参与构建时的内容版本防回退检查。

两种方式都保留已发布作品，逐首执行[改动限制](same-app-content-refresh.md)。同版本刷新另核对应用代码与旧站资源。当前只验证同一格式 v3 下的升级，`minAppVersionCode` 为 `5`，即使应用升版也要保留旧客户端的内容更新能力。

## 本地演练

以下命令从仓库根目录运行，使用 Bash、Node.js 和 Git。先按[根目录说明](../../README.md)安装依赖。构建时会尝试读取线上 `content/latest.json`。本地演练可用 `SUOFEI_SITE_URL` 指向完整的测试站点根。正式检查始终使用 Android 客户端配置的站点。`--online` 控制 Gradle 依赖下载。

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

同应用版本刷新时，给**构建与检查两条命令**都加 `--same-app-content-refresh`。同一批重复演练请使用新的 `--out`，保留原产物和检查报告。构建时的内容版本下限取可用证据中最高者，包括历史 tag、已提交的内置内容、已有清单、线上版本与显式 `--previous-version`。按脚本规则排除本次自身，指定更低的基线不能绕过递增约束。

## 核对产物

下列路径相对于 `--out`，默认目录是 `release/out/`。脚本复制 Android 工程，在副本里注入内容和构建。产物路径由 [artifacts.mjs](../../release/lib/artifacts.mjs) 定义。

| 路径 | 用途 |
|---|---|
| `dist/content.json` | 一次编译得到的压缩内容，供下列副本逐字节核对 |
| `web/` | Pages 站点根，含 `content.json`、站点资源及写入修订号的 `app/config.js` 和 `sw.js` |
| `web/content/latest.json`、`web/content/<版本>/content.json` | Android 更新清单和快照。清单包含 SHA-256，无独立摘要文件 |
| `apk/suofei-<内容版本>.apk` | CI 正式签名 APK。开发包文件名另带 `-debug`，内置路径为 `assets/content/content.json` |
| `release-manifest.json`、`.work/` | 构建清单、工作副本与日志 |
| `release-notes.md`、`release-review.md` | CI 正式检查通过后生成的公开正文和核对稿，随 Actions 产物保存 |

`check-ready.mjs` 核对两处应用版本、两处内容修订、清单、同源内容与 APK 身份及签名。两种模式都用真实旧站执行浏览器升级验证，并运行 Android JVM 和 Markdown 对照测试。

正式检查要求所有适用项通过。`--skip-live` 仍联网核对旧站，`--live-only` 只核对构建清单、基线并运行三项测试。这两种局部诊断都无法取得 `ready=true`。**开发签名演练即使退出码为 0，结论仍是 `ready=false`**，详见[就绪判定](../../release/lib/readiness.mjs)。

## 发布说明

[生成器](../../release/lib/release-notes.mjs)直接比较就绪检查核验过的线上快照与本次诗集，列出作品、朝代、来源路径或排序变化。构建清单的 `previousVersion` 只用于防回退。正文保留更新方法、兼容要求和验证范围，末尾按合并顺序列出本次所有 PR 及链接。核对稿另附新旧内容摘要、提交范围和已发布作品的变动字段。

工作流分页读取合入 `master` 的 PR，用合并提交逐个匹配线上版本至候选版本之间的第一父链。旧版提交不在该链上或合并记录无法核实时，停止发布。历史直接提交可从核对稿的比较链接查看。

两种模式都可在发布准备 PR 中加入 `release/notes/<内容版本>.md`，例如 `release/notes/2026.12.29.1.md`。只写经核对的功能变化或特别提醒，正文会原样插入这段 Markdown。无需重复版本号、作品统计和 PR 列表。没有补充时照常生成。旧版整篇模板和专稿仅供查证。

## 正式发布与核验

公开推送、发布和签名密钥操作须单独授权。CI 使用 Node.js 22、JDK 17、Android SDK 36 和固定签名。构建以发布提交的时间固定 JSON 的 `generatedAt`。

1. 全部检查通过后，[发布脚本](../../release/publish-release.mjs)再次核对远端 tag 和 `master` 仍指向本次提交，创建或复用对应 Release。新 Release 先以草稿上传 `suofei-<内容版本>.apk` 和 `suofei-<内容版本>.json`。JSON 直接取 `dist/content.json`。核对正文、附件名称、状态、长度和 SHA-256 后公开，随后部署 Pages。
2. 若上传中断且候选仍符合发布条件，重跑时复用一致的附件，只补缺失项。已有正文或附件冲突、摘要缺失时保留原件并停止。重建的 APK 也须逐字节相同。若该内容版本已上线，版本递增检查会阻止重发。
3. 两项服务生效可能有延迟，目前没有跨服务自动撤销。发布后分别读回站点、更新清单、快照和两份附件，核对版本、签名与内容。保留 Actions 与 Release 记录，参见[发布完成标准](item.md#怎样判断发布完成)。

Pages 只保留本次部署的更新快照，旧快照地址可能返回 404。至 `2026.10.23.4` 为止的 Release 只附 APK，不补传 JSON。签名和恢复背景见 [CI 记录](ci-and-signing.md)与[密钥恢复说明](signing-key-recovery.md)。
