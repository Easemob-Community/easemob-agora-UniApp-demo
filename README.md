# Easemob Agora UniApp

环信声网（Agora）RTC 的 uni_modules 多包仓库，同时维护四套可独立发布的插件：传统 uni-app 与 uni-app x（含蒸汽 / Vapor 模式）的 RTC 插件，以及各自的一对一 / 一对多默认通话 UI。仓库内附两个可直接运行的示例工程。

> **运行限制**：RTC 插件依赖 Android / iOS 原生 SDK，只能运行在 **App 自定义基座或正式 App** 中。标准基座、H5、小程序均无法运行。

## 插件一览

| 插件 ID | 当前版本 | 适用工程 | 主要能力 |
| --- | --- | --- | --- |
| `em-agora-rtc-uts` | 1.1.1 | 传统 uni-app（Vue 3 / nvue） | Promise JS Facade、`RtcCallSession` 无头控制器、nvue 原生视图、诊断日志、TS 声明 |
| `em-agora-rtc-uts-x` | 1.1.1 | uni-app x 标准模式 / 蒸汽模式 | 原生 UTS API、Promise UTS Facade、`RtcCallSession`、`.uvue` 原生视图、诊断日志、TS 声明 |
| `em-callkit-app` | 0.2.1 | 传统 uni-app | 一对一 / 一对多默认通话 UI（Demo 内置子集），依赖 `em-agora-rtc-uts` |
| `em-callkit-app-x` | 0.2.1 | uni-app x 标准模式 / 蒸汽模式 | 一对一 / 一对多 `.uvue` 默认通话 UI、铃音、计时、成员网格，依赖 `em-agora-rtc-uts-x` |

**如何选择**

- 传统 uni-app + nvue 项目：`em-agora-rtc-uts`，需要现成 UI 时再加 `em-callkit-app`。
- uni-app x 项目（标准模式或蒸汽模式）：`em-agora-rtc-uts-x`，需要现成 UI 时再加 `em-callkit-app-x`。
- 两个 RTC 插件功能重叠且入口不同，**不要同时安装**；两个 UI 插件也只应安装与 RTC 包匹配的一套。

完整 API、事件、权限与排障说明见插件手册：[em-agora-rtc-uts](packages/em-agora-rtc-uts/readme.md)、[em-agora-rtc-uts-x](packages/em-agora-rtc-uts-x/readme.md)、[em-callkit-app](packages/em-callkit-app/README.md)、[em-callkit-app-x](packages/em-callkit-app-x/README.md)。

## 目录结构

```text
.
├── packages/
│   ├── agora-rtc-native/          # 私有包：Android/iOS 原生层唯一来源，不对外发布
│   │   └── utssdk/                # index.uts、interface.uts、app-android、app-ios
│   ├── em-agora-rtc-uts/          # 传统 uni-app 插件源码（发布包）
│   ├── em-agora-rtc-uts-x/        # uni-app x 插件源码（发布包）
│   ├── em-callkit-app/            # 传统 uni-app 默认通话 UI（发布包）
│   └── em-callkit-app-x/          # uni-app x 默认通话 UI（发布包）
├── examples/
│   ├── uni-app-demo/              # 传统 uni-app Demo，可直接用 HBuilderX 打开
│   └── uni-app-x-demo/            # uni-app x Demo（manifest 已开启 vapor）
├── scripts/
│   ├── sync.mjs                   # 原生层 → 插件包 → 各 Demo 的 uni_modules
│   └── release.mjs                # 自动同步、校验并生成发布 zip
├── tests/
│   ├── rtc-core.test.mjs          # 传统 JS Facade / RtcCallSession 回归测试
│   └── rtc-core-x.test.mjs        # uni-app x UTS Facade / RtcCallSession / CallUiStore 回归测试
├── .github/workflows/ci.yml       # 同步校验 + 测试 + 发布构建
└── package.json                   # 仓库脚本，不发布 npm 包
```

`examples/*/uni_modules` 是同步生成的产物。为保证 clone 后可以直接用 HBuilderX 打开运行，这些目录会随仓库提交，但**不要手工修改**。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| HBuilderX（传统版） | 4.0 或更高版本 |
| HBuilderX（uni-app x） | 5.34 或更高版本 |
| Android | minSdkVersion 21，当前 ABI 为 `arm64-v8a` |
| iOS | 真机 + 有效开发签名 |
| Agora Android SDK | `io.agora.rtc:full-sdk:4.5.2` |
| Agora iOS SDK | `AgoraRtcEngine_iOS/RtcBasic` 4.5.2 |
| Node.js（仅仓库脚本与测试） | 22.6 或更高版本 |

Android 首次构建需要访问 Maven Central，iOS 首次构建需要 CocoaPods 环境；摄像头、麦克风和原生视频渲染必须用真机验证。

## 快速开始

```bash
git clone git@github.com:Easemob-Community/easemob-agora-UniApp-demo.git
```

| 场景 | 用 HBuilderX 打开 |
| --- | --- |
| 传统 uni-app | `examples/uni-app-demo` |
| uni-app x / 蒸汽模式 | `examples/uni-app-x-demo` |

### 配置 Agora 凭据

1. 在声网控制台创建项目，获取 App ID。
2. 启用 App Certificate 时，为「频道名 + 数字 UID」生成临时 Token。
3. 启动 Demo 后填写 App ID、频道名、UID 和 Token。

```text
App ID:      YOUR_APP_ID
Channel:     demo-room
UID:         1001
Temp Token:  YOUR_TEMP_TOKEN
```

两台设备使用相同频道名、不同 UID；`uid=0` 表示由 SDK 分配数字 UID。仓库不包含任何真实凭据。

### 制作自定义基座

1. HBuilderX →「运行 → 运行到手机或模拟器 → 制作自定义调试基座」。
2. 分别制作 Android / iOS 基座，再选择该基座运行到真机。
3. 修改 `utssdk/` 下的原生代码、SDK 依赖或原生组件后，必须重新制作基座。

各 Demo 的详细步骤见 [传统 Demo 说明](examples/uni-app-demo/README.md) 与 [uni-app x Demo 说明](examples/uni-app-x-demo/README.md)。

## 开发流程

### 同步机制

```text
packages/agora-rtc-native/utssdk
        │  npm run sync
        ├──────────────► packages/em-agora-rtc-uts/utssdk
        └──────────────► packages/em-agora-rtc-uts-x/utssdk

packages/em-agora-rtc-uts      ─┐
packages/em-callkit-app        ─┼─► examples/uni-app-demo/uni_modules
packages/em-agora-rtc-uts-x    ─┐
packages/em-callkit-app-x      ─┼─► examples/uni-app-x-demo/uni_modules
```

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run sync` | 原生层同步到两个 RTC 包，再把插件包同步到各 Demo |
| `npm run sync:check` | 只校验不写入，发现漂移即失败，CI 使用 |
| `npm test` | 运行双栈共 40 项核心回归测试 |
| `npm run release` | 自动同步并生成 `release/<插件 ID>/` 与 zip |

### 修改代码的正确姿势

1. 原生实现（Android/iOS 桥、权限、渲染）：改 `packages/agora-rtc-native/utssdk`。
2. 传统包 JS Facade、`RtcCallSession`、nvue 组件：改 `packages/em-agora-rtc-uts`。
3. X 包 Promise UTS Facade、`RtcCallSession`、诊断日志、API 声明与 `.uvue` 组件：改 `packages/em-agora-rtc-uts-x`。
4. 传统通话 UI：改 `packages/em-callkit-app`；X 通话 UI 与共享行为层：改 `packages/em-callkit-app-x`。
5. 执行 `npm run sync`，再用 HBuilderX 打开对应 Demo 验证；X 包同时验证标准模式与 Vapor。
6. 提交前执行 `npm run sync:check && npm test`。

## 发布

```bash
npm run release
```

产物：

```text
release/
├── em-agora-rtc-uts/        + em-agora-rtc-uts.zip
├── em-agora-rtc-uts-x/      + em-agora-rtc-uts-x.zip
├── em-callkit-app/          + em-callkit-app.zip
└── em-callkit-app-x/        + em-callkit-app-x.zip
```

发布脚本会强制校验：

- 每个包的版本号与自身 `changelog.md` 中的 `## <version>` 一致。
- 产物不含 `.DS_Store`、空目录，且同步结果与 `packages/` 完全一致。
- `em-agora-rtc-uts-x` 不含 JS Facade 与 `index.vue`，必须包含 `.uvue` 组件及全部 UTS Facade、Session、日志模块。
- `em-agora-rtc-uts` 必须保留 JS Facade 与 nvue 组件，不包含 `.uvue` 组件。
- `em-callkit-app-x` 必须包含共享 UTS 行为层、一对一/一对多 `.uvue` 组件及图标/铃音资源，不包含传统 JS mixin 或 nvue 组件。
- `uni_modules.dependencies` 中的依赖都在发布列表内。

约定：

- 两个 RTC 包（`em-agora-rtc-uts` / `em-agora-rtc-uts-x`）保持版本号对齐，两个 UI 包（`em-callkit-app` / `em-callkit-app-x`）保持版本号对齐。
- 建议发布顺序：`em-agora-rtc-uts` → `em-callkit-app`；`em-agora-rtc-uts-x` → `em-callkit-app-x`。
- Git tag 使用 `<插件 ID>@<version>`，例如 `em-agora-rtc-uts@1.1.1`。
- `release/` 为本地构建产物，已被 gitignore。

## 常见问题

**标准基座 / H5 为什么没有画面？**
插件依赖原生 SDK 与 nvue/`.uvue` 原生视图，必须使用自定义基座或正式 App。

**应该安装 `em-agora-rtc-uts` 还是 `em-agora-rtc-uts-x`？**
看工程类型：传统 uni-app 用前者，uni-app x（含蒸汽模式）用后者。两者不要同时安装。

**为什么 `examples/*/uni_modules` 修改后会被覆盖？**
该目录由 `npm run sync` 生成。请修改 `packages/` 下对应源码，再重新同步。

**视频画面黑屏或交换后消失？**
检查页面是否为 `.nvue` / `.uvue`、原生视图是否设置了明确尺寸、同一 UID 是否绑定了多个 Canvas。主副画面交换应先统一解绑再统一绑定。

**Token 报错（如 `-17`）？**
确认 App ID、Token、频道名、UID 完全匹配且未过期；失败后先离开频道清理旧连接再重试。

## 文档索引

- 传统 uni-app 插件：[packages/em-agora-rtc-uts/readme.md](packages/em-agora-rtc-uts/readme.md)
- uni-app x 插件：[packages/em-agora-rtc-uts-x/readme.md](packages/em-agora-rtc-uts-x/readme.md)
- 传统通话 UI：[packages/em-callkit-app/README.md](packages/em-callkit-app/README.md)
- uni-app x 通话 UI：[packages/em-callkit-app-x/README.md](packages/em-callkit-app-x/README.md)
- 传统 Demo：[examples/uni-app-demo/README.md](examples/uni-app-demo/README.md)
- uni-app x Demo：[examples/uni-app-x-demo/README.md](examples/uni-app-x-demo/README.md)

## 许可证

各插件包按各自 `package.json` 声明的 MIT 协议分发；集成的 Agora 原生 SDK 遵循声网官方许可与服务条款。
