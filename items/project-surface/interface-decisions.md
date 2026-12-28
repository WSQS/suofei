# 索斐 · 接口与产品决定

本页按主题索引已采用的约定，保留早期 `IF` 编号以便查证。原始讨论、当时的待选方案和判断见[接口讨论归档](history/interfaces-2026-10.md)。发布与验收见[已发布版本](../release-line/item.md#当前可运行版本)。涉及接口变更时遵循[评审规则](review-gates.md)。

## 作品与内容

| 决定 | 现行约定 |
|---|---|
| IF-1、IF-17、IF-48 | 一诗一 Markdown，文件自足。相对 `content/poems/` 的路径去掉 `.md` 后将 `/` 换成 `-` 生成 ID。未知键报错，旧 ASCII 链接不做重定向。详见[录入指南](../content-and-sources/intake.md) |
| IF-2、IF-3、IF-36 | 两端读编译后的 JSON。`stanzas` 按段、行保存正文。顶层 `dynasties` 为有序中文名称数组，单篇 `dynasty` 与其逐字匹配。旧的 `dynastyKey`、`dynastyLabel` 和 `dynastyOrder` 已移除 |
| IF-18、IF-34 | 朝代取[注册表](../../tools/lib/dynasties.mjs)，不推断别名。匿名作者的判定依据[共用清单](../../schema/unknown-authors.json)，含「阙名」 |
| IF-4、IF-15、IF-16、IF-32 | 正式编译用 `--order source`。按朝代组序、`orderInSource` 升序排列。同朝代内序号唯一，可留空号。拼音策略仅供显式选择，产物不写拼音名次，客户端不重排有效数组 |
| IF-33、IF-35 | 新内容的 `orderInSource` 必填且为正整数。历史 v3 中可能存在空值，客户端兼容范围见[契约 §2.1.2](../content-format/content-contract.md)。旧产物兼容不能作为新源文件省略字段的依据 |
| 标签（2026-10-18） | 单篇 `tags` 可省略，产物为 `[]`。每个归属写中文 `id` 和标签内唯一的正整数 `orderInTag`。编译器汇总顶层 `tags`，按拼音排标签，按标签内次序排成员。见[工作项](../content-tags/item.md) |
| IF-38、IF-39、IF-43、IF-47 | 《古诗十九首》正文用《文选》卷二十九李善注本。保留底本读法，异文进入详情。IF-47 取代早期「异文不上界面」的决定。`source` 存底本与来源，考据、异文、同书不同本和分段依据写入 `detail`，旧 `variants` 结构已移除。详见[来源记录](../content-and-sources/sources/gushi-shijiu-shou.md) |
| IF-6、IF-20 | [编译器](../../tools/build-content.mjs)默认写 `dist/content.json`，`--check` 只校验。失败返回非零，按[契约 §3](../content-format/content-contract.md)的错误码定位 |

## 页面和导航

| 决定 | 现行约定 |
|---|---|
| IF-11、IF-12、IF-42 | 名称「索斐」，Android 包名 `dev.sopho.suofei`。静默终端深色单主题，启动图标与 favicon 分别采用 [N1 和 M1](../app-icon/item.md)。模拟器是验收基准，长读与物理屏幕表现仍有验证限制 |
| IF-46、IF-47 | 详情页独立，取代早期三页方案。两端均有目录、诗、详情、关于四页。笔记有内容才提供入口。关于页共用[四个字段](../../web/about-fields.json)，Android 另有内容更新。第一版不做搜索 |
| IF-44、IF-45 | 目录可按朝代或标签分组，初始全部折叠，各组独立，整行组头可点。只给朝代显示数量。详情返回诗，诗返回原视图，保留当前会话的展开和滚动状态。直接进入新会话无先前位置可恢复 |
| IF-10、IF-29 | Web 目录两种视图分别为 `#/`、`#/tags`。诗 `#/p/<id>`、详情 `#/p/<id>/detail`、关于 `#/about`。分享链接对 ID 做 URL 编码，分组展开不单设页面 |

## 版本、更新与交付

| 决定 | 现行约定 |
|---|---|
| IF-9、IF-13、IF-14 | [仓库](https://github.com/WSQS/suofei)共用诗源、工具和契约。[Android](../android/item.md) 与 [Web](../web/item.md) 各自实现，Pages 提供[站点](https://wsqs.github.io/suofei/)及更新文件。正式 APK 使用 CI 固定签名 |
| IF-5、IF-19、IF-21、IF-25 | 发布内容版本为 `YYYY.MM.DD.N`，按数字逐段比较，严格递增。开发版 `0.0.0-dev+…` 只供本地使用。区分应用版本、内容版本和结构版本 |
| IF-20b、IF-30 | 正式产物字段集有增删即升 `formatVersion`，由[版本记录](../../schema/format-version.json)和字段集测试约束。v2 更换朝代、详情等字段，v3 增加标签。只收紧次序值约束时字段集未变。旧客户端保留可用内容 |
| IF-7、IF-22 | Android 读取 `content/latest.json`，快照相对地址以该清单 URL 为基准。校验格式、最低应用版本、内容版本、摘要和给定的大小。见[协议](../../android/app/src/main/java/dev/sopho/suofei/update/UpdateProtocol.kt)和[下载实现](../../android/app/src/main/java/dev/sopho/suofei/update/ContentUpdater.kt) |
| IF-8、IF-23、IF-24 | APK 内置可离线首读的完整内容。已下载快照存放在应用私有目录，校验成功后切换，阅读中的页面回目录才重新加载。失败保旧，损坏时可回退到内置内容 |
| IF-26、IF-26b、IF-26c、IF-27、IF-28 | IF-27 的 Web 独立内容更新方案已取消。Web 单独请求 `content.json`，与页面资源同批缓存。首次需联网。缓存名为 `pc-resources-<APP_VERSION>+<CONTENT_REVISION>` |
| IF-31、IF-37 | Git tag 同时写应用版本和内容版本。应用升版与同版本刷新都交付站点、Android 清单和快照、固定签名 APK。先核对产物再发布。摘要写入 Android 清单，已取消单独的摘要文件。见[发布指南](../release-line/guide.md) |
