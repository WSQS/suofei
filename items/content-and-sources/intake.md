# 新增与校订诗作

从仓库根目录操作。先按 [README](../../README.md) 的说明运行 `npm ci`。这里使用 `formatVersion 3`，完整字段、路径限制与诊断见[内容契约](../content-format/content-contract.md)。

## 1. 核对原文与来源

1. 在 [items/content-and-sources/sources/](sources/) 记录所据版本、可复查的出处、访问日期、异文和权利情况。区分底本、校本与现代转录，缺证的地方明确写出。正文采用已选择的底本。
2. 查 [content/poems/](../../content/poems/) 中是否已收录。作品可有多个标签，同一首只维护一份源文件。已有作品移动、改名会改变 ID 和分享链接，也会影响发布时对已收作品的比对。
3. 核对朝代和标签中的位置。例见[《望岳》§6.5](sources/wangyue-intake.md)与[《垓下歌》](sources/xiang-yu-gaixia-ge-intake.md)。库内位置、网站目录的相对先后和原书编次所需的证据不同。

## 2. 写 Markdown

文件放在 `content/poems/`，允许多级目录，使用 UTF-8、LF。ID 取相对路径，去掉 `.md`，将目录分隔符换成 `-`。例如 [古诗十九首/行行重行行.md](../../content/poems/古诗十九首/行行重行行.md) 的 ID 为 `古诗十九首-行行重行行`。可参照该文件的完整格式。下面只摘录其字段写法，来源从简，录入时保留完整出处。

```yaml
---
title: "行行重行行"
author: "佚名"
dynasty: "汉"
genre: "五言古诗"
orderInSource: 1
tags:
  - id: 古诗十九首
    orderInTag: 1
source: "《文选》卷二十九·杂诗上「古诗一十九首」（李善注本）"
---
```

| 字段 | 录入规则 |
|---|---|
| `title`、`author`、`source` | 必填，分别为题名、作者和可核的底本与来源。佚名写「佚名」 |
| `dynasty` | 必填，逐字匹配[朝代注册表](../../tools/lib/dynasties.mjs)的中文名称。未知写「未详」 |
| `genre` | 可选，诗页身份行的体裁 |
| `orderInSource` | 必填正整数，同一朝代内跨作者唯一。可以留空号，不能省略或写 `null`。按已核次序或明确约定的组内位置填写 |
| `tags` | 可省略或写 `[]`。有归属时逐条写 `id` 和 `orderInTag`，同一首不能重复同一标签 |
| `tags[].orderInTag` | 必填正整数，同一标签内唯一。与朝代组内序号分别核实 |

编译器按注册表排朝代，按 `orderInSource` 排组内作品。它从各诗归属汇总标签，按拼音排列标签，按 `orderInTag` 排列成员。无须手写标签总表、作品 ID、拼音排序键或旧字段 `variants`。例如《唐诗三百首》标签下的《望岳》《梦李白二首》按已核的站内相对次序排列，不能据此宣称原书编号。

在第二个 `---` 分隔符之后直接写正文，不加「正文」标题。每个印刷行一行，空行分段。诗按底本分行。词按句末 `。`、`？`、`！` 换行，片间空一行，参见[《唐多令》记录](sources/liu-guo-tang-duo-ling-intake.md)。

- 正文之后可写 `## 详情` 和 `## 笔记`，各至多一次。考据、异文、同书不同本与分段依据放在详情。笔记只写用户提供并允许公开的内容。缺节或空节编译为 `null`。
- 两节支持段落、段内换行、无序列表、有序列表、粗体、斜体、三级标题和引用。表格、图片、代码围栏不在[允许范围](../../schema/markdown-subset.json)内。

## 3. 更新诗源清单

新增、删除、改名或移动文件时，先用 `git status --short` 核对范围，只暂存本次的诗源路径（移动要包括旧路径与新路径）。生成器读取 Git 索引，未跟踪的新诗不会进入清单。仅修改原文件正文时可跳过这一步。

```bash
git ls-files -- content/poems
node tools/gen-tracked-poems-manifest.mjs
git diff HEAD -- content/tracked-poems.json
```

[清单](../../content/tracked-poems.json)由工具生成。若出现范围外的路径，先核对暂存区，保留他人的改动。提交时将清单与相关诗源一起纳入本次提交的明确路径。

## 4. 验证与预览

```bash
npm run check:content
npm run build:content
npm run validate:content
node tools/check-fieldset.mjs
node web/scripts/prepare-dev-content.mjs --from dist/content.json
```

逐条确认退出码为 0。`ORDER_IN_SOURCE_REQUIRED` 表示缺朝代组内次序，`ORDER_IN_SOURCE_DUP` 表示组内重号，`TAG_ORDER_REQUIRED` 表示标签内缺次序。真实目录和标签均由这批源文件生成。按 [Web 指南](../web/item.md)预览，核对两种目录、正文分行、详情和空笔记状态。

```bash
node tools/check-bundled-content.mjs
npm test
```

内置内容检查会比较诗源重编结果与 Android 内置 JSON，有 `web/content.json` 时也会比对它。缺失的 Web 副本会报告「没查」。改了诗源而尚未更新内置内容时，差异应当可见。

## 5. 同步内置内容

本地默认编译得到 `0.0.0-dev+…`，只用于预览和测试。准备交付时按[发布指南](../release-line/guide.md)确定递增的内容版本，以明确的 `--content-version` 和 `--out` 生成 `android/app/src/main/assets/content/content.json`，核对版本、生成时间与实际变更，再重跑第 4 步和 [Android 单测](../android/item.md)。发布构建会从同一份压缩产物制作站点、更新快照与 APK。只完成内容核对不能证明已发布或已验证阅读体验。
