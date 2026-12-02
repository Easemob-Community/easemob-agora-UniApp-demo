# uni-app x Demo

基于 **uni-app x + 蒸汽（Vapor）模式** 的 Agora RTC 示例。启动页 `pages/rtc-demo/rtc-demo.uvue` 保留原生 UTS API 直连测试，并可通过页面顶部按钮进入 `pages/callkit-demo/callkit-demo.uvue` 默认通话 UI 测试页。

## 运行

1. 使用 HBuilderX 打开仓库下的 `examples/uni-app-x-demo` 目录，要求 HBuilderX / uni-app x 5.34 或更高版本。
2. `manifest.json` 已开启 `uni-app-x.vapor: true`，也应在标准模式下复测。
3. 制作并运行 Android / iOS 自定义调试基座，标准基座不支持原生插件。
4. 在项目根目录创建 `.env` 并写入 `VITE_AGORA_APP_ID=你的AppID`，两个 Demo 页面会自动读取；该文件已被 `.gitignore` 忽略，不会提交。未配置时仍可在页面输入框手动填写。
5. 在页面中填写频道名、UID 与临时 Token，两端使用同一频道、不同 UID 即可互通。
6. CallKit Demo 可选择一对一/一对多、视频/纯语音；两台设备分别进入相同频道验证通话。

## 说明

- 插件源码位于 `packages/em-agora-rtc-uts-x` 和 `packages/em-callkit-app-x`，当前目录的两个 `uni_modules/` 插件均由仓库根目录 `npm run sync` 生成，请勿直接修改。
- `em-agora-rtc-uts-x` 包含原生 UTS API、Promise Facade、`RtcCallSession`、本地诊断日志和 `.uvue` 原生视图。
- `em-callkit-app-x` 复用 RTC X 包的 Session 与原生视图，提供一对一和一对多 `.uvue` 默认通话 UI，不重复包含原生 SDK。
- 默认 UI 不包含 IM 信令、邀请/接听流程、系统来电或 Token 服务。
- 完整 API、事件与排障说明见 [RTC X 插件手册](../../packages/em-agora-rtc-uts-x/readme.md) 和 [CallKit X 插件手册](../../packages/em-callkit-app-x/README.md)。
- Node 同步检查与测试不能替代 HBuilderX 的 UTS 编译；必须真机验证 Android / iOS 的标准模式与 Vapor。
