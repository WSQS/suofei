# 跨端视觉规范 · 静默终端

用户于 2026-10-14 选定[主题原型](../../prototype/css/theme-tech.css)。两端共用下列令牌，调整数值须按[评审规则 A2](../project-surface/review-gates.md)确认。页面结构、宽度和交互随后分轮确定，见[页面工作项](../../items/app-ui/item.md)。[早期差异记录](history/visual-tokens-2026-10.md)保留被替代的方案。

[Android 一致性测试](../../android/app/src/test/java/dev/sopho/suofei/VisualTokensConsistencyTest.kt)直接读取第 2 至 4.1 节。部分原型参数仍用于比对，具体使用位置见第 4.1 和 4.2 节。

## 1. 取向（一句话）

深墨底 + 低饱和青灰 + 发丝线 + 等宽数字/标签；**科技感只靠「结构感」表达**。
**明确不用**：霓虹、发光、扫描线动效、渐变高光。**无阴影**（`shadow: none`）。

## 2. 颜色

| 令牌 | 值 | 用途 | 对比度（实测） |
|---|---|---|---|
| `bg` | `#0e1315` | 页面底色 | — |
| `bg-sticky` | `rgba(14,19,21,0.92)` | 吸顶栏 | — |
| `bg-pattern` | 1px 网格 `rgba(255,255,255,0.028)`，双向 | 极淡结构感 | — |
| `surface` | `#141b1e` | 卡片/行 | — |
| `surface-hover` | `#182124` | 行悬停 | — |
| `surface-sunken` | `#111719` | 凹陷区（状态面板等；~~搜索结果~~ **该用途随搜索移除而消失**，2026-10-15） | — |
| `text` | `#dde5e4` | 正文 | **14.61:1**（远超 AAA） |
| `text-dim` | `#98a8a6` | 次要文字 | 7.56:1（AAA） |
| `text-faint` | `#788a88` | 更淡的小字（来源/计数） | **5.16:1**（bg）/ 4.80:1（surface）——均达标；**这是修过的值**，原来的 `#6d7d7c` 只有 4.34:1，低于 AA |
| `line` | `#233034` | 发丝分隔线 | — |
| `line-strong` | `#35494d` | 稍强分隔线 | — |
| `accent` | `#4fb3a5` | 强调（低饱和青绿） | — |
| `accent-strong` | `#62c6b7` | 强调-强 | — |
| `accent-text` | `#7fd4c6` | 强调文字（链接等） | 10.81:1 |
| `accent-soft` | `rgba(79,179,165,0.10)` | 强调底 | — |
| `accent-line` | `rgba(79,179,165,0.38)` | 强调边 | — |
| `warn` / `warn-text` | `#c9a24a` / `#dcc078` | 提示（如「测试数据」横幅） | warn-text 10.56:1 |
| `warn-soft` / `line-warn` | `rgba(201,162,74,0.08)` / `rgba(201,162,74,0.34)` | 提示底色/边框 | — |
| `mark-bg` / `mark-text` | `rgba(79,179,165,0.22)` / `#eaf5f3` | **保留（当前无使用者）**——决定 2026-10-15：唯一用途「搜索命中高亮」已随搜索移除（IF-46），但这仍是**跨端调色板的一部分**，而两端的「令牌与规范/原型逐项一致」门要求**两边都声明**（Web `:root` 要与原型 57 项对齐、Android §2 要与规范键集合对齐）⇒ **删声明会让那两道门变红**。所以**保留令牌、在这里写明它当前没有使用者**；搜索若回来即可直接用 | — |

## 3. 字体与排版

| 令牌 | 值 | 说明 |
|---|---|---|
| `font-body/poem/title/ui/note` | `'Microsoft YaHei UI', 'Microsoft YaHei', system-ui, sans-serif` | **全部无衬线**——所以「Android 没有宋体」这个问题不存在 |
| `font-mono` | `'Consolas','SFMono-Regular',ui-monospace,monospace` | 仅用于 id/计数这类技术性文字 |
| `font-size` / `lh` / `ls` | `15px` / `1.75` / `0.005em` | 界面文字 |
| `poem-size` / `poem-lh` / `poem-ls` | `17px` / **`2`** / **`0.045em`** | **正文（读诗区）**：行高 2 与字距是这套视觉的核心 |
| `note-size` / `note-measure` | `13.5px` / `36em` | 笔记 |
| `title-size` / `title-weight` / `title-ls` | `1.5rem` / `500` / `0.1em` | 诗题 |
| `brand-ls` | `0.3em` | 品牌名「索斐」字距 |
| `gname-ls` / `ptitle-ls` | `0.16em` / `0.06em` | 组名 / 列表里的诗题 |

## 4. 间距与形状

| 令牌 | 值 |
|---|---|
| `stanza-gap` | `1.2em`（**段间空行**——正文分段靠它表达，不得用 0） |
| `group-gap` | `0.6rem` |
| `row-pad` | `0.9rem 1.05rem` |
| `pad` | `1.25rem` |
| `measure` | `660px`（原型参数，页面列宽采用下文公式） |
| `radius` / `radius-s` / `radius-pill` | `4px` / `3px` / `3px` |
| `shadow` | `none` |
| 动效 | 仅 `color/border-color/background` 的 `0.15s ease`；**不做位移/缩放/发光动画** |

## 4.1 结构记号

第三列保留原型参数供跨端核对。目录后来采用悬挂的展开记号，取消组名竖线。

| # | 记号 | 原型实现 | 两端怎么落 |
|---|---|---|---|
| 1 | 组名左沿竖线（已取消） | `.grouprow .gname { padding-left: .6rem; border-left: 2px solid var(--accent-line) }` | [组名与题名左对齐](../../items/ui-hub/item.md)，两端均不画竖线 |
| 2 | 朝代计数写成 `[3] 首` | `.gcount b::before { content:'[' }` / `::after { content:']' }`；括号色 `--text-faint`、字号 `0.85em`、内外各 `1px` | Web：CSS 同写；Android：计数文本拼成 `[3] 首`，括号段用 faint 色 |
| 3 | **诗页题头不画下划线** | `.poem-head { border-bottom: none; padding-bottom: 0 }` | 两端都不加那条分隔线 |

## 4.2 后续选定的布局

- **列宽**。设视口宽为 `V`，内容列宽 `C = min(V, max(320px, 0.88 × (V - 24px)))`，居中。扣除总量为 24px，视口不足 320px 时随视口缩小。列内仍有内边距，宽屏无固定像素上限。见[采纳记录](../../items/ui-responsive/item.md)和 [Web 关于与详情页实测](../ui-responsive/width-audit.md)。
- **目录**。顶部切换朝代与标签，组头可点，诗目就地展开。只有朝代显示首数。行内显示题名与作者，无标题预览、搜索或笔记标记。
- **诗页**。题名、身份和诗文逐行居中。超宽时在可见范围内选最后一个句读换行，必要时按字折行，避免收尾标点出现在行首。顶部提供详情入口，有笔记才显示笔记入口，正文后展开。
- **详情**。题名左对齐，显示来源和详情文本。小标题不画左侧竖线。详情承载考据与异文，正文页不显示作品 ID。
- **关于**。应用名、版本组和仓库链接。Android 在版本组后提供无框的内容更新区域，按钮外沿、状态文字和版本标签左对齐，未检查时隐藏说明。

原型中的夹具徽标和测试颜色只用于演示。信息与告警使用已有强调色和提示色，失败原因用文字表达。

## 5. 两端映射（怎么落到各自机制）

| 令牌类 | Web（`web/styles.css`） | Android（Compose `MaterialTheme`） |
|---|---|---|
| 颜色 | CSS 变量（与原型同名） | `darkColorScheme(background=…, surface=…, onSurface=…, onSurfaceVariant=…, primary=…, outline=…)` |
| 正文排版 | `--poem-size/--poem-lh/--poem-ls` → `.poem-line` | `TextStyle(fontSize=17.sp, lineHeight=34.sp, letterSpacing=0.045.em)` |
| 段间空行 | `.stanza + .stanza { margin-top: var(--stanza-gap) }` | 段落之间 `Spacer(1.2.em → 约 20.dp)` 或 `Arrangement.spacedBy` |
| 发丝线 | `border: 1px solid var(--line)` | `Divider(color=…)` / 1dp border |
| 无阴影 | `box-shadow: none` | 不用 `elevation`（或置 0） |
| 极淡网格 | CSS `background-image` 网格 | 可省（移动端不做），**但不得用别的方式替代「科技感」** |

## 6. 与其它决策的关系

- **单主题**（用户已定）：只有这一套颜色，**不做浅色备选、不做切换开关、不做偏好持久化**。
- 源文件的 `## 详情` 和 `## 笔记` 遵循同一[最小 Markdown 子集](../../schema/markdown-subset.json)，展示位置分别见[详情页](../../items/ui-detail/item.md)与[诗页](../../items/ui-poem/item.md)。旧字段 `variants` 已移除。
- **笔记里的引文块（`>`）**：原型用的是 `--test-*` 那组（那组本是测试夹具用色）。产品侧若出现引文，建议用 `--surface-sunken` 作底 + `--accent-line` 作左边线（观感等价）——**这是负责人补的等价取法，用户可否决**；`--test-*` 三个令牌保持「仅测试夹具使用」，不进产品谱。
- 真机/强光下长时间阅读的疲劳**仍未验证**，且因为单主题**没有退路**——这是已知风险，不由本次实现消除。
