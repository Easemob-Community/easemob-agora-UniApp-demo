import type { Ref } from 'vue'
import type { RtcCallSession, SessionJoinOptions } from 'em-agora-rtc-uts-x/rtc-call-session'
import type { RtcError } from 'em-agora-rtc-uts-x/rtc-facade'

/** 默认通话 UI 的展示状态，由 RtcCallSession 状态派生。 */
export const CALL_UI_STATE : Readonly<{
  IDLE : 'idle'
  REQUESTING_PERMISSION : 'requesting-permission'
  INITIALIZING : 'initializing'
  JOINING : 'joining'
  JOINED : 'joined'
  LEAVING : 'leaving'
  FAILED : 'failed'
  DISPOSED : 'disposed'
}>

export interface CallUiHooks {
  onCallJoined ?: (data : UTSJSONObject) => void
  onCallLeft ?: (data : UTSJSONObject) => void
  onRemoteUserJoined ?: (data : UTSJSONObject) => void
  onRemoteUserOffline ?: (data : UTSJSONObject) => void
  onRemoteVideoState ?: (data : UTSJSONObject) => void
  onRemoteAudioState ?: (data : UTSJSONObject) => void
  onVideoSizeChanged ?: (data : UTSJSONObject) => void
  onConnectionStateChanged ?: (data : UTSJSONObject) => void
  onConnectionFailure ?: (error : RtcError) => void
  onLocalVideoChanged ?: (muted : boolean) => void
  beforeLocalVideoDisabled ?: () => void
  onPreviewResumed ?: () => void
  beforeCallDispose ?: () => void
}

export type CallUiEmit = (event : string, data ?: any) => void

/**
 * 一对一/一对多共享的展示行为层，持有 Session 与全部 UI 状态。
 * 组件销毁时必须调用 dispose()。
 */
export class CallUiStore {
  constructor(hooks : CallUiHooks, emit : CallUiEmit, mediaType ?: 'video' | 'audio')

  session : RtcCallSession
  hooks : CallUiHooks
  readonly isVideo : boolean

  callState : Ref<string>
  busy : Ref<boolean>
  disposed : Ref<boolean>
  localUid : Ref<number>
  joinedUid : Ref<number>
  audioMuted : Ref<boolean>
  videoMuted : Ref<boolean>
  speakerphoneEnabled : Ref<boolean>
  previewSuspended : Ref<boolean>
  reconnecting : Ref<boolean>
  statusText : Ref<string>
  lastError : Ref<RtcError | null>
  windowWidth : Ref<number>
  windowHeight : Ref<number>
  safeAreaTop : Ref<number>
  safeAreaBottom : Ref<number>

  readonly joined : boolean
  readonly joining : boolean
  readonly canJoin : boolean

  join(options : SessionJoinOptions) : Promise<UTSJSONObject | null>
  leave() : Promise<boolean>
  hangUp() : Promise<void>
  dispose() : Promise<void>
  setAudioMuted(muted : boolean) : Promise<void>
  setVideoMuted(muted : boolean) : Promise<void>
  switchCamera() : Promise<void>
  setSpeakerphoneEnabled(enabled : boolean) : Promise<void>
  suspendPreview() : Promise<void>
  resumePreview() : Promise<void>
  reportError(error : Error) : void
  reportVideoBindError(data : UTSJSONObject) : void
  logVideoViewApi(operation : string, ref : string, uid : number, result : number | null) : void
}
