# em-callkit-app-x

基于 `em-agora-rtc-uts-x` 的 uni-app x 默认通话界面，使用 `.uvue + UTS` 编写，支持标准模式与 Vapor。仅支持 Android / iOS App，不支持 Web、小程序和 Harmony。

## 安装与要求

1. 将 `em-agora-rtc-uts-x` 和 `em-callkit-app-x` 同时放入项目的 `uni_modules/`。
2. 使用 HBuilderX / uni-app x 5.34 或更高版本。
3. 按 RTC 插件文档配置声网 AppId、App 证书和麦克风权限；视频通话还需摄像头权限。
4. 运行前执行仓库根目录 `npm run sync`，不要只修改 `examples/uni-app-x-demo/uni_modules/` 下的同步产物。

本包通过 easycom 使用 `em-agora-rtc-uts-x/components/agora-video-view/agora-video-view.uvue`，不包含原生 SDK，不会重复打包 RTC 原生桥。

## 一对一

```vue
<template>
  <agora-call-one-to-one
    app-id="YOUR_AGORA_APP_ID"
    channel-name="demo-channel"
    token=""
    :uid="0"
    media-type="video"
    :auto-join="true"
    remote-name="对方"
    @joined="onJoined"
    @error="onError"
    @hangup="onHangup"
  />
</template>
```

已实现：呼叫页与三点等待动画、主副画面交换、小窗拖动、音视频/扬声器/翻转控制、通话计时、主叫/被叫铃音和控制层自动隐藏。

## 一对多

```vue
<template>
  <agora-call-group
    app-id="YOUR_AGORA_APP_ID"
    channel-name="group-demo"
    token=""
    :uid="0"
    media-type="video"
    :auto-join="true"
    :columns="3"
    :max-remote-users="8"
    :pending-participants="pendingParticipants"
    :remote-profiles="remoteProfiles"
    @remote-user-click="onMemberClick"
  />
</template>
```

已实现：本地与远端网格、点击成员展开/收回、主窗尺寸限制、人数限制、远端麦克风/摄像头状态、待入房成员、昵称和头像。

## 参数、方法和事件

完整类型见 `index.d.ts`。

公共参数包括 `appId`、`channelName`、`token`、`uid`、`mediaType`、`autoJoin`、标题/控制栏开关、初始静音、视频编码参数和主题。视频默认 `960 × 540`、`24 fps`、`adaptive`，Android 视频视图默认 TextureView。

组件通过 ref 暴露：`join()`、`leave()`、`hangUp()`、`dispose()`、`setAudioMuted()`、`setVideoMuted()`、`switchCamera()`、`setSpeakerphoneEnabled()`、`suspendPreview()`、`resumePreview()`。

事件包括 `ready`、`joining`、`joined`、`left`、`user-joined`、`user-offline`、远端音视频状态、设备状态、连接状态、`error`、`hangup` 和 `state-change`。一对一另有 `window-switch`、`chrome-visibility-change`，一对多另有 `remote-user-click`。

`autoJoin=false` 时先检查 `appId` 和 `channelName`，再调用 `join()`。`hangUp()` 已包含退房，`leave()` 只退房。开发 Token 为空仅限快速演示，生产环境必须由服务端签发。

## 重要行为

- 两个皮肤共享 `CallUiStore`，连接状态由 `RtcCallSession` 派生，组件不维护第二套连接状态机。
- 纯语音通话同时关闭摄像头权限、本地视频发布和远端视频订阅。
- 原生视频视图尽量常驻；摄像头关闭或远端视频停止时用占位层覆盖，避免 Android 重建 Canvas 后黑屏。
- 一对一和一对多分别只处理自身视频绑定与展示状态；主副窗交换、网格变化和重连会重新绑定必要视图。
- 铃音仅限应用内。自定义铃音可传应用内可访问路径或 URL；播放失败会回退内置铃音，不包含系统来电 UI。
- uni-app x 未提供屏幕常亮和窗口尺寸变化监听 API，因此本包不声明 `keepScreenOn`；前后台切换请由宿主页面生命周期调用 `suspendPreview()` / `resumePreview()`。

## 不包含

本包只提供默认 RTC 通话 UI，不包含环信 IM 信令、邀请/接听/拒绝流程、成员邀请、系统来电、后台保活、离线推送或 RTC Token 服务。若需要完整 CallKit，请在宿主业务层接入这些能力。

## 真机验证

`npm run sync:check`、Node 测试和 ZIP 发布检查不能替代 UTS 编译。必须分别验证 Android / iOS 的标准模式与 Vapor，覆盖权限拒绝、真实入房、纯语音、主副窗/网格变化、摄像头恢复、重连、前后台、铃音、展开/收回和销毁退出。
