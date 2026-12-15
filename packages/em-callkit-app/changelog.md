# 更新日志

## 0.2.1 (2026-12-15)
- 补齐 `changelog.md` 与 `package.json` 中的 `dcloudext` 插件市场隐私与权限声明元数据。

## 0.2.0 (2026-12-01)
对齐多包仓库结构与依赖规范。

- 迁移至 `packages/em-callkit-app` 独立维护，并通过 `uni_modules.dependencies` 关联 `em-agora-rtc-uts`。
- 保留一对一 `agora-call-one-to-one.nvue`、一对多 `agora-call-group.nvue`、图标组件 `agora-call-icon.nvue` 与 `call-ui.js` mixin。
- 内置主叫/被叫铃音与默认通话图标资源，提供 `src/ui/ui.d.ts` 类型声明。
- 不包含 IM 信令、邀请/接听流程、系统来电与 Token 签发服务。

## 0.1.0 (2026-11-25)
从 RTC 引擎包拆分出的首个默认通话 UI 版本。

- 提供基于 `em-agora-rtc-uts` `RtcCallSession` 的一对一与一对多 `.nvue` 默认音视频通话界面。
- 支持主副画面交换、小窗拖动、通话计时、主被叫铃音及自动隐藏控制栏。
