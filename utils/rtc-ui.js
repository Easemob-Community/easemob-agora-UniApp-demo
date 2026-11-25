import { openPermissionSettings, RTC_ERROR_CATEGORY } from '../uni_modules/easemob-agora-rtc-uts/index.js'

/** Demo 统一错误展示；权限错误提供系统设置入口。 */
export function showRtcError(error) {
  const message = error && (error.userMessage || error.message) ?
    (error.userMessage || error.message) :
    String(error)
  if (error && error.category === RTC_ERROR_CATEGORY.PERMISSION) {
    uni.showModal({
      title: '需要音视频权限',
      content: message,
      confirmText: '去设置',
      cancelText: '取消',
      success: ({ confirm }) => {
        if (confirm) openPermissionSettings().catch(() => {})
      }
    })
    return
  }
  uni.showToast({ title: message, icon: 'none', duration: 3000 })
}
