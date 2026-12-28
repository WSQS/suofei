# Android 开发与本地验收

[当前版本与验收记录](status.md) · [产品共识](../CONTEXT.md) · [发布与签名](../release/README.md)

Android 使用 Kotlin、Jetpack Compose 和仓库的 Gradle Wrapper，包名 `dev.sopho.suofei`。本文接替 `android/README.md` 的开发说明。旧文件随发布基线保留，直接改动它会触发同应用版本刷新时的 `android/` 目录差异检查。

## 构建和单测

使用 JDK 17、Android SDK Platform 36 和 Build Tools 36.0.0。在开发机设置 `ANDROID_HOME`，或在不提交的 `android/local.properties` 填入 `sdk.dir`。首次运行通常需要联网下载 Gradle 与依赖。版本和测试输入见 [app/build.gradle.kts](../android/app/build.gradle.kts)。

在完整仓库根目录按 [README](../README.md) 运行 `npm ci`，再执行下列命令。括号让构建结束后仍留在根目录。

```bash
node tools/check-bundled-content.mjs
(cd android && ./gradlew :app:testDebugUnitTest :app:assembleDebug)
```

- 单测从仓库读取诗源、Schema、跨端夹具、关于页字段和内置 JSON，单独复制 `android/` 可能缺少输入。报告在 `android/app/build/reports/tests/testDebugUnitTest/`。
- 开发包在 `android/app/build/outputs/apk/debug/app-debug.apk`，使用开发签名。正式 APK 由 CI 使用固定签名。上述命令不会安装应用。设备操作需要另行确认身份、占用与授权。

## 阅读与更新

- [AppState.kt](../android/app/src/main/java/dev/sopho/suofei/ui/AppState.kt) 管理页面和目录视图，[Screens.kt](../android/app/src/main/java/dev/sopho/suofei/ui/Screens.kt) 实现目录、诗、详情与关于页。回退由详情到诗，再回原目录视图。
- 首次断网从 [APK 内置内容](../android/app/src/main/assets/content/content.json) 阅读。源文件的维护与同步见[录入指南](content-intake.md)。
- 启动时检查更新，关于页也可手动检查。[UpdateProtocol.kt](../android/app/src/main/java/dev/sopho/suofei/update/UpdateProtocol.kt) 定义[远端清单](https://wsqs.github.io/suofei/content/latest.json)。应用验证兼容性、完整性和内容后才切换。阅读期间推迟到返回目录，失败时继续使用可用版本。应用升级需用户安装 APK。
- [离线更新设计](design/android-offline-update.md)记录存储与切换方案。验证时区分 JVM 单测、模拟器阅读、正式包安装和物理设备测试。用户选定模拟器作为验收基准。
