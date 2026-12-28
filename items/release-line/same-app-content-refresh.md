# 同 app 版本的内容刷新（`--same-app-content-refresh`）

> 2026-10-16 建立。起因是用户的一句话，分两轮：
>
> 1. 「先把内容更新吧，也就是版本号不变只更新内容吧」
> 2. 「不对，应该更新 Release 和 apk，这样下载新的 apk 不用联网；不用添加新的工作流，直接复用已有工作流」
>
> 本模式保持应用与结构版本不变，递增内容版本，重新制作完整 APK、站点和 Release。首次设计以 `0.1.3`、`versionCode 4`、格式 v2 为例。现行基准见[已发布版本](item.md#当前可运行版本)。早期「不发 APK」的理解已撤回，`--content-only` 会报错。

## 1. 这条路径是什么

一次「同 app 内容刷新」发布 ＝

| 产物 | 变不变 |
|---|---|
| `dist/content.json` / 站点 `content.json` / Android 快照 `content/<ver>/content.json` | **新**（`contentVersion` 递增，严格大于线上真值） |
| `content/latest.json`（Android 前馈清单） | **新**（`contentVersion`/`sha256`/`size` 新的；`minAppVersionCode` 显式写能读取本次格式的最低应用版本码，格式 v3 用 `5`） |
| APK | **重新打包**（内置新内容；**同版本号**——`versionName`/`versionCode` 一个都不动） |
| Release | **新建**（新 tag）；历史 Release 与旧 tag 的资产**不动** |
| 站点壳（HTML/JS/CSS） | 只有**内容修订协议**那几个文件（见 §7）；渲染/解析/样式/标记逐字节不变 |

**它不是什么**：

- 不是升版发布：应用版本与 `versionCode` **不变**，所以**不能**用默认（升版）模式的门来放行，
  也不能声称「应用更新了」。
- 不是「同一个版本号随便重发」：`contentVersion` 仍必须严格递增，缓存名仍必须变（见 §2）。
- 不是「不产 APK」：这一点是本文件第一版写错、被用户当场纠正的地方。

## 2. 为什么 Web 端**必须**换 `sw.js` 的字节

Web 的更新通道是 Service Worker。浏览器只在 **`sw.js` 的字节变化**时才去装新 SW。
站点缓存名原本只由 `APP_VERSION` 决定（`pc-resources-0.1.3`）。于是「同 app 版本重发新内容」会坏在两处：

1. `sw.js` 字节没变 ⇒ 浏览器不会装新 SW ⇒ **老缓存继续服务**，用户永远看不到新内容。
   而且**所有门都还是绿的**：内容产物是新的、哈希是对的、部署目录也好好的。
2. 就算硬塞一个新 SW，缓存名相同 ⇒ 新旧内容挤进**同一个** cache ⇒「壳与内容成对切换」这条保证破了
   （可能出现旧壳配新内容，或者两次部署的字节混在同一个 cache 里）。

由此定下的做法：

- 缓存名 = `<前缀><APP_VERSION>+<CONTENT_REVISION>`，即 `pc-resources-0.1.3+2026.10.16.26`；
- **前缀 `pc-resources-` 一个字都不动**：`sw.js` 的 activate 靠它认出「本前缀的旧 cache 才删」，
  改了前缀就会删错（或不再删自己的旧数据）；
- 仓库里的 `CONTENT_REVISION` 恒为 `dev`；**发布构建把产物里的那一份盖章成本次 `contentVersion`**
  （`release/lib/content-refresh.mjs: stampWebShell`，逐文件自检「恰好一处常量」＋写盘后读回核对
  ＋断言 `APP_VERSION` 一个字节都没变）。

## 3. 为什么 Android 也重打包（而不是只更新内容）

用户的理由很直接：**「这样下载新的 apk 不用联网」** —— 首次安装（或清除数据后冷启）就能读到新内容，
不必先连网拉一次。所以：

- APK 内置内容**与 `dist` 同源逐字节相同**（`apk-builtin-same-source` 真跑）；
- `versionName`/`versionCode` 不变 ⇒ 这是**同版本号重打包**；覆盖安装的合法性与签名一致性照旧由
  平台校验（同签名 + 同 code 允许 `-r` 覆盖）；
- `same-app-android-source-identical` 检查 `android/` 目录。内置 `app/src/main/assets/content/content.json` 必须更新，已跟踪的 `app/src/test/` 单独报告。未跟踪文件会被拦截。旧 README 的一次性例外见下文。

### 工程文档迁移

仅以 `v0.1.4+content-2026.10.23.4` 为基线时，允许删除 `android/README.md`。修改该文件、移动其他应用文件或更改构建配置仍会失败。

核对线上快照版本后，从每首旧作推导预期的 `source` 和 `detail`。只把[指定文件](../../release/lib/content-refresh.mjs)的 `docs/sources/` 前缀换成 `items/content-and-sources/sources/`，原文件名和周围文字必须相同。漏改也会失败。迁移与排序登记分别报告，[本次迁移](item.md#本次来源路径迁移)本身不满足新增作品的要求。更换基线后不再应用这些例外。

## 4. 门在两种模式下的对照

目标是让 `config.js`、`sw.js` 的 `CONTENT_REVISION` 和清单的 `contentVersion` 三者一致。**静态检查有一处漏检**。[`app-version-agree`](../../release/check-ready.mjs) 在比较修订号之前就返回了。单独把 `sw.js` 的内容修订改成旧值，下面两项版本检查都会放行。[构建读回](../../release/lib/content-refresh.mjs)和 [Web 端到端测试](../../web/tests/e2e-cdp.mjs)另有校验。修复与回归测试见[待办](item.md#发布检查与记录的限制)。

| 门 | 默认（升版） | 同 app 内容刷新 | 说明 |
|---|---|---|---|
| `app-version-agree`（两处常量 + tag 应用版本） | 跑 | 跑 | 检查应用版本，与内容修订号分开，见上方限制 |
| `app-version-bumped`（APP_VERSION 必须递增） | **跑** | **SKIP** | 本模式的定义就是「不变」⇒ 前提被取代；由 `same-app-app-version-unchanged` **正面断言**它 == 线上现值 == 基线 tag 里的值 |
| `apk-versioncode-bumped`（versionCode 必须递增） | **跑** | **SKIP** | 同上；由 `same-app-version-code-unchanged` 正面断言它 == 同 app 版本旧 tag 里的值 |
| `apk-present` | 跑 | **跑** | 本模式**确实产 APK** |
| `apk-builtin-same-source`（APK 内置 == dist == Web） | 跑 | **跑** | 最关键的一条 |
| `apk-identity`（包名 / versionCode / versionName） | 跑 | **跑** | 对照本次应用身份 |
| `apk-signing`（正式证书、非 debug） | 跑 | **跑** | debug 变体时如实标黄（不能用于正式发布） |
| `version-monotonic` / `same-app-content-bumped` | 前者跑 | 两条都跑 | 后者比**线上真值**（站点 `content/<ver>/content.json` 对应的已发布版本）与**基线 tag 的内容版本**，取严 |
| `same-app-baseline-tag` | — | 跑 | 挑「同 app 版本的旧发布 tag」（`v<应用版本>+content-*`，排除本次 tag，取内容版本最大者） |
| `same-app-android-source-identical` | — | 跑 | `git diff --no-renames --name-status -z <基线tag> -- android/` 分别核对内置内容、已跟踪的 JVM 单测和[旧 README 删除](#工程文档迁移)，不许未跟踪文件 |
| `same-app-web-source-scope` | — | 跑 | 已发布文件中：冻结集（`index.html`/`styles.css`/`app/content.js`/`app/render.js`）不许变；改动必须逐条登记在 `WEB_PRODUCT_CHANGE_ALLOWLIST`（带理由）；其余一律红 |
| `same-app-content-delta` | — | 跑 | 与线上已发布快照逐首逐字段比对，不删作品，确有新增，组名不删不乱序。除[指定的路径替换](#工程文档迁移)外，只接受 `PUBLISHED_POEM_FIELD_EDITS` 里逐首登记的**排序键**改动（只许 `orderInSource` / `tags[].orderInTag`，且标签 id/数量不许变；`orderInSource` 只放行「正整数 → 正整数」与「**null → 正整数**」——后者是必填键补齐的迁移方向，整数 → null 仍红）；登记了却没变（声明过期）也红 |
| `content-revision-stamped` | 跑 | 跑 | 比对 `config.js` 修订与清单，检查 `sw.js` 缓存名结构，不单独比对其修订值 |
| 三条真跑门（Web e2e / Android JVM 单测 / MD 契约对照） | 跑 | 跑 | 同 app 模式还**要求** e2e 拿到「真旧基底」才许跑（见 §6） |

结论行也分开：本模式只会写
**「结论：same-app 内容刷新就绪（APK 为同版本号重打包、内置 N 首；APP_VERSION x / versionCode y 未变，内容 A → B）」**，
不会写「三样产物就绪」，也不会混说成升版发布。

## 5. 一手来源（门去读谁，不读自我声明）

| 要证明的事 | 来源 |
|---|---|
| 应用版本没变 | 线上站点 `${BASE_URL}/app/config.js` 的 `APP_VERSION`（`release/lib/live-version.mjs`） |
| `versionCode` 没变 | **同 app 版本的旧发布 tag** 里的 `android/app/build.gradle.kts`（不写死数字 4） |
| 应用代码没变 | 同一个 tag 的 Git 树（Android 比较文件状态和路径，Web 对照部署清单） |
| 已发布内容是什么 | 线上已发布的内容快照 `content/<旧contentVersion>/content.json`（**不是**仓库里的内置副本） |
| 旧站点是什么字节 | 同一个 tag 的 `web/**`（`git show <tag>:web/<file>`，二进制原样） |

## 6. 同 app 版本旧包 → 新内容的更新链（实测口径）

Web 第 9 节使用旧 tag 的站点和线上已发布快照，在同一来源下切换到新的内容修订。先核对作品确有增加，旧作品、朝代次序和已有标签成员仍保留。朝代及其成员按当前诗源检查。2026-10-23 新增宋组，此后在已有朝代增补作品也能验证更新。

以下是最初 `0.1.3`、22 首的场景记录，当时的缓存名和提示语只适用于那轮验证。

- 旧包能**发现**新版本：它的逻辑是「有没有 waiting」，**不比较版本号**，所以同 app 版本也能发现；
- 旧包的提示会显示**两个相同的版本号**（`应用资源 v0.1.3，当前 v0.1.3`）——它不理解 `contentRevision`。
  这是**已发布包的固有限制**：新内容对它的意义就是「站点有新版本」，提示文案没有信息量但**发现与切换是安全的**。
  安全（同 cache 原子等待/切换、不裂）优先于文案完美。
- 新旧 cache ID 都记下来：旧 `pc-resources-0.1.3` → 新 `pc-resources-0.1.3+<修订>`；
  切换后 activate 只删**本前缀**的旧 cache；
- 新 cache 里壳与内容是**同一批**（读缓存里的 `content.json` 与 `app/config.js` 两个都断言）；
- 失败（预缓存取不到 `content.json` ⇒ install 失败）⇒ **保旧**：旧 SW 继续服务、旧内容还在、
  页面不出「有新版本」、半套的新 cache 里没有可用的 `content.json`；
- 不兼容（`formatVersion` 更高，能装上）⇒ **未接受时仍读旧内容**、页面不裂；接受之后如实报错
  （不是白屏、也不是新旧混排）；
- 离线（CDP 断网 + 关掉本地服务）重载仍读缓存里的新内容，不白屏、不报错。

## 7. 内容修订协议的改动清单（与基线 tag 的逐条差异）

这条路径对外声称「应用没变」。所以凡是**已发布文件**相对基线 tag 有变化，都必须能逐条说出「为什么属协议必需」。
当前清单在 `release/lib/content-refresh.mjs: WEB_PRODUCT_CHANGE_ALLOWLIST`（`same-app-web-source-scope`
门会逐条核对；以后纯内容刷新时这张表应当变空）：

| 文件 | 为什么必须改 |
|---|---|
| `web/sw.js` | 缓存名改成复合键（同 app 版本时必须换 SW 字节，否则浏览器不装新 SW）；新增 `CONTENT_REVISION` 常量；缓存报告里加 `contentRevision` |
| `web/app/config.js` | 新增 `CONTENT_REVISION`；`resourceCacheName(appVersion, contentRevision)` 的复合键派生 |
| `web/app/main.js` | 「有新版本」提示写明内容修订（同 app 版本时只说 `v0.1.3 → v0.1.3` 会误导）；并把修订带进内部诊断 `summary()` 供测试断言 |

**冻结不变**（改了就不是「只换内容」）：`web/index.html`、`web/styles.css`、`web/app/content.js`、`web/app/render.js`。
`web/tests/**`、`web/scripts/**`、`web/fixtures/**` 不部署，按非发布文件报告。Android 差异检查见[工程文档迁移](#工程文档迁移)与[开发指南](../android/item.md)。

## 8. 发布与验证范围

- 复用 [.github/workflows/release.yml](../../.github/workflows/release.yml)。2026-10-19 起，`workflow_dispatch` 的显式 `mode` 选项会把 `--same-app-content-refresh` 传给构建和检查两步（见 §10）。
- 最初只在本机用 debug 签名演练。后续 [CI 已完成正式签名与发布](history/local-stage-delivery.md#release-2026-10-23-4)。
- **没有**在真机上安装/覆盖升级验证；模拟器上的同版本号覆盖安装是**另一条证据**，不等于真机。
- **没有**做「旧包理解内容修订」：0.1.3 的旧包看到的就是「站点有新版本」，文案无信息量。
- Android 应用内只检查内容更新，升级应用需要用户自行下载安装 APK。
- 不声称原子性：Pages 与 Release 的生效延迟由服务商决定。

## 9. 本地演练

前置环境、版本选择与命令见[发布指南](guide.md)。完整演练使用本批候选的 `RELEASE_TAG` 和新的输出目录。此模式在构建和就绪检查两步都必须显式指定。

```bash
mkdir -p release/out
out_dir="$(mktemp -d release/out/candidate.XXXXXXXX)"
node release/build-release.mjs --tag "${RELEASE_TAG:?请先设置本次候选的完整 tag}" \
  --same-app-content-refresh --android-variant debug --min-app-version-code 5 --online --out "$out_dir" &&
node release/check-ready.mjs --same-app-content-refresh --out "$out_dir"
```

同版本刷新还需真实旧基底和有效的新增内容，拿已发布版本重复执行会触发版本或内容差异检查。

## 10. CI 接线（2026-10-19）

### 10.1 只有 `workflow_dispatch` 能选这个模式

`push`（`v*` tag）**永远**走正常升版模式（`RELEASE_MODE` 落到 `release`）；`workflow_dispatch` 多了一个显式选项：

```yaml
workflow_dispatch:
  inputs:
    tag:  …          # 要发布的 tag（同时是 checkout 的 ref）
    mode: choice(release | same-app-content-refresh)   # 默认 release
    dry_run: boolean # 默认 true（要真发布必须显式 false）
```

### 10.2 四条硬要求（用户 2026-10-19 指定）落到哪一步

| 要求 | 落实处 |
|---|---|
| 1. checkout **显式取这次 tag 的 commit**，并校验 `RELEASE_TAG` ↔ `release-manifest.sourceCommit` ↔ `HEAD` 三者一致 | `checkout.with.ref = inputs.tag`（dispatch）／`github.ref_name`（push）；`校验 tag ↔ HEAD ↔ 模式` 与 `校验产物清单 ↔ tag ↔ HEAD` 两步，不一致即 exit 1（在建 Pages/Release **之前**） |
| 2. 新选项必须在**可 dispatch 的 ref** 上 | 先把本文件（及工作流）合进 `master` 再 dispatch；`push` 路径根本不读 `inputs`，所以**旧 tag/Release 不受影响** |
| 3. 同一 tag 的两次 run：只有「显式 same-app + `dry_run=false` + 全 ready」能碰 Pages/Release/`latest` | ① 正常模式在**构建前的 preflight 就红**（「应用版本已有别的发布 tag ⇒ 这不是升版，请用 dispatch 选 same-app」），**不构建、不部署**；② 发布步骤的 `if` 同时要求 `push` 或（dispatch 且 `dry_run==false`）；③ 门在发布步骤**之前**，且结论不 ready 时**退出码非 0**；④ 两条 run 共用一个 `concurrency` 组（`cancel-in-progress: false`）⇒ 排队、不互相 cancel、不会同时写 `latest.json` |
| 4. 两种模式各自真回归 | 正常模式的门**一字未改**（`app-version-bumped` / `apk-versioncode-bumped`）；same-app 用 `same-app-*` 的**替代正面断言**（相等而非递增） |

### 10.3 Release 说明按模式换模板

- 升版：`release/notes/release-notes.md`；
- 同应用版本刷新优先使用 `release/notes/release-notes-same-app-<内容版本>.md`，没有专稿时回退到 `release/notes/release-notes-same-app.md`。
  CI 用 `@TAG@` / `@APP_VERSION@` / `@CONTENT_VERSION@` / `@PREVIOUS_CONTENT_VERSION@` / `@VERSION_CODE@` 注入真实值。

### 10.4 修掉的一个真缺陷：结论说「不推进」却 exit 0

原先 `check-ready` 两个「不满足推进条件」的分支**只打印、不改退出码**（末尾统一 `process.exit(0)`）⇒
只要不是 `FAIL` 而是 `WARN`（没跑）/`SKIP`（没查），工作流就**照样**进 Pages/Release。
现在结论与退出码都读同一个纯函数 `release/lib/readiness.mjs: decideReadiness()`（四情形有单测，另有源码守卫禁止
再出现写死的 `process.exit(0)`）：**没有 PASS 就不是绿**这条判据终于是可执行的，不再只是一句打印。

### 10.4b 顺带补上的一处漏洞：same-app 的判据里原本没有 APK 五门

本模式文档一直写「APK 五门照旧真跑」，但那五门**没有被放进 same-app 的结论判据** ⇒
只要不是 `FAIL`（例如 `apk-signing` 在缺 `apksigner` 时报 `WARN`），结论仍会写「就绪」并放行发布。
2026-10-19 起：`apk-present` / `apk-builtin-same-source` / `apk-identity` / `apk-signing` 与
`content-revision-stamped` 一起进 `sameAppGating`；某门**没出现在本次运行里**（如 `--live-only`）
按 `SKIP` 算「没查」，不许被静默忽略。
另：`debug` 变体在**两种模式**下都先判成演练口径（`ready=false, exit 0`）—— debug 签名过不了
`apk-signing`，所以 debug 构建永远不许说出「可以按新 tag 建 Release」那句话。

### 10.5 验证范围

- 本次正式 APK 未做安装或覆盖升级测试，模拟器验收使用开发包。
- CI 已有同版本刷新记录，详见[发布回执](history/local-stage-delivery.md#release-2026-10-23-4)。

