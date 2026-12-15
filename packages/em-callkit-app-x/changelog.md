# 更新日志

## 0.2.1 (2026-12-15)
与 `em-callkit-app` 对齐版本号，完善市场元数据与测试覆盖。

- 补齐 `package.json` 中的 `dcloudext` 插件市场元数据（声明 `vapor: "√"` 蒸汽模式兼容）与仓库地址。
- 为 `CallUiStore` 共享行为层新增本地视频恢复与预览挂起回归测试。

## 0.1.0 (2026-12-01)
首个 uni-app x 默认通话 UI 版本。

- 新增 `agora-call-one-to-one.uvue`：一对一音视频通话、呼叫页、主副画面交换与小窗拖动、通话计时、铃音及自动隐藏控制层。
- 新增 `agora-call-group.uvue`：一对多音视频网格、成员展开/收回、人数限制、远端音视频状态、待入房成员及昵称头像。
- 新增 `CallUiStore` 共享行为层，复用 `em-agora-rtc-uts-x` 的 `RtcCallSession`，统一权限、入退房、设备控制、错误与重连处理。
- 新增内置图标和主叫/被叫铃音、TypeScript 类型声明，支持标准模式与 Vapor。
- 不包含 IM 信令、邀请/接听流程、系统来电、后台保活和 RTC Token 服务。
