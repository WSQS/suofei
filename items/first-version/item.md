# 项：第一版整体（内容 ＋ 两端 ＋ 离线更新 ＋ 发布链）

## 当前理解

一个公开的个人诗集阅读应用：Android（Kotlin+Compose）与轻量静态 Web 两端，内容与阅读行为尽量一致，Android 内置完整内容，首次断网可读。Web 首次需联网完成缓存。首批内容是**完整《古诗十九首》**（底本＝《文选》卷二十九李善注本）。

- 范围共识见 [CONTEXT.md](../../CONTEXT.md)。
- 工作约定：`AGENTS.md`。

## 已采纳的版本锚

- **范围**：用户 2026-10-14 认可 `CONTEXT.md` 所列范围（当时含搜索；搜索已于 2026-10-15 排除）。
- **视觉方向**：用户 2026-10-14 从三方向中选定「静默终端（深墨底）」——⚠️ **他当时看的材料是 `prototype/screenshots/*-tech.png`，那批图是夹具数据（5 组 10 首）且次序还是拼音序**（重排修复之前）；当时首批真实内容为 1 组 19 首，按底本原次序排列。
- [视觉规范](../app-ui/visual-tokens.md)的 §4.1 与 §4.2 分别说明结构记号与后续选定的布局。
- [接口与产品决定](../project-surface/interface-decisions.md)按主题保留早期编号。

## 当前可用版本

[当前可运行版本](../release-line/item.md#当前可运行版本)记录版本身份、收录内容、发布与验证边界。

## 验收范围

- 2026-10-15 指出的逐屏评审缺口，后续已有[页面选择与原型](../app-ui/item.md)和[四页模拟器复核](../app-ui/history/ui-review/materials-android-latest-4pages/README.md)。采纳范围按具体选择记录核对。
- 物理真机验收：**用户已定不做**（验收基准＝模拟器），深墨底长读疲劳记为「已知并接受、未验证」（`IF-42`）。
- `0.1.1` 的更新成功和失败路径曾在模拟器上对线上实测。后续同版本刷新各批次的验证范围见[交付回执](../release-line/history/local-stage-delivery.md)。

## 未表达的（这项不覆盖的）

- 「最近读」「我的笔记」类入口（用户已定「先这样」）。
- 搜索（第一版不做；何时回来没有排期）。

## 链接（本项不拥有这些）

- [Android 开发与验收](../android/item.md) · [Web 开发与验收](../web/item.md) · [最初的实施计划](history/implementation-plan.md)
- [内容录入](../content-and-sources/intake.md) · [内容编译与格式](../content-format/item.md) · [发布](../release-line/item.md)
