import type { RtcEventMap } from 'em-agora-rtc-uts-x'
import type { RtcError } from 'em-agora-rtc-uts-x/rtc-facade'

/** 默认 UI 主题；颜色为 CSS 颜色字符串。 */
export interface AgoraCallTheme {
  backgroundColor ?: string
  headerBackgroundColor ?: string
  cardBackgroundColor ?: string
  textColor ?: string
  mutedTextColor ?: string
  statusTextColor ?: string
  errorTextColor ?: string
  placeholderBackgroundColor ?: string
  controlBackgroundColor ?: string
  controlMutedColor ?: string
  accentColor ?: string
  dangerColor ?: string
  callingBackgroundColor ?: string
  callingScrimColor ?: string
  callingNameColor ?: string
  callingLoadingColor ?: string
  callingAvatarBackgroundColor ?: string
}

/** 一对一与一对多默认 UI 的公共输入；通话中不应直接修改入房参数。 */
export interface AgoraCallProps {
  appId : string
  channelName : string
  token ?: string
  uid ?: number
  mediaType ?: 'audio' | 'video'
  autoJoin ?: boolean
  title ?: string
  showHeader ?: boolean
  showControls ?: boolean
  initialAudioMuted ?: boolean
  initialVideoMuted ?: boolean
  videoEncoderWidth ?: number
  videoEncoderHeight ?: number
  videoEncoderFrameRate ?: number
  videoOrientationMode ?: 'adaptive' | 'portrait' | 'landscape'
  theme ?: AgoraCallTheme
}

export interface AgoraCallOneToOneProps extends AgoraCallProps {
  remoteName ?: string
  remoteAvatar ?: string
  showCalling ?: boolean
  showCallingLoading ?: boolean
  callingText ?: string
  callingBackground ?: string
  callingHangupText ?: string
  outgoingRingtone ?: string
  incomingRingtone ?: string
  ringtoneEnabled ?: boolean
  ringtoneVolume ?: number
  ringtoneLoop ?: boolean
  ringtoneObeyMuteSwitch ?: boolean
  callDirection ?: 'outgoing' | 'incoming'
  ringing ?: boolean
  showDuration ?: boolean
  durationPlacement ?: 'top' | 'center'
  durationStart ?: 'remote-joined' | 'local-joined'
  chromeAutoHide ?: boolean
  chromeAutoHideDelay ?: number
}

export interface AgoraCallPendingParticipant {
  userId : string
  nickname ?: string
  avatarURL ?: string
  state ?: 'invited' | 'accepted' | 'joinedRtc' | 'left'
}

export interface AgoraCallRemoteProfile {
  uid ?: string
  userId ?: string
  nickname ?: string
  avatarURL ?: string
}

export interface AgoraCallGroupProps extends AgoraCallProps {
  columns ?: number
  maxRemoteUsers ?: number
  cardAspectRatio ?: number
  pendingParticipants ?: AgoraCallPendingParticipant[]
  remoteProfiles ?: Record<string, AgoraCallRemoteProfile>
}

export type AgoraCallUiState = 'idle' | 'requesting-permission' | 'initializing' | 'joining' | 'joined' | 'leaving' | 'failed' | 'disposed'

/** 一对一与一对多组件通过 ref 暴露的命令式方法。 */
export interface AgoraCallMethods {
  join() : Promise<RtcEventMap['joinChannelSuccess'] | null>
  leave() : Promise<boolean>
  hangUp() : Promise<void>
  dispose() : Promise<void>
  setAudioMuted(muted : boolean) : Promise<void>
  setVideoMuted(muted : boolean) : Promise<void>
  switchCamera() : Promise<void>
  setSpeakerphoneEnabled(enabled : boolean) : Promise<void>
  suspendPreview() : Promise<void>
  resumePreview() : Promise<void>
}

export type AgoraCallEventName = 'ready' | 'joining' | 'joined' | 'left' | 'user-joined' | 'user-offline' |
  'remote-audio-state-changed' | 'remote-video-state-changed' | 'audio-changed' | 'video-changed' |
  'camera-changed' | 'speaker-changed' | 'connection-changed' | 'error' | 'hangup' | 'state-change' |
  'remote-user-click' | 'window-switch' | 'chrome-visibility-change'

export type AgoraCallError = RtcError
export * from './call-ui'
