# uni-app x Demo

基于 **uni-app x + 蒸汽（Vapor）模式** 的 Agora RTC 音视频通话示例，启动页为 `pages/rtc-demo/rtc-demo.uvue`。

## 运行

1. 使用 HBuilderX 打开仓库下的 `examples/uni-app-x-demo` 目录，要求 HBuilderX / uni-app x 5.34 或更高版本。
2. `manifest.json` 已开启 `uni-app-x.vapor: true`，无需额外配置。
3. 制作并运行 Android / iOS 自定义调试基座，标准基座不支持原生插件。
4. 在页面中填写 Agora App ID、频道名、UID 与临时 Token，两端使用同一频道、不同 UID 即可互通。

## 说明

- 插件源码位于 `packages/em-agora-rtc-uts-x`，当前目录的 `uni_modules/em-agora-rtc-uts-x` 由仓库根目录 `npm run sync` 生成，请勿直接修改。
- 本插件仅保留 UTS API 与 `.uvue` 原生视图组件，不包含 JS Facade、`RtcCallSession` 和本地诊断日志。
- 完整 API、事件与排障说明见 [em-agora-rtc-uts-x 插件手册](../../packages/em-agora-rtc-uts-x/readme.md)。
