# 更新日志

## 1.0.0 (2026-11-26)
首个发布版本。

- 支持 Android/iOS 单频道音视频通话，原生 SDK 为 Agora RTC 4.5.2
- 提供 Promise 风格 JS Facade、无头通话控制器 `RtcCallSession` 与 TypeScript 声明
- 支持本地预览、远端视频渲染、摄像头切换、麦克风静音、扬声器/听筒切换、预览暂停与恢复
- 提供本地诊断日志 `easemob-rtc.log`（应用私有目录，不会自动上传）
- 默认通话 UI、图标与铃音由独立插件 `em-callkit-app` 提供
- 新增 uni-app x 适配：标准模式 `agora-video-view` 组件（`.uvue` + `native-view`）、UTS 入口直连，最低 HBuilderX 4.31
- Android 视频渲染默认改用 `TextureView`：uni-app x 页面的原生渲染层不为 `SurfaceView` 挖洞，画面会被窗口层遮住导致黑屏；需要时仍可显式传 `renderType="surface"`
- 插件内置 `utssdk/app-android/AndroidManifest.xml`，自动声明摄像头/麦克风等 RTC 必需权限
- Android 视频渲染默认改用 `TextureView`：uni-app x 页面的原生渲染层不为 `SurfaceView` 挖洞，画面会被窗口层遮住导致黑屏；需要时仍可显式传 `renderType="surface"`
- 插件内置 `utssdk/app-android/AndroidManifest.xml`，自动声明摄像头/麦克风等 RTC 必需权限
