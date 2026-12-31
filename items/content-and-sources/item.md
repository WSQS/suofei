# 内容与考据

[录入指南](intake.md) · [逐篇来源记录](sources/) · [诗源目录](../../content/poems/)

旧版应用、历史样例和命令中的 `docs/sources/<文件名>` 现位于 `items/content-and-sources/sources/<文件名>`。文件名和底本不变。

## 《古诗十九首》

19 首、底本＝《文选》卷二十九李善注本（三个独立电子本互校）；与通行读法不同的 12 处保留底本正文，差异见来源记录与详情。

- [来源与校记](sources/gushi-shijiu-shou.md)含最初的对校表与第 13 节补核。
- [通行读法全量对校](sources/modern-readings.md)
- [源文件形状与实测](../content-format/history/h1-content-format.md)

## 已采纳的版本锚

- 2026-10-14 初选保留底本，差异只存档。次日已调整展示范围，正文选择保留。
- 用户 **2026-10-15**：**异文改「上界面」** —— 进「诗歌详情页」（`IF-38①` **被替代**，已在原地标注）；两端断言改靶：**诗页仍不得出现、详情页必须出现**。

## 证据 / 数字（可核）

- 历史 `variants` 字段统计为 24 条、涉及 13 首。A 线 13 条、G 线补至 21 条、H 线再补 3 条，详见上述来源记录。迁移后 `detail` 保存考据文本，已移除 `variants`。
- 正文 **127 印刷行**、每首**单段**（底本连排）。
- 判据门：`tools/check-bundled-content.mjs`（内容源 ↔ 两端内置产物逐字段比对）。

## 后续收录

- 用户在 `q-06b547dc` 确认同书不同本与分段依据进详情。已采用[单个详情字段](../content-format/item.md)。
- 后续其他时代的作品逐篇保存[来源记录](sources/)，按[录入指南](intake.md)核对。整库下载与复制现代译注不在范围内。

| 朝代 | 来源与考据记录 |
|---|---|
| 汉 | [项羽《垓下歌》](sources/xiang-yu-gaixia-ge-intake.md)、[刘邦《大风歌》](sources/liu-bang-da-feng-ge-intake.md)、[李延年《北方有佳人》](sources/li-yannian-bei-fang-you-jia-ren-intake.md)、[秦嘉《赠妇诗三首》](sources/qin-jia-zeng-fu-shi-intake.md)、[蔡邕《饮马长城窟行》](sources/cai-yong-yin-ma-chang-cheng-ku-xing-intake.md) |
| 唐 | 杜甫[《望岳》](sources/wangyue-intake.md)、[《梦李白二首》](sources/dream-li-bai-intake.md)与[选本次序](sources/tang-300-order-check.md)，李贺[《高轩过》](sources/li-he-gao-xuan-guo-intake.md) |
| 宋 | [刘过《唐多令·芦叶满汀洲》](sources/liu-guo-tang-duo-ling-intake.md) |
| 近现代 | 毛泽东[《七律·和郭沫若同志》来源与权利](sources/mao-he-guo-moruo-intake.md)、[《清平乐·六盘山》等四首](sources/mao-four-poems-intake.md) |
