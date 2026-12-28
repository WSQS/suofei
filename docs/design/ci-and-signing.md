# CI、签名与 secrets（索斐）

> 2026-10-14 起草。用户已拍板：**正式密钥放 GitHub Actions secrets，由 CI 签名**。
> GitHub Actions 已使用固定签名发布 APK。本文保留首次配置和本地签名记录，旧命令仅供追溯。现行流程见[发布指南](../../release/README.md)，授权边界见[工作约定](../../AGENTS.md)。

## 一、正式签名需要什么

Android 要求：同一 `applicationId`（`dev.sopho.suofei`）的后续版本必须用**同一枚密钥**签名，否则系统拒绝覆盖安装，用户只能先卸载——而卸载会清掉应用私有目录，**已下载的内容快照会一起消失**（退回 APK 内置那一版）。

我们的构建从**环境变量**读四项（都在 `android/app/build.gradle.kts` 顶层声明）：

| 环境变量 | 含义 |
|---|---|
| `SUOFEI_KEYSTORE` | keystore 文件路径（CI 里是解码后的临时文件） |
| `SUOFEI_KEYSTORE_PASSWORD` | keystore 口令 |
| `SUOFEI_KEY_ALIAS` | 密钥别名（当前 `suofei`） |
| `SUOFEI_KEY_PASSWORD` | 该别名口令（PKCS12 下与 keystore 口令同值） |

**四项齐全**才配置 release 签名；**缺任何一项、并请求 release 产物时构建 fail-closed 明确失败**——绝不悄悄退回 debug 签名（那样产出的包会被误当成正式包，而这种错发出去收不回）。

## 二、首次配置记录（2026-10-14，仅供追溯）

脚本：`release/init-signing-key.sh`（可读、可复跑、不含任何密钥材料）。

它做四件事：

1. 在**仓库之外**（默认 `~/.suofei/`）生成 `suofei-release.jks`（RSA 4096、有效期 10000 天）与口令文件；
2. 口令经 `keytool -storepass:env` 传递 ⇒ **不进命令行参数**；
3. 用管道把四项写进仓库 secrets（`base64 -keystore | gh secret set …`）⇒ **不打印任何密钥值**；
4. 删除/覆盖都要显式 `--force`（密钥一旦用于发布就不能换）。

已写入 `WSQS/suofei` 的 secrets（**只有名字是公开信息**）：

```
SUOFEI_KEYSTORE
SUOFEI_KEYSTORE_PASSWORD
SUOFEI_KEY_ALIAS
SUOFEI_KEY_PASSWORD
```

> 保持签名密钥连续才能为已安装的应用正常提供覆盖升级。独立离线备份仍待决定，[恢复说明](signing-key-recovery.md)记录了风险与步骤。
> 它们**不在仓库里**，也**不该**出现在任何聊天/截图里。

## 三、首次配置时的验证范围

| 环节 | 状态 |
|---|---|
| 无签名变量时 release 构建 fail-closed | **已实测**（明确失败 + 指引） |
| debug 构建不受影响 | **已实测**（`assembleDebug` 成功） |
| **带正式密钥的 `assembleRelease`** | **已实测**：BUILD SUCCESSFUL，产出 `app-release.apk`（7,029,170 字节） |
| **签名证书正确** | **已实测**：`apksigner verify --print-certs` → `CN=Suofei, OU=suofei, O=WSQS, C=CN`（**不是** `CN=Android Debug`） |
| 仓库 secrets 写入 | **已实测**（`gh secret list` 见到四个名字） |
| **CI 上由 secrets 注入并签名** | 当时未验证，后续已完成，见第五节 |
| 覆盖升级（装旧版再装新版） | 当时未做设备测试。签名一致是覆盖升级的必要条件，仍需在同一设备上验证 |

## 四、早期本地签名演练（仅供追溯）

```bash
export JAVA_HOME="C:/Users/<你>/.jdks/ms-17.0.17"
export SUOFEI_KEYSTORE="$HOME/.suofei/suofei-release.jks"
export SUOFEI_KEYSTORE_PASSWORD="$(cat "$HOME/.suofei/store-password.txt")"
export SUOFEI_KEY_ALIAS="suofei"
export SUOFEI_KEY_PASSWORD="$SUOFEI_KEYSTORE_PASSWORD"
cd android && ./gradlew assembleRelease
"$ANDROID_HOME/build-tools/36.0.0/apksigner.bat" verify --print-certs app/build/outputs/apk/release/app-release.apk
```

（命令里只有 `$(cat 文件)`，没有明文口令。）

## 五、后续进展

- [发布工作流](../../.github/workflows/release.yml)已接入正式签名、就绪检查、Release 和 Pages。推送发布 tag 或手动触发，具体模式见[发布指南](../../release/README.md)。
- 证书与包内内容已读回。实际安装和覆盖升级的验证范围见[项目状态](../status.md)。
