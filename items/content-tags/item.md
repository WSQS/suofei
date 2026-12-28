# 内容标签与多种浏览视图

用户在 2026-10-18 提出用「古诗十九首」「唐诗三百首」等标签表达作品归属，让同一诗库有朝代之外的浏览方式。三项工作均已落地，最近一批的实际收录见[已发布版本](../release-line/item.md#当前可运行版本)。

| 工作项 | 已采用的选择 |
|---|---|
| [标签语义](../tag-semantics/item.md) | 一首诗可以有零个、一个或多个标签。归属要有依据，不按朝代自动推断 |
| [数据格式](../tag-format/item.md) | 诗源写 `tags`，每项含 `id` 和 `orderInTag`。编译时汇总标签和成员，字段集变更后使用 `formatVersion 3` |
| [目录视图](../tag-views/item.md) | 顶部「朝代」「标签」切换，默认朝代。标签只显示有作品的组，隐藏数量。由诗页返回原视图 |

内容标签与 Git 发布 tag 的用途见[术语](../../CONTEXT.md)。作品仍只保留一份，来源、朝代组内次序和标签内次序各有独立含义。具体标注见[录入指南](../content-and-sources/intake.md)。

早期在 `0.1.3` 期间只做原型，暂停改动内容和应用。该阶段已结束。[原型归档](../tag-views/history/round-2026-10-18-tag-tab-adopted/ARCHIVE.md)与[交付回执](../release-line/history/local-stage-delivery.md)分别记录选择和后续实现。
