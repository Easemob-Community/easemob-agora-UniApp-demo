<template>
	<scroll-view class="page" scroll-y>
		<view class="hero">
			<view class="brand-row">
				<view class="brand-mark"><text class="brand-mark-text">A</text></view>
				<text class="brand">AGORA RTC</text>
			</view>
			<text class="hero-title">实时互动，从这里开始</text>
			<text class="hero-subtitle">选择一个场景，体验稳定、低延迟的实时音视频能力</text>
		</view>

		<view class="section-heading">
			<text class="section-title">场景列表</text>
			<text class="section-count">4 个场景</text>
		</view>

		<view class="scene-list">
			<view v-for="scene in scenes" :key="scene.key" class="scene-card" hover-class="scene-card-hover"
				@click="openScene(scene)">
				<view class="scene-icon" :class="scene.key">
					<image class="scene-icon-image" :src="scene.icon" mode="aspectFit" />
				</view>
				<view class="scene-content">
					<view class="scene-title-row">
						<text class="scene-title">{{ scene.title }}</text>
						<text v-if="!scene.available" class="scene-badge">敬请期待</text>
					</view>
					<text class="scene-description">{{ scene.description }}</text>
				</view>
				<image class="scene-arrow" :class="{ disabled: !scene.available }" src="/static/icons/chevron-right.png"
					mode="aspectFit" />
			</view>
		</view>

		<view class="footer">
			<view class="footer-dot"></view>
			<text class="footer-text">Android / iOS · Agora RTC 4.5.2</text>
		</view>
	</scroll-view>
</template>

<script>
	export default {
		data() {
			return {
				scenes: [{
					key: 'voice',
					icon: '/static/icons/home-voice.png',
					title: '一对一语音聊天',
					description: '纯音频通话，随时开关麦克风',
					url: '/pages/voice/voice',
					available: true
				}, {
					key: 'video',
					icon: '/static/icons/home-video.png',
					title: '一对一音视频',
					description: '双窗视频画面，支持切换与设备控制',
					url: '/pages/video/video',
					available: true
				}, {
					key: 'group',
					icon: '/static/icons/home-group.png',
					title: '群音视频',
					description: '多人实时互动，可配置列数的网格展示',
					url: '/pages/group/group',
					available: true
				}, {
					key: 'live',
					icon: '/static/icons/home-live.png',
					title: '直播场景',
					description: '主播与观众实时互动，功能后续开放',
					url: '',
					available: false
				}]
			}
		},
		methods: {
			openScene(scene) {
				if (!scene.available) {
					uni.showToast({
						title: '直播场景正在规划中，敬请期待',
						icon: 'none'
					})
					return
				}
				uni.navigateTo({
					url: scene.url
				})
			}
		}
	}
</script>

<style>
	page {
		background: #f5f7fb;
	}

	.page {
		flex: 1;
		height: 100vh;
		background: #f5f7fb;
	}

	.hero {
		padding: 54rpx 36rpx 46rpx;
		background: #101c36;
		border-radius: 0 0 40rpx 40rpx;
	}

	.brand-row {
		display: flex;
		flex-direction: row;
		align-items: center;
		margin-bottom: 48rpx;
	}

	.brand-mark {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52rpx;
		height: 52rpx;
		margin-right: 16rpx;
		border-radius: 16rpx;
		background: #4d7cfe;
	}

	.brand-mark-text {
		color: #ffffff;
		font-size: 30rpx;
		font-weight: 700;
	}

	.brand {
		color: #cbd7f3;
		font-size: 25rpx;
		font-weight: 600;
		letter-spacing: 3rpx;
	}

	.hero-title {
		color: #ffffff;
		font-size: 46rpx;
		font-weight: 700;
		line-height: 64rpx;
	}

	.hero-subtitle {
		margin-top: 16rpx;
		color: #9eaccb;
		font-size: 26rpx;
		line-height: 42rpx;
	}

	.section-heading {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		padding: 36rpx 32rpx 20rpx;
	}

	.section-title {
		color: #17233d;
		font-size: 30rpx;
		font-weight: 600;
	}

	.section-count {
		color: #929cb0;
		font-size: 23rpx;
	}

	.scene-list {
		padding: 0 24rpx;
	}

	.scene-card {
		display: flex;
		flex-direction: row;
		align-items: center;
		margin-bottom: 20rpx;
		padding: 28rpx 24rpx;
		border: 1rpx solid #edf0f6;
		border-radius: 24rpx;
		background: #ffffff;
	}

	.scene-card-hover {
		background: #f0f4ff;
		transform: scale(0.99);
	}

	.scene-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 96rpx;
		height: 96rpx;
		margin-right: 24rpx;
		border-radius: 26rpx;
	}

	.scene-icon.voice {
		background: #e9efff;
	}

	.scene-icon.video {
		background: #e7f7f2;
	}

	.scene-icon.group {
		background: #fff1e5;
	}

	.scene-icon.live {
		background: #f1edf9;
	}

	.scene-icon-image {
		width: 48rpx;
		height: 48rpx;
	}

	.scene-content {
		flex: 1;
	}

	.scene-title-row {
		display: flex;
		flex-direction: row;
		align-items: center;
	}

	.scene-title {
		color: #18243b;
		font-size: 30rpx;
		font-weight: 600;
	}

	.scene-badge {
		margin-left: 12rpx;
		padding: 4rpx 10rpx;
		border-radius: 8rpx;
		background: #f1edf9;
		color: #9175ae;
		font-size: 18rpx;
	}

	.scene-description {
		margin-top: 10rpx;
		color: #8993a7;
		font-size: 23rpx;
		line-height: 34rpx;
	}

	.scene-arrow {
		width: 32rpx;
		height: 32rpx;
		margin-left: 14rpx;
	}

	.scene-arrow.disabled {
		opacity: 0.4;
	}

	.footer {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		padding: 26rpx 24rpx 52rpx;
	}

	.footer-dot {
		width: 10rpx;
		height: 10rpx;
		margin-right: 10rpx;
		border-radius: 5rpx;
		background: #56b894;
	}

	.footer-text {
		color: #a0a9b9;
		font-size: 21rpx;
	}
</style>
