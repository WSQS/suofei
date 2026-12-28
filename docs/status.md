# 索斐 · 项目状态

## 当前可运行版本

[Web 阅读](https://wsqs.github.io/suofei/) · [Android 正式签名 APK 与发布说明](https://github.com/WSQS/suofei/releases/tag/v0.1.4%2Bcontent-2026.10.23.4) · [发布回执](local-stage-delivery.md#release-2026-10-23-4)

| 项目 | 最近一次有仓库回执的发布（2026-10-23） |
|---|---|
| 发布标记 | `v0.1.4+content-2026.10.23.4`，提交 `96299c0`，[CI 39969924570](https://github.com/WSQS/suofei/actions/runs/39969924570) |
| 应用与内容 | 应用 `0.1.4`，Android `versionCode 5`，内容 `2026.10.23.4`，`formatVersion 3`，`minAppVersionCode 5` |
| 诗库 | 31 首。汉 20、唐 4、宋 1、近现代 6。19 首有详情文本，个人笔记均为空 |
| 标签 | 古诗十九首 19 首、唐诗三百首 3 首。无标签作品仍在朝代目录中 |
| 本次新增 | 项羽《垓下歌》、李贺《高轩过》、刘过《唐多令·芦叶满汀洲》 |

本次以 `same-app-content-refresh` 发布，保留应用版本并重打 APK。仓库内置 JSON 便于阅读，发布 JSON 经过压缩。发布时核对的是 Web、Android 更新快照和正式 APK 内的同一份压缩内容。Web 源码里的 `CONTENT_REVISION` 保持 `dev`，构建发布产物时才写入内容版本。

## 验证到了哪里

- **正式发布**。回执记录了 Pages、更新清单、APK 签名和包内内容读回。CI 通过 32 项，跳过 2 项升版检查，由同版本检查替代。Web 750 项、Android 175 例、Markdown 对照 204 项通过。以上是该次发布结果，未重新在线核验。
- **阅读体验**。有[四页模拟器复核](reviews/ui-review/materials-android-latest-4pages/README.md)、31 首的 [Web 截图](reviews/ui-review/liu-guo-tang-duo-ling/README.md)与 [Android 模拟器记录](reviews/device-acceptance/liu-guo-tang-duo-ling/README.md)。后者使用本地 `2026.10.23.3` debug 包。未安装或覆盖测试本次正式 APK。
- **边界**。以模拟器为验收基准，用户已决定不做物理真机验收。强光、长读、系统字号与无障碍体验缺少完整验证。更新失败保旧等场景见本地演练，不能据此推断线上每个中间状态都已实测。

## 维护与待办

- 项目已进入内容增补和维护阶段。近期工作与依赖见[工作项图](../items/graph.md)。本轮文档由主会话整理，无并行写入。后续发布须单独确认。
- **发布检查待修**。[`app-version-agree`](../release/check-ready.mjs) 提前返回。只改 `sw.js` 的内容修订号时，两项静态检查都会放行。构建读回与 Web 端到端测试另有校验。后续应修复并补不一致用例，见[检查范围](design/same-app-content-refresh.md)。
- **发布记录的限制**。Pages 仅保留当前部署的内容快照。`2026.10.20.1` 的 Release 正文曾误用模板，核对内容请看[交付记录](local-stage-delivery.md) §0f。`2026.10.23.4` 正文已更正，后续模板支持逐版说明。
- **尚未决定**。是否另做独立的签名密钥离线备份，留待用户决定。已有[恢复说明](design/signing-key-recovery.md)，不代表已有独立备份。

## 归档轮次索引

[原型轮次与材料路径](history/status-2026-10-23.md#prototype-rounds) · [规则采用（rules-v4）](history/status-2026-10-23.md#rules-v4) · [历次实施记录](history/status-2026-10-23.md) · [按批次查发布证据](local-stage-delivery.md) · [接口决定与替代关系](interface-decisions.md)

后续只在本页更新当前版本与未决事项，长篇回执按日期另存。
