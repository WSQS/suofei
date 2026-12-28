# 项：应用图标与 favicon

## 当前理解

- **启动图标**：单字「索」＋右下角一条 accent 发丝角标（**字形取自 `Noto Sans SC`，已抽成矢量轮廓**，产物里没有 `<text>`）。
- **favicon**：**另用一套无字极简记号**（可从 N1 的 accent 角标派生）——因为字标在 16px 下必糊。

## 已采纳的版本锚

- 用户 **2026-10-15**：**形态＝`N1`**（原话「我觉得 N1 不错」）；**字体＝`Noto Sans SC`**（OFL ⇒ 可转矢量）；**favicon 另做无字记号**。
- 已否：B（太暗）、D（太数学）、C 系（括号占宽度 ⇒ 字小 14%）。
- [图标设计与制作过程](icon-design.md)记录了前几轮方案与尺寸。[第四轮预览](../../prototype/icons/out/round4-forms.png)包含 32px 和 16px 压力测试。

## 落地与发布

- `dec04c6` ＋ merge `41cc331`：**两端落地**（Android 三层自适应矢量、Web favicon）；**已随 `v0.1.1` 发布**。
- **真实启动器实拍**：`items/app-ui/history/ui-review/materials-android/f-icon-launcher.png`（AOSP 圆遮罩：深墨底圆板＋「索」＋ accent 角标）。

## 开放区域

- 无（形态、字体、favicon 都已定并已发布）。

## 未表达的 / 备注

- **原型线已整条交接给调度侧**（用户 2026-10-15 定「原型推进归负责人」）；本项后续（若换 `N1` 的细节）由它做。
- 未采用的方向、字形与字体候选见[图标归档](history/)。[采用记录](prototypes/q-icon-form.md)说明 N1 启动图标和 M1 favicon，已采用的矢量源仍保留在 `prototype/icons/svg/`。
