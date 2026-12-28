# 发布与版本管理

[工程工作流](../project-surface/item.md) · [现行发布指南](guide.md) · [已发布版本](#当前可运行版本)

## 当前可运行版本

[Web 阅读](https://wsqs.github.io/suofei/) · [Android 正式签名 APK 与发布说明](https://github.com/WSQS/suofei/releases/tag/v0.1.4%2Bcontent-2026.10.23.4) · [发布回执](history/local-stage-delivery.md#release-2026-10-23-4)

| 项目 | 最近一次有仓库回执的发布（2026-10-23） |
|---|---|
| 发布标记 | `v0.1.4+content-2026.10.23.4`，提交 `96299c0`，[CI 39969924570](https://github.com/WSQS/suofei/actions/runs/39969924570) |
| 应用与内容 | 应用 `0.1.4`，Android `versionCode 5`，内容 `2026.10.23.4`，`formatVersion 3`，`minAppVersionCode 5` |
| 诗库 | 31 首。汉 20、唐 4、宋 1、近现代 6。19 首有详情文本，个人笔记均为空 |
| 标签 | 古诗十九首 19 首、唐诗三百首 3 首。无标签作品仍在朝代目录中 |
| 本次新增 | 项羽《垓下歌》、李贺《高轩过》、刘过《唐多令·芦叶满汀洲》 |

本次以 `same-app-content-refresh` 发布，保留应用版本并重打 APK。仓库内置 JSON 便于阅读，发布 JSON 经过压缩。发布时核对的是 Web、Android 更新快照和正式 APK 内的同一份压缩内容。Web 源码里的 `CONTENT_REVISION` 保持 `dev`，构建发布产物时才写入内容版本。

### 验证范围

- **正式发布**。回执记录了 Pages、更新清单、APK 签名和包内内容读回。CI 通过 32 项，跳过 2 项升版检查，由同版本检查替代。Web 750 项、Android 175 例、Markdown 对照 204 项通过。以上是该次发布结果，未重新在线核验。
- **阅读体验**。有[四页模拟器复核](../app-ui/history/ui-review/materials-android-latest-4pages/README.md)、31 首的 [Web 截图](../app-ui/history/ui-review/liu-guo-tang-duo-ling/README.md)与 [Android 模拟器记录](../android/history/device-acceptance/liu-guo-tang-duo-ling/README.md)。后者使用本地 `2026.10.23.3` debug 包。未安装或覆盖测试本次正式 APK。
- **边界**。以模拟器为验收基准，用户已决定不做物理真机验收。强光、长读、系统字号与无障碍体验缺少完整验证。更新失败保旧等场景见本地演练，不能据此推断线上每个中间状态都已实测。

## 何时发布

由用户按需决定发布时间，不设周期或作品数量门槛。**从最新 `master` 发布**。合并前如果已有未发布作品，而待合并的应用改动会使它们无法单独刷新，先提醒用户选择先发这些作品，或合并后随应用一起升版。

准备发布需要修改版本配置、内置内容或说明等仓库文件时，单独提发布准备 PR。已有提交满足条件时可直接进入发布流程。是否演练按实际情况决定。合并和正式发布分别核对授权，按用户当次指令确定范围。**推送发布 tag 会启动发布工作流，须有正式发布授权。**

## 版本与产物

- Git tag 使用 `v<应用版本>+content-<YYYY.MM.DD.N>`。应用版本参考语义化版本，修复通常递增末位，新增功能递增中间位。应用升版时 Android `versionCode` 递增，同版本刷新时保持不变。
- 录入阶段显式指定的日期版本与正式发布共用递增序号。默认本地编译生成的 `0.0.0-dev+…` 仅供开发和测试。`formatVersion` 表示数据格式，发布时另核对 `minAppVersionCode` 是否对应能读取该格式的最低 Android 版本码。
- 每个内容 PR 都随诗源同步清单和 [Android 内置 JSON](../../android/app/src/main/assets/content/content.json)，保证主分支构建后首次离线可读。构建时自动生成内置内容是后续方向。
- 同版本刷新沿用[改动限制](same-app-content-refresh.md)。须有新增作品，应用源码须通过基线检查。已发布作品的排序调整逐首逐字段登记。下述来源路径迁移仅适用于指定基线。其他删改逐次评估。两种发布都重建完整站点、更新清单、内容快照与正式签名 APK。

### 本次来源路径迁移

为让下次增补作品时仍可沿用应用版本，以 `v0.1.4+content-2026.10.23.4` 为基线时，允许删除 `android/README.md`（[已归档](../android/history/legacy-readme.md)），并将 28 首作品的来源及其中 3 首的详情按原文件名改指 `items/content-and-sources/sources/`。只接受指定记录的路径替换，逐首核对其余字段。没有新增作品时仍不能走同版本刷新。旧版应用中的 `docs/sources/` 路径可按文件名在[来源记录](../content-and-sources/sources/)查找。

## 怎样判断发布完成

核对 Actions 结果与 Release，下载正式 APK，验证签名、版本和内置内容。读回 Web 站点、应用版本、`config.js` 与 `sw.js` 的内容修订号、Android 更新清单及其指向的快照。核对 Web、快照和 APK 中的内容与清单摘要一致。线上核验与实际安装、覆盖升级体验分别报告。

GitHub Release 与 Actions 保存发布说明、产物和运行记录。正常发布无需另提回执 PR。以往的[交付回执](history/local-stage-delivery.md)保留供查证，今后只将长期有效的变化、决定和故障经验记入 Item。

## 现行机制与已确认的改造方向

实际操作以[发布工作流](../../.github/workflows/release.yml)为准。右栏尚待实施。

| 环节 | 目前的行为 | 已确认的方向与理由 |
|---|---|---|
| 触发 | 推送 `v*` tag 一律走普通升版。同版本刷新需手动选择 `same-app-content-refresh` | 推送 tag 后自动判断模式，保留两套检查，避免同版本刷新先产生一次预期失败 |
| 发布说明 | 使用模板，同版本刷新优先用逐版说明 | 根据实际内容差异和已合并 PR 生成初稿，再整理核对，避免沿用上批的作品与数量 |
| 历史产物 | Release 附 APK，Pages 只保留当前部署的快照 | Release 另附该版本实际发布的内容 JSON，便于复核历史版本 |
| 部分失败 | 先创建或更新 Release，再部署 Pages，没有跨服务自动撤销 | 已有部分产物上线后发布失败，或最终线上核验失败时，自动撤销本次发布，恢复并核验上一版 Release、站点、快照与更新清单 |

失败的 tag 允许删除，清理时机按情况决定，允许复用相同版本号。若新版已经被客户端下载，复用同一内容版本可能使客户端识别不到修正，需评估实际影响。服务端恢复无法收回已下载的 APK 或保证客户端同步回退。正式发布完成后才发现的故障，按具体情况处理。

## Changelog

- 2026-12-28 同步来源路径和 Android 内置内容 `2026.12.28.1`，共 31 首，未发布。发布检查仅对指定基线接受上述迁移。
- 2026-12-28 确认发布时机、版本与线上验收原则。自动选模式、说明生成、JSON 附件与服务端恢复待实施。
- 2026-10-23 同应用版本刷新至 31 首，发布后修正说明模板。详见[交付回执](history/local-stage-delivery.md#release-2026-10-23-4)。

## 早期发布记录

| 版本 | tag | 结果 |
|---|---|---|
| 首次 | `v0.1.0+content-2026.10.16.18` | 交付分类＝**偏离**（视觉未落地、Web 多显异文栏、无图标）＋未验证 |
| 收敛 | `v0.1.1+content-2026.10.16.20` | CI run `38700269894` 全绿；**新基线重跑**（Web e2e 225/225、Android 84/0）；线上读回核对通过；**三个偏离项全部收敛**；更新成功/失败两条路径**已在模拟器上对线上实测** |

线上：站点 https://wsqs.github.io/suofei/ ；Release 附签名 APK（`CN=Suofei`）。

### 当时的后续变化

- `q-300f2aae` 对 `0.1.2` 的首次发布提议被撤回。当时只讨论到元素清单。后续按[页面工作项](../app-ui/item.md)记录的选择完成实施与核验，`0.1.2` 及后续版本均已有[交付记录](history/local-stage-delivery.md)。每批单独写明验收范围。
- `app-version-bumped` 最初只依赖上次本地清单，空目录构建会跳过。后续已经接入线上版本读取。具体分支见[就绪检查](../../release/check-ready.mjs)。同应用版本刷新有独立的版本不变检查。

## 发布检查与记录的限制

- **发布检查待修**。[`app-version-agree`](../../release/check-ready.mjs) 提前返回。只改 `sw.js` 的内容修订号时，两项静态检查都会放行。构建读回与 Web 端到端测试另有校验。后续应修复并补不一致用例，见[检查范围](same-app-content-refresh.md)。
- **发布记录的限制**。Pages 仅保留当前部署的内容快照。`2026.10.20.1` 的 Release 正文曾误用模板，核对内容请看[交付记录](history/local-stage-delivery.md) §0f。`2026.10.23.4` 正文已更正，后续模板支持逐版说明。

## 尚未决定

- 是否另做签名密钥离线备份仍待用户决定。参见[恢复说明](signing-key-recovery.md)。GitHub secrets 中的副本与仓库管理权限有关，不能视为独立备份。
