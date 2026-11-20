// 错误码文案统一维护在 rtc-errors.js，页面从这里引用即可。
export { rtcErrorMessage, connectionErrorMessage } from './rtc-errors'

/**
 * 本地调试配置。
 *
 * 安全约定：
 * - 仓库里不保存真实 App ID、Token 或 App Certificate。
 * - App ID / 频道名 / UID 只保存在本机 storage，方便重复调试；
 * - Token 不落盘，避免长期凭据留在客户端或被误提交。
 *
 * 生产环境请由宿主向服务端按频道和 UID 动态申请 Token。
 */
const STORAGE_KEY = 'agora-rtc:debug-settings'

function readStoredSettings() {
	try {
		const value = uni.getStorageSync(STORAGE_KEY)
		if (!value) return {}
		if (typeof value === 'string') return JSON.parse(value)
		return typeof value === 'object' ? value : {}
	} catch (error) {
		console.warn('[rtc-settings] 读取本地配置失败', error)
		return {}
	}
}

/** 保存 App ID / 频道名 / UID（不保存 Token）。 */
export function saveRtcSettings(settings = {}) {
	try {
		const current = readStoredSettings()
		const next = {
			appId: String(settings.appId || current.appId || '').trim(),
			channelName: String(settings.channelName || current.channelName || '').trim(),
			uid: String(settings.uid || current.uid || '').trim()
		}
		uni.setStorageSync(STORAGE_KEY, JSON.stringify(next))
		return next
	} catch (error) {
		console.warn('[rtc-settings] 保存本地配置失败', error)
		return {}
	}
}

export function clearRtcSettings() {
	try {
		uni.removeStorageSync(STORAGE_KEY)
	} catch (error) {
		console.warn('[rtc-settings] 清除本地配置失败', error)
	}
}

/** 各场景共用的调试配置；默认不包含任何真实凭据。 */
export function createRtcSettings() {
	const stored = readStoredSettings()
	return {
		appId: String(stored.appId || ''),
		channelName: String(stored.channelName || ''),
		token: '',
		uid: String(stored.uid || Math.floor(Math.random() * 900000) + 100000)
	}
}
