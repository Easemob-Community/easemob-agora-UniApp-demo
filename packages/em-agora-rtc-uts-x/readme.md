# em-agora-rtc-uts-x

环信 Agora RTC 4.x 的 uni-app x UTS 插件，支持 Android/iOS 单频道音视频通话、标准模式与蒸汽模式（Vapor）。原生视频组件使用 `native-view` 标准模式实现。

当前原生 SDK 版本：**Agora RTC 4.5.2**。

> 本插件包含原生代码和第三方 SDK，只能运行在包含本插件的 App 自定义基座或正式 App 中。标准基座、H5 和小程序不能运行。
>
> 不要与旧插件 `em-agora-rtc-uts` 同时安装，否则会产生 Agora 原生依赖和组件名称冲突。旧插件继续用于传统 uni-app nvue。

## 1. 环境与平台

| 项目 | 要求 |
| --- | --- |
| HBuilderX / uni-app x | 5.34 或兼容的更新版本 |
| 页面与组件 | `.uvue`，支持标准模式和 Vapor |
| Android | minSdkVersion 21，当前原生配置为 arm64-v8a |
| iOS | Deployment Target 16.0 |
| Agora RTC | Android/iOS 4.5.2 |

Vapor 由宿主项目的 `manifest.json` 开启：

```json
{
  "uni-app-x": {
    "vapor": true
  }
}
```

插件的 `dcloudext.vapor=√` 表示兼容 Vapor，不会代替宿主项目开启该模式。

## 2. 安装

通过 DCloud 插件市场导入，或将插件目录放到宿主项目：

```text
uni_modules/
└── em-agora-rtc-uts-x/
    ├── package.json
    ├── index.d.ts
    ├── components/agora-video-view/agora-video-view.uvue
    └── utssdk/
```

安装后需要重新制作包含本插件的自定义调试基座。修改 `utssdk` 中的原生代码或依赖后，也需要重新制作基座。

## 3. 快速接入

### 3.1 导入并监听事件

```ts
import {
  setEventListener,
  requestPermissions,
  createRtcEngine,
  joinChannel,
  leaveChannel,
  destroyRtcEngine
} from '@/uni_modules/em-agora-rtc-uts-x'

setEventListener((event : string, data : UTSJSONObject) => {
  console.log(`RTC event: ${event}`, data)
})
```

页面销毁时依次离房、销毁引擎；不再使用事件监听时传 `null`：

```ts
leaveChannel()
destroyRtcEngine()
setEventListener(null)
```

### 3.2 申请权限并创建引擎

```ts
requestPermissions({ audio: true, video: true }, (granted : boolean) => {
  if (!granted) {
    uni.showToast({ title: '需要麦克风和摄像头权限', icon: 'none' })
    return
  }
  const result = createRtcEngine('YOUR_APP_ID')
  if (result != 0) console.error(`创建引擎失败：${result}`)
})
```

纯语音通话使用 `{ audio: true, video: false }`，避免申请摄像头权限。

### 3.3 加入频道

```ts
const result = joinChannel({
  channelName: 'demo-room',
  token: '',
  uid: 0,
  publishAudio: true,
  publishVideo: true,
  autoSubscribeAudio: true,
  autoSubscribeVideo: true,
  videoEncoderWidth: 960,
  videoEncoderHeight: 540,
  videoEncoderFrameRate: 24,
  videoOrientationMode: 'adaptive'
})
```

返回 `0` 只表示入房请求已提交，真实入房结果通过 `joinChannelSuccess` 或 `error` 事件返回。`uid=0` 表示由 SDK 分配数字 UID；启用 App Certificate 时必须传入与频道和 UID 匹配的有效 Token。

一对一和一对多场景建议使用统一的视频编码基线：**960×540、24 fps、Adaptive 方向、标准码率**。

## 4. 原生视频组件

组件支持 easycom，无需手动注册：

```vue
<agora-video-view
  ref="localView"
  :uid="0"
  render-type="texture"
  render-mode="hidden"
  @bind-error="onBindError"
/>
```

本地预览需要在原生视图初始化后显式绑定：

```ts
const localView = ref<ComponentPublicInstance | null>(null)

function bindLocalVideo() {
  const view = localView.value
  if (view == null) return
  view.$callMethod('bindVideo', 0)
}
```

远端用户使用实际远端 UID 调用 `bindVideo(remoteUid)`。组件卸载时会释放原生视图，但业务仍需负责离房和销毁引擎。

### 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `uid` | number | 0 | 0 为本地预览，大于 0 为远端用户 |
| `render-type` | string | texture | Android 可选 `texture`/`surface`；iOS 使用 UIView |
| `render-mode` | string | hidden | Agora 渲染模式，如 `hidden`/`fit` |
| `corner-radius` | number | 0 | 原生视图圆角 |

Android 默认使用 `TextureView`，避免原生渲染层被窗口遮挡；只有明确需要 `SurfaceView` 时才使用 `surface`。

### 方法与事件

| 名称 | 说明 |
| --- | --- |
| `bindVideo(uid)` | 绑定本地或远端视频，返回原生结果码 |
| `unbindVideo()` | 解绑当前视频 |
| `setDragTranslation(dx, dy)` | 设置小窗拖动位移 |
| `clearDragTranslation()` | 清除小窗位移 |
| `bind-error` | 绑定或解绑失败，payload 包含 `code`、`uid`、`operation` |

## 5. UTS API

以下引擎和媒体方法除特别说明外均返回 `number`，`0` 表示成功，非 `0` 表示原生错误码。

| API | 说明 |
| --- | --- |
| `setEventListener(callback)` | 设置唯一事件监听器，传 `null` 移除 |
| `requestPermissions(options, callback)` | 按音频/视频场景申请运行时权限 |
| `createRtcEngine(appId)` | 创建或复用引擎，更换 App ID 前先销毁 |
| `destroyRtcEngine()` | 销毁引擎并清空原生监听器，无返回值 |
| `joinChannel(options)` | 提交入房请求 |
| `leaveChannel()` | 离开当前频道 |
| `enableVideo()` | 启用视频模块 |
| `startPreview()` / `stopPreview()` | 开始或停止本地预览 |
| `enableLocalAudio(enabled)` / `enableLocalVideo(enabled)` | 启用或停用本地音频/视频 |
| `muteLocalAudioStream(muted)` / `muteLocalVideoStream(muted)` | 静音或停止发布本地视频流 |
| `switchCamera()` | 切换前后摄像头 |
| `setEnableSpeakerphone(enabled)` | 切换扬声器/听筒，外部设备与系统策略可能影响结果 |

## 6. 原生事件

| 事件 | 主要字段 |
| --- | --- |
| `engineInitialized` | `appId` |
| `joinChannelSuccess` | `channel`、`uid`、`elapsed` |
| `leaveChannel` | `duration` |
| `userJoined` / `userOffline` | `uid`，另含 `elapsed` 或 `reason` |
| `connectionStateChanged` | `state`、`reason` |
| `remoteVideoStateChanged` / `remoteAudioStateChanged` | `uid`、`state`、`reason`、`elapsed` |
| `videoSizeChanged` | `uid`、`width`、`height`、`rotation` |
| `error` | `code` |

`videoSizeChanged` 的宽高为旋转前尺寸；`uid=0` 表示本地预览。

## 7. 权限、隐私与发布检查

- Android 插件已声明网络、摄像头、麦克风、音频路由和蓝牙相关权限，运行时仍需调用 `requestPermissions`。
- iOS 需在宿主项目中填写摄像头和麦克风用途说明。
- 摄像头画面和麦克风音频仅在通话期间实时采集并通过 Agora RTC 传输，插件不落地存储。
- 发布应用前配置正式 App ID 与 Token 服务，不要把真实凭据硬编码到公开源码。
- 上架前分别在 Android/iOS 真机验证标准模式和 Vapor 构建，以及入退房、本地/远端画面、麦克风、摄像头和扬声器切换。

本版本不包含传统 uni-app 的 Promise JS Facade、`RtcCallSession`、nvue 组件或本地诊断日志功能。
