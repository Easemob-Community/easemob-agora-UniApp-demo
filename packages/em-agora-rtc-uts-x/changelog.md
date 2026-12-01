# 更新日志

## 1.0.0 (2026-12-01)
首个独立 uni-app x 发布版本。

- 支持 uni-app x 标准模式与蒸汽模式（Vapor），要求 HBuilderX / uni-app x 5.34 或兼容的更新版本。
- 支持 Android/iOS 单频道音视频通话，原生 SDK 为 Agora RTC 4.5.2。
- 提供回调式 UTS API、TypeScript 声明，以及基于 `.uvue + native-view` 的标准模式 `agora-video-view` 组件。
- 支持本地预览、远端视频渲染、摄像头切换、麦克风静音、扬声器/听筒切换、预览暂停与恢复。
- 默认视频编码基线为 960×540、24 fps、Adaptive 方向和标准码率。
- Android 默认使用 `TextureView`，需要时可显式改用 `SurfaceView`。
- Android 内置 RTC 必需权限声明，运行时仍由业务调用权限申请 API。
- 不包含传统 uni-app nvue、Promise JS Facade、`RtcCallSession` 或本地诊断日志功能。
