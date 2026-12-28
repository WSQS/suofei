# 索斐 · 工作项与依赖

[已发布版本与验证范围](release-line/item.md#当前可运行版本) · [现行接口决定](project-surface/interface-decisions.md) · [早期工作项图](project-surface/history/graph-2026-10-19.md)

## 工作项

| 工作项 | 已采用的范围与依据 |
|---|---|
| [第一版](first-version/item.md) | 个人诗集，双端阅读、离线和更新。[产品共识](../CONTEXT.md)界定功能范围 |
| [内容与考据](content-and-sources/item.md) | 按所选底本录入正文，来源和异文放在详情。新增作品见[录入指南](content-and-sources/intake.md) |
| [内容格式](content-format/item.md) | 一诗一文件、中文路径 ID、最小 Markdown、朝代组内唯一次序与标签，见[契约](content-format/content-contract.md) |
| [内容标签](content-tags/item.md) | [归属语义](tag-semantics/item.md)、[数据格式](tag-format/item.md)、[目录视图](tag-views/item.md)均已落地。无标签作品保留在朝代目录 |
| [页面](app-ui/item.md) | [目录](ui-hub/item.md)、[诗](ui-poem/item.md)、[详情](ui-detail/item.md)、[关于](ui-about/item.md)均已实现。原型的采纳范围见各项记录 |
| [响应式布局](ui-responsive/item.md) | 已选宽度与折行规则，[宽度审计](ui-responsive/width-audit.md)记录 Web 关于页与详情页实测 |
| [图标](app-icon/item.md) | N1「索」字图标与 M1 无字 favicon，保留原始量测和遮罩风险记录 |
| [Android](android/item.md) | Compose 应用、APK 内置内容、[离线更新](android/android-offline-update.md)与[模拟器验收](android/history/device-acceptance/) |
| [Web](web/item.md) | 浏览器路由、Service Worker 缓存、离线阅读与浏览器测试 |
| [发布](release-line/item.md) | 支持应用升版和同版本内容刷新。正式流程见[发布指南](release-line/guide.md) |
| [工作台](project-surface/item.md) | 按工作项维护决定与归档，保留仍被测试或构建使用的原型资源 |

## 哪些工作互相依赖

- **增补作品**需要来源、权利与组内位置的依据。加入某个标签还需核实归属和标签内位置。诗源变更先编译校验，再同步内置内容、检查两端表现。
- **修改内容格式**会影响编译器、Schema、两端解析和更新兼容性。先确认共同约定，再同步依赖方。正式字段集变化需要升格式版本并核对能读取它的最低应用版本。
- **修改界面**先核对相应工作项已经选择的范围，再评审有变化的部分。已有原型和截图可用于比对，不能替代对新实现的验收。
- **双端实现**共用[内容契约](content-format/content-contract.md)、[视觉规范](app-ui/visual-tokens.md)和页面行为。平台各自验证构建、存储和更新，发布前核对两端使用同一份内容。
- **发布**依赖已确认的范围、适用的版本策略、完整产物与检查结果，以及本次对外操作的授权。原型讨论时暂停发布的记录保存在历史中，后续交付见[回执](release-line/history/local-stage-delivery.md)。

## 查找历史材料

[原型轮次](project-surface/history/status-2026-10-23.md#prototype-rounds) · [格式规则采用记录](project-surface/history/status-2026-10-23.md#rules-v4) · [历次实施记录](project-surface/history/status-2026-10-23.md) · [按批次查发布证据](release-line/history/local-stage-delivery.md)

历史记录保留当时的文件名、命令与输出。旧版应用和源码注释中的路径可按下表查找。为保留同应用版本刷新能力，随包分发的源码注释待应用升版时更新。

| 原位置 | 现在从哪里查 |
|---|---|
| `docs/status.md` | [已发布版本与验证范围](release-line/item.md#当前可运行版本)、[早期状态记录](project-surface/history/status-2026-10-23.md)。待办归对应工作项 |
| `docs/sources/` | [来源记录](content-and-sources/sources/)，沿用原文件名 |
| `docs/design/` | [内容契约](content-format/content-contract.md)、[视觉规范](app-ui/visual-tokens.md)、[离线更新](android/android-offline-update.md)、[早期实施计划](first-version/history/implementation-plan.md) |
| `docs/reviews/` | [页面截图与复核](app-ui/history/ui-review/)、[设备验收](android/history/device-acceptance/)、[格式讨论](content-format/history/) |
| `docs/interface-decisions.md` | [接口决定](project-surface/interface-decisions.md) |
| 平台目录下的 README | [Android 早期说明](android/history/legacy-readme.md)、[Web 早期说明](web/history/web-2026-10.md)。当前用法见上方平台工作项 |
