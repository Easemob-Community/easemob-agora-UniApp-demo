# Easemob Agora UniApp Demo

基于 **uni-app Vue 3、nvue 和 UTS** 的声网 RTC 4.x 音视频通话示例，支持 Android 和 iOS。项目包含 `em-agora-rtc-uts` 引擎插件、`em-callkit-app` 默认通话 UI 插件，以及无头通话控制器。

> 本项目使用原生 RTC SDK，只能运行在包含插件的 **App 自定义基座或正式 App** 中。标准基座、H5 和小程序不能运行当前实现。

## 功能特性

- 一对一语音通话：麦克风、扬声器/听筒、结束通话。
- 一对一视频通话：全屏主画面、本地小窗、主副画面交换、摄像头开关和前后镜头切换。
- 一对多音视频通话：成员网格、点击展开主窗口、成员上下线和媒体状态展示。
- 模拟出局/入局呼叫页、昵称和头像、内置铃音；真实呼叫信令由业务方接入。
- Android `SurfaceView`、iOS `UIView` 原生视频渲染。
- 权限申请、初始化、入房等待、超时、取消、离房和销毁的完整生命周期管理。
- 可复用 `RtcCallSession`，也可只使用 JS Facade 或自定义通话 UI。
- 本地诊断日志自动脱敏，不上传日志。
- TypeScript 类型声明和核心并发回归测试。

当前不包含多频道、多 Engine 并行、屏幕共享、美颜、RTMP/CDN 推流、大小流和 HarmonyOS NEXT 适配。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| HBuilderX | 4.0 或更高版本，建议使用最新稳定版 |
| uni-app | Vue 3；原生视频页面使用 `.nvue` |
| Android | minSdkVersion 21；当前 ABI 为 `arm64-v8a` |
| iOS | Deployment Target 13.0；需要有效开发签名 |
| Agora Android SDK | `io.agora.rtc:full-sdk:4.5.2` |
| Agora iOS SDK | `AgoraRtcEngine_iOS/RtcBasic` 4.5.2 |
| 核心测试 | Node.js 18 或更高版本 |

Android 首次构建需要访问 Maven Central；iOS 首次构建需要 CocoaPods 环境。摄像头、麦克风和原生视频渲染必须使用真机验证。

## 快速开始

### 1. 获取项目

```bash
git clone git@github.com:Easemob-Community/easemob-agora-UniApp-demo.git
```

使用 HBuilderX 打开仓库下的 `examples/uni-app-demo` 目录。

### 2. 准备声网凭据

1. 在声网控制台创建项目并取得 App ID。
2. 如果项目启用了 App Certificate，为频道名和数字 UID 生成临时 Token。
3. 启动 Demo 后，在页面中填写 App ID、频道名、UID 和临时 Token。

示例配置仅用于说明，仓库不包含真实凭据：

```text
App ID:      YOUR_APP_ID
Channel:     demo-room
UID:         1001
Temp Token:  YOUR_TEMP_TOKEN
```

两台设备使用相同频道名和不同 UID。`uid=0` 表示由 SDK 分配数字 UID。

### 3. 制作并运行自定义基座

1. 在 HBuilderX 中选择“运行 → 运行到手机或模拟器 → 制作自定义调试基座”。
2. 分别制作 Android 或 iOS 基座。
3. 选择该自定义基座运行到真机。
4. 使用两台设备加入同一频道，验证双向音视频。

修改 `utssdk/` 中的原生代码、SDK 依赖或原生组件后，需要重新制作自定义基座。

## 使用默认通话 UI

> 默认 UI 由 `uni_modules/em-callkit-app` 提供；`em-agora-rtc-uts` 只保留引擎、原生视频组件与无头控制器。

一对一视频：

```vue
<agora-call-one-to-one
  ref="call"
  app-id="YOUR_APP_ID"
  channel-name="demo-room"
  token="YOUR_TEMP_TOKEN"
  :uid="1001"
  media-type="video"
  @hangup="handleHangup"
  @error="handleError"
/>
```

一对多视频：

```vue
<agora-call-group
  ref="call"
  app-id="YOUR_APP_ID"
  channel-name="demo-room"
  token="YOUR_TEMP_TOKEN"
  :uid="1001"
  media-type="video"
  :columns="3"
  :max-remote-users="8"
  @hangup="handleHangup"
  @error="handleError"
/>
```

一对一和一对多默认视频编码参数均为 **960×540、24 fps、Adaptive 方向、标准码率**。竖屏采集时输出为竖屏方向，不需要根据手机屏幕像素设置推流尺寸。可通过以下 props 覆盖：

```vue
<agora-call-one-to-one
  :video-encoder-width="960"
  :video-encoder-height="540"
  :video-encoder-frame-rate="24"
/>
```

完整 props、slots、events、theme 和方法见 [em-agora-rtc-uts 手册的默认 UI 章节](uni_modules/em-agora-rtc-uts/readme.md)（历史文档，组件已迁至 `em-callkit-app`）；组件归属与内置 UI 说明见 [em-callkit-app 使用手册](uni_modules/em-callkit-app/README.md)。

## 使用无头控制器

需要完全自定义 UI 时，可使用 `RtcCallSession`：

```js
import { RtcCallSession } from './uni_modules/em-agora-rtc-uts/session.js'

const session = new RtcCallSession()
await session.join({
  appId: 'YOUR_APP_ID',
  channelName: 'demo-room',
  token: 'YOUR_TEMP_TOKEN',
  uid: 1001,
  mediaType: 'video'
})

await session.setAudioMuted(true)
await session.leave()
await session.dispose()
```

`RtcCallSession` 负责权限、初始化、入房等待、设备操作、退出和销毁，不处理页面路由或业务信令。

## 原生视频注意事项

- `agora-video-view` 必须用于 `.nvue` 页面，不能直接在普通 `.vue` WebView 页面中渲染。
- 原生视图需要明确的 `px` 或 `rpx` 尺寸，不要只写 `height: 100%`。
- `uid=0` 表示本地画面，`uid>0` 表示远端数字 UID。
- 组件挂载或绑定目标变化后，需要按默认组件的绑定流程调用 `bindVideo(uid)`。
- 同一 UID 不应同时绑定多个原生 Canvas；主副画面交换时先统一解绑，再统一绑定。
- `hidden` 为等比裁满，`fit` 为完整显示并可能留边。
- 一对多只给已经入房的远端用户创建卡片；被邀请但尚未入房的名单需要由业务信令提供。

## 权限配置

Android 权限在 `manifest.json` 中配置，包括网络、摄像头、麦克风、音频设置、常亮和蓝牙权限。Android 12 及以上设备的蓝牙设备切换需要 `BLUETOOTH_CONNECT` 运行时授权；拒绝蓝牙授权不应阻塞普通音视频通话。

iOS 摄像头和麦克风用途说明位于：

```text
manifest.json
  └─ app-plus.distribute.ios.privacyDescription
```

语音场景只申请麦克风权限，不会因摄像头权限被拒绝而阻塞通话。

## 凭据与安全

仓库已按以下约定处理敏感信息：

- 不包含真实 Agora App ID、App Certificate、Token、签名、密码或生产密钥。
- 页面中的 App ID 默认为空，Token 输入使用密码模式。
- 仅将 App ID、频道名和 UID 保存到本机 storage，便于重复调试；**Token 不持久化**。
- `unpackage/`、HBuilderX 本地配置、日志和环境变量文件不提交到 Git。
- 诊断日志会脱敏 Token、证书、密码和 App ID，但仍建议导出前人工检查。

生产环境必须由服务端使用 App Certificate 动态签发 Token。**不要把 App Certificate 或长期 Token 放入客户端、Demo、Git 仓库或公开接口。**

## 本地诊断日志

插件默认将 API 调用、错误、原生事件和 Session 状态变化写入 App 私有目录：

```text
_doc/easemob-rtc.log
```

单文件最大 2 MiB，达到轮转条件后清空重写。日志不会自动上传；可通过 `flushRtcLogs()` 和 `clearRtcLogs()` 管理，详见插件手册。

## 测试

在仓库根目录运行核心生命周期、参数校验、取消/重入、owner 隔离和日志脱敏回归：

```bash
npm test
```

当前核心测试共 20 项。测试结果不代替 Android/iOS 原生编译和真机验收。

建议真机覆盖：

- 一对一主副画面交换、摄像头开关和前后台切换。
- 一对多成员加入、离开、关闭/恢复视频、展开和收回主窗口。
- 入房中挂断、快速退出重进、连续结束和重拨。
- 错误 Token、权限拒绝、断网重连和音频路由切换。
- Android/iOS 双端互通、横竖屏、画面方向和不同屏幕尺寸。

## 项目结构

```text
examples/uni-app-demo/
├── App.vue
├── main.js
├── manifest.json
├── pages.json
├── pages/
│   ├── home/index.vue              # 场景入口
│   ├── voice/voice.nvue            # 一对一语音 Demo
│   ├── video/video.nvue            # 一对一视频 Demo
│   └── group/group.nvue            # 一对多音视频 Demo
├── static/                         # 页面资源
├── utils/                          # 页面配置、错误展示和兼容入口
└── uni_modules/                    # 由仓库根目录 npm run sync 生成，勿直接修改
    ├── em-agora-rtc-uts/
    │   ├── utssdk/                 # Android/iOS 原生桥和视频组件
    │   ├── index.js                # JS Facade
    │   ├── session.js              # RtcCallSession 公共入口
    │   ├── rtc-call-session.js     # 无头通话控制器
    │   └── index.d.ts              # 类型声明
    └── em-callkit-app/
        ├── components/             # 一对一、一对多和图标组件
        ├── mixins/                 # 默认 UI 共享行为
        ├── static/                 # 通话图标和铃音
        └── README.md               # UI 使用手册
```

插件源码位于仓库 `packages/em-agora-rtc-uts` 与 `packages/em-callkit-app`，原生层统一来自 `packages/agora-rtc-native`；核心测试位于仓库根目录 `tests/rtc-core.test.mjs`。

## 常见问题

### 标准基座或 H5 为什么没有画面？

当前插件依赖 Android/iOS 原生 SDK 和 nvue 原生组件，必须使用自定义基座或正式 App，不支持 H5、小程序和标准基座。

### 为什么提示 Token 错误或 `-17`？

检查 App ID、Token、频道名和 UID 是否匹配，以及 Token 是否过期。`-17` 还可能由失败后的重复入房引起，请先离开并清理旧连接再重试。

### 原生组件为空或提示缺少渲染函数？

确认页面扩展名为 `.nvue`，并为视频组件设置明确尺寸。更新原生组件后需要重新制作自定义基座。

### 画面黑屏或交换后消失？

检查是否给同一 UID 绑定了多个 Canvas，以及主副窗口交换是否遵循“先统一解绑，再统一绑定”。摄像头关闭后的占位层和原生视图生命周期也应保持一致。

更多 API、事件和故障排查见 [em-agora-rtc-uts 引擎手册](uni_modules/em-agora-rtc-uts/readme.md) 与 [em-callkit-app UI 手册](uni_modules/em-callkit-app/README.md)。

## 贡献

提交前请运行核心测试，并检查 diff 中不包含真实凭据、构建产物、本地签名、日志或个人路径。涉及原生代码的修改，请同时说明 Android/iOS 编译和真机验证结果。

## 许可证

当前项目未附加开源许可证；二次分发或商用前请先确认授权。
