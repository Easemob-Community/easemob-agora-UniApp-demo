import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/**
 * 无原生依赖的 Facade/Session 测试运行时。
 * 每个用例都有独立 VM 和 singleton，避免测试之间共享 Engine 状态。
 */
async function createRuntime() {
  const calls = []
  let eventListener = null
  let destroyError = null
  let onCreate = null
  let speakerphoneResult = 0
  const nativeHooks = new Map()
  const timers = []
  const activeTimers = new Map()
  let nextTimerId = 1
  const mockSetTimeout = (callback, delay) => {
    const timer = { id: nextTimerId, callback, delay, cleared: false }
    nextTimerId += 1
    timers.push(timer)
    activeTimers.set(timer.id, timer)
    return timer.id
  }
  const mockClearTimeout = (id) => {
    const timer = activeTimers.get(id)
    if (!timer) return
    timer.cleared = true
    activeTimers.delete(id)
  }
  const native = {
    setEventListener(callback) {
      eventListener = callback
    },
    requestPermissions(_options, callback) {
      callback(true)
    },
    createRtcEngine() {
      calls.push({ name: 'createRtcEngine' })
      if (onCreate) onCreate()
      return 0
    },
    destroyRtcEngine() {
      calls.push({ name: 'destroyRtcEngine' })
      if (destroyError) throw destroyError
    }
  }
  const names = [
    'joinChannel', 'leaveChannel', 'startPreview', 'stopPreview', 'enableVideo',
    'enableLocalAudio', 'enableLocalVideo', 'muteLocalAudioStream',
    'muteLocalVideoStream', 'switchCamera', 'setEnableSpeakerphone'
  ]
  names.forEach((name) => {
    native[name] = (...args) => {
      calls.push({ name, args })
      const hook = nativeHooks.get(name)
      const result = hook ? hook(...args) : undefined
      if (result !== undefined) return result
      return name === 'setEnableSpeakerphone' ? speakerphoneResult : 0
    }
  })

  const context = vm.createContext({
    __native: native,
    console,
    setTimeout: mockSetTimeout,
    clearTimeout: mockClearTimeout,
    Number,
    String,
    Boolean,
    Map,
    Set,
    Promise,
    Error,
    TypeError
  })
  const cache = new Map()

  async function load(filename) {
    const absolute = path.resolve(ROOT, filename)
    if (cache.has(absolute)) return cache.get(absolute)
    let source = fs.readFileSync(absolute, 'utf8')
    if (filename === 'packages/em-agora-rtc-uts/index.js') {
      source = source.replace(
        "import * as native from '@/uni_modules/em-agora-rtc-uts'",
        'const native = globalThis.__native'
      )
    }
    const module = new vm.SourceTextModule(source, {
      context,
      identifier: absolute
    })
    cache.set(absolute, module)
    await module.link((specifier, referencing) => {
      return load(path.resolve(path.dirname(referencing.identifier), specifier))
    })
    return module
  }

  const constants = await load('packages/em-agora-rtc-uts/rtc-constants.js')
  await constants.evaluate()
  const errors = await load('packages/em-agora-rtc-uts/rtc-errors.js')
  await errors.evaluate()
  const facade = await load('packages/em-agora-rtc-uts/index.js')
  await facade.evaluate()
  const sessionModule = await load('packages/em-agora-rtc-uts/session.js')
  await sessionModule.evaluate()
  const mixinModule = await load('packages/em-callkit-app/mixins/call-ui.js')
  await mixinModule.evaluate()

  return {
    calls,
    timers,
    callComponent: mixinModule.namespace.default,
    RtcCallSession: sessionModule.namespace.RtcCallSession,
    RTC_EVENT: constants.namespace.RTC_EVENT,
    facade: facade.namespace,
    async loadPageFacade() {
      // 模拟 nvue 加载独立的 JS 模块实例，与宿主共用同一个原生监听器。
      const filename = 'packages/em-agora-rtc-uts/index.js'
      cache.delete(path.resolve(ROOT, filename))
      const pageFacade = await load(filename)
      await pageFacade.evaluate()
    },
    emit(event, data = {}) {
      assert.equal(typeof eventListener, 'function', 'native listener should be registered')
      eventListener(event, data)
    },
    setDestroyError(error) {
      destroyError = error
    },
    onCreate(callback) {
      onCreate = callback
    },
    setSpeakerphoneResult(result) {
      speakerphoneResult = result
    },
    setNativeHook(name, callback) {
      if (callback) nativeHooks.set(name, callback)
      else nativeHooks.delete(name)
    },
    fireTimer(timer) {
      activeTimers.delete(timer.id)
      timer.cleared = true
      timer.callback()
    }
  }
}

function joinOptions(overrides = {}) {
  return {
    appId: 'test-app',
    channelName: 'test-channel',
    token: '',
    uid: 0,
    publishAudio: true,
    publishVideo: true,
    autoSubscribeAudio: true,
    autoSubscribeVideo: true,
    permissionOptions: { audio: true, video: true },
    ...overrides
  }
}

async function waitFor(predicate, message = 'condition') {
  for (let index = 0; index < 50; index += 1) {
    if (predicate()) return
    await new Promise((resolve) => setImmediate(resolve))
  }
  assert.fail(`Timed out waiting for ${message}`)
}

async function within(promise, message) {
  let timer
  try {
    return await Promise.race([
      promise,
      new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(new Error(message)), 500)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}

async function settleJoin(runtime, session, promise, uid = 10001, expectedJoinCount = 1) {
  await waitFor(
    () => runtime.calls.filter((call) => call.name === 'joinChannel').length >= expectedJoinCount,
    `native join #${expectedJoinCount}`
  )
  runtime.emit('joinChannelSuccess', {
    channel: 'test-channel',
    uid,
    elapsed: 1
  })
  return promise
}

test('创建引擎前注册监听，恢复全屏加载 nvue 模块不会覆盖宿主监听', async () => {
  const runtime = await createRuntime()
  const received = []
  runtime.facade.on('userJoined', ({ uid }) => received.push(uid))
  runtime.onCreate(() => runtime.emit('userJoined', { uid: 101 }))
  await runtime.facade.initialize('test-app')
  await runtime.loadPageFacade()
  runtime.emit('userJoined', { uid: 202 })
  assert.deepEqual(received, [101, 202])
})

test('旧入房的成功、离开和超时回调不会结束新 attempt', async () => {
  const runtime = await createRuntime()
  const owner = {}
  await runtime.facade.initialize('test-app', owner)
  const first = runtime.facade.joinChannelAndWait(joinOptions({
    channelName: 'old-channel',
    uid: 101
  }), owner)
  const firstRejection = assert.rejects(first, (error) => error.category === 'cancelled')
  await waitFor(() => runtime.timers.length === 1, 'first join timer')
  const oldTimer = runtime.timers[0]

  await runtime.facade.leaveChannel(owner)
  await firstRejection
  let secondSettled = false
  const second = runtime.facade.joinChannelAndWait(joinOptions({
    channelName: 'new-channel',
    uid: 202
  }), owner)
  second.then(() => {
    secondSettled = true
  }, () => {
    secondSettled = true
  })
  await waitFor(() => runtime.calls.filter((call) => call.name === 'joinChannel').length === 2, 'second join')

  runtime.emit('leaveChannel', { duration: 1 })
  runtime.emit('joinChannelSuccess', { channel: 'old-channel', uid: 101, elapsed: 1 })
  runtime.emit('joinChannelSuccess', { channel: 'new-channel', uid: 101, elapsed: 1 })
  runtime.fireTimer(oldTimer)
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(secondSettled, false)

  runtime.emit('joinChannelSuccess', { channel: 'new-channel', uid: 202, elapsed: 1 })
  const result = await second
  assert.equal(result.channel, 'new-channel')
  assert.equal(result.uid, 202)
  await runtime.facade.destroy(owner)
})

test('原生离开和当前 attempt 超时都会 settle 入房等待', async () => {
  const runtime = await createRuntime()
  const owner = {}
  await runtime.facade.initialize('test-app', owner)
  const leaving = runtime.facade.joinChannelAndWait(joinOptions({ uid: 101 }), owner)
  const leaveRejection = assert.rejects(leaving, (error) => error.category === 'cancelled')
  await waitFor(() => runtime.timers.length === 1, 'native leave attempt')
  runtime.emit('leaveChannel', { duration: 1 })
  await leaveRejection

  const timingOut = runtime.facade.joinChannelAndWait(joinOptions({ uid: 102 }), owner)
  const timeoutRejection = assert.rejects(timingOut, (error) => error.category === 'timeout')
  await waitFor(() => runtime.timers.length === 2, 'timeout attempt')
  runtime.fireTimer(runtime.timers[1])
  await timeoutRejection
  await waitFor(() => runtime.calls.some((call) => call.name === 'leaveChannel'), 'timeout cleanup')
  await runtime.facade.destroy(owner)
})

test('owner 接管会取消旧入房并清理迟到连接', async () => {
  const runtime = await createRuntime()
  const oldSession = new runtime.RtcCallSession()
  const newSession = new runtime.RtcCallSession()
  const oldJoin = oldSession.join(joinOptions({ channelName: 'old-channel', uid: 101 }))
  const oldRejection = assert.rejects(oldJoin, (error) => error.category === 'cancelled')
  await waitFor(() => runtime.calls.some((call) => call.name === 'joinChannel'), 'old native join')

  await newSession.initialize('test-app')
  await oldRejection
  assert.equal(runtime.calls.filter((call) => call.name === 'leaveChannel').length, 1)
  runtime.emit('joinChannelSuccess', { channel: 'old-channel', uid: 101, elapsed: 1 })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(oldSession.joined, false)
  assert.equal(oldSession.channelActive, false)

  await oldSession.dispose()
  await newSession.dispose()
})

test('设备 await 阶段 leave/cancel 后不会继续原生入房', async () => {
  for (const mode of ['leave', 'cancel']) {
    const runtime = await createRuntime()
    const session = new runtime.RtcCallSession()
    let leaving
    runtime.setNativeHook('enableLocalAudio', () => {
      if (mode === 'leave') leaving = session.leave()
      else session.cancelPendingOperations()
    })
    const joining = session.join(joinOptions())
    const rejection = assert.rejects(joining, (error) => error.category === 'cancelled')
    await rejection
    if (leaving) await leaving
    await waitFor(() => runtime.calls.some((call) => call.name === 'leaveChannel'), `${mode} cleanup`)
    assert.equal(runtime.calls.some((call) => call.name === 'joinChannel'), false)
    assert.equal(runtime.calls.filter((call) => call.name === 'leaveChannel').length, 1)
    assert.equal(session.state, 'ready')
    await session.dispose()
  }
})

test('已提交入房取消后清理迟到成功且 leave 复用同一次清理', async () => {
  const runtime = await createRuntime()
  const session = new runtime.RtcCallSession()
  const joining = session.join(joinOptions({ uid: 101 }))
  const rejection = assert.rejects(joining, (error) => error.category === 'cancelled')
  await waitFor(() => runtime.calls.some((call) => call.name === 'joinChannel'), 'submitted join')

  session.cancelPendingOperations()
  const leaving = session.leave()
  await rejection
  await leaving
  assert.equal(runtime.calls.filter((call) => call.name === 'leaveChannel').length, 1)
  runtime.emit('joinChannelSuccess', { channel: 'test-channel', uid: 101, elapsed: 1 })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(session.joined, false)
  assert.equal(session.channelActive, false)
  assert.equal(session.state, 'ready')
  await session.dispose()
})

test('默认路由阶段的 dispose 不会被路由 catch 吞掉', async () => {
  const runtime = await createRuntime()
  const session = new runtime.RtcCallSession()
  let disposing
  runtime.setNativeHook('setEnableSpeakerphone', () => {
    disposing = session.dispose()
    return -3
  })
  const joining = session.join(joinOptions())
  const rejection = assert.rejects(joining, (error) => error.category === 'cancelled')
  settleJoin(runtime, session, joining).catch(() => {})
  await rejection
  await disposing
  assert.equal(session.state, 'disposed')
})

test('Engine 状态返回码统一归为 state', async () => {
  const runtime = await createRuntime()
  assert.equal(runtime.facade.createNativeError(-1001, 'joinChannel').category, 'state')
  assert.equal(runtime.facade.createNativeError(-1002, 'initialize').category, 'state')
  assert.equal(runtime.facade.createNativeError(-2, 'joinChannel').category, 'parameter')
})

test('旧 Session 失去所有权后不能操作新 Engine', async () => {
  const runtime = await createRuntime()
  const oldSession = new runtime.RtcCallSession()
  const newSession = new runtime.RtcCallSession()
  await oldSession.initialize('test-app')
  await newSession.initialize('test-app')

  await assert.rejects(oldSession.muteLocalAudio(true), (error) => {
    assert.equal(error.category, 'state')
    return true
  })
  assert.equal(runtime.calls.some((call) => call.name === 'muteLocalAudioStream'), false)
  assert.equal(runtime.facade.isEngineOwner(oldSession.owner), false)

  await oldSession.dispose()
  await newSession.dispose()
})

test('Session.off 不会清除其他 Session 的订阅', async () => {
  const runtime = await createRuntime()
  const oldSession = new runtime.RtcCallSession()
  const newSession = new runtime.RtcCallSession()
  let received = 0
  newSession.on(runtime.RTC_EVENT.USER_JOINED, () => {
    received += 1
  })

  await newSession.initialize('test-app')
  oldSession.off(runtime.RTC_EVENT.USER_JOINED)
  runtime.emit(runtime.RTC_EVENT.USER_JOINED, { uid: 20001, elapsed: 1 })
  assert.equal(received, 1)

  await oldSession.dispose()
  await newSession.dispose()
})

test('初始音频/视频静音均先于原生入房执行', async () => {
  const runtime = await createRuntime()
  const session = new runtime.RtcCallSession()
  const joining = session.join(joinOptions({
    initialAudioMuted: true,
    initialVideoMuted: true
  }))
  await settleJoin(runtime, session, joining)
  await joining

  const joinIndex = runtime.calls.findIndex((call) => call.name === 'joinChannel')
  const audioMuteIndex = runtime.calls.findIndex((call) => call.name === 'muteLocalAudioStream')
  const videoMuteIndex = runtime.calls.findIndex((call) => call.name === 'muteLocalVideoStream')
  const videoEnable = runtime.calls.find((call) => call.name === 'enableLocalVideo')
  assert.ok(audioMuteIndex >= 0 && audioMuteIndex < joinIndex)
  assert.ok(videoMuteIndex >= 0 && videoMuteIndex < joinIndex)
  assert.deepEqual(audioMuteIndex >= 0 ? runtime.calls[audioMuteIndex].args : [], [true])
  assert.deepEqual(videoMuteIndex >= 0 ? runtime.calls[videoMuteIndex].args : [], [true])
  assert.deepEqual(videoEnable.args, [false])
  assert.equal(runtime.calls.some((call) => call.name === 'startPreview'), false)

  await session.dispose()
})

test('视频默认扬声器、语音默认听筒且路由设置在入房成功后执行', async () => {
  const runtime = await createRuntime()
  const videoSession = new runtime.RtcCallSession()
  const videoJoin = videoSession.join(joinOptions())
  await settleJoin(runtime, videoSession, videoJoin)
  await videoJoin
  const videoRoute = runtime.calls.find((call) => call.name === 'setEnableSpeakerphone')
  assert.deepEqual(videoRoute.args, [true])
  assert.ok(runtime.calls.indexOf(videoRoute) > runtime.calls.findIndex((call) => call.name === 'joinChannel'))
  await videoSession.dispose()

  const audioSession = new runtime.RtcCallSession()
  const audioJoin = audioSession.join(joinOptions({
    publishVideo: false,
    autoSubscribeVideo: false,
    permissionOptions: { audio: true, video: false }
  }))
  await settleJoin(runtime, audioSession, audioJoin, 10001, 2)
  await audioJoin
  const routes = runtime.calls.filter((call) => call.name === 'setEnableSpeakerphone')
  assert.deepEqual(routes[routes.length - 1].args, [false])
  await audioSession.dispose()
})

test('默认音频路由失败不会将已入房的 Session 置为失败', async () => {
  const runtime = await createRuntime()
  runtime.setSpeakerphoneResult(-3)
  const session = new runtime.RtcCallSession()
  const joining = session.join(joinOptions({
    publishVideo: false,
    autoSubscribeVideo: false,
    permissionOptions: { audio: true, video: false }
  }))
  await settleJoin(runtime, session, joining)
  await joining
  assert.equal(session.state, 'joined')
  assert.equal(session.channelActive, true)
  assert.equal(session.error, null)
  await session.dispose()
})

test('入房显式传递默认及自定义视频编码参数并拒绝非法值', async () => {
  const runtime = await createRuntime()
  const oneToOne = new runtime.RtcCallSession()
  const oneToOneJoin = oneToOne.join(joinOptions())
  await settleJoin(runtime, oneToOne, oneToOneJoin)
  await oneToOneJoin
  const defaultOptions = runtime.calls.find((call) => call.name === 'joinChannel').args[0]
  assert.equal(defaultOptions.videoEncoderWidth, 960)
  assert.equal(defaultOptions.videoEncoderHeight, 540)
  assert.equal(defaultOptions.videoEncoderFrameRate, 24)
  assert.equal(defaultOptions.videoOrientationMode, 'adaptive')
  await oneToOne.dispose()

  const group = new runtime.RtcCallSession()
  const groupJoin = group.join(joinOptions({
    videoEncoderWidth: 320,
    videoEncoderHeight: 180,
    videoEncoderFrameRate: 15,
    videoOrientationMode: 'portrait'
  }))
  await settleJoin(runtime, group, groupJoin, 10001, 2)
  await groupJoin
  const groupOptions = runtime.calls.filter((call) => call.name === 'joinChannel')[1].args[0]
  assert.equal(groupOptions.videoEncoderWidth, 320)
  assert.equal(groupOptions.videoEncoderHeight, 180)
  assert.equal(groupOptions.videoEncoderFrameRate, 15)
  assert.equal(groupOptions.videoOrientationMode, 'portrait')
  await group.dispose()

  await runtime.facade.initialize('test-app')
  await assert.rejects(
    runtime.facade.joinChannel(joinOptions({ videoEncoderWidth: 0 })),
    (error) => error.category === 'parameter' && /videoEncoderWidth/.test(error.message)
  )
  await assert.rejects(
    runtime.facade.joinChannel(joinOptions({ videoEncoderHeight: 360.5 })),
    (error) => error.category === 'parameter' && /videoEncoderHeight/.test(error.message)
  )
  await assert.rejects(
    runtime.facade.joinChannel(joinOptions({ videoEncoderFrameRate: 20 })),
    (error) => error.category === 'parameter' && /videoEncoderFrameRate/.test(error.message)
  )
  await assert.rejects(
    runtime.facade.joinChannel(joinOptions({ videoOrientationMode: 'fixed' })),
    (error) => error.category === 'parameter' && /videoOrientationMode/.test(error.message)
  )
})

test('本地日志使用 easemob-rtc.log、统一调用 ID 并脱敏 Token', async () => {
  const writes = []
  const requestedFiles = []
  let truncations = 0
  let failNextAppend = false
  const writer = {
    length: 0,
    onwrite: null,
    onerror: null,
    seek(position) {
      this.length = position
    },
    write(line) {
      writes.push(line)
      if (failNextAppend) {
        failNextAppend = false
        this.onerror(new Error('mock append failure'))
        return
      }
      this.onwrite()
    },
    truncate(position) {
      truncations += 1
      this.length = position
      this.onwrite()
    }
  }
  const context = vm.createContext({
    console: { log() {}, warn() {}, error() {} },
    plus: {
      io: {
        resolveLocalFileSystemURL(path, success) {
          success({
            getFile(name, _options, callback) {
              requestedFiles.push(name)
              callback({
                fullPath: `_doc/${name}`,
                createWriter(done) {
                  done(writer)
                }
              })
            }
          })
        }
      }
    }
  })
  const filename = path.resolve(ROOT, 'packages/em-agora-rtc-uts/rtc-logger.js')
  const module = new vm.SourceTextModule(fs.readFileSync(filename, 'utf8'), { context, identifier: filename })
  await module.link(() => assert.fail('logger must not have external imports'))
  await module.evaluate()
  const logger = module.namespace
  await logger.traceRtcApi('joinChannel', {
    appId: '1234567890abcdef',
    token: 'never-write-this-token'
  }, async () => ({ code: 0 }))
  await logger.flushRtcLogs()
  const content = writes.join('')
  assert.deepEqual(requestedFiles, ['easemob-rtc.log'])
  assert.equal(content.includes('never-write-this-token'), false)
  assert.match(content, /\[REDACTED:length=\d+\]/)
  assert.match(content, /1234\*\*\*cdef/)
  const callId = content.match(/"callId":"([^"]+)"/)[1]
  assert.ok(content.includes(`[${callId}] API joinChannel START`))
  assert.ok(content.includes(`API joinChannel SUCCESS`))

  writer.length = logger.RTC_LOG_MAX_BYTES
  logger.rtcLogger.info('NEWEST AFTER ROLLOVER')
  await logger.flushRtcLogs()
  assert.equal(truncations, 1)
  assert.ok(writes[writes.length - 1].includes('NEWEST AFTER ROLLOVER'))

  writer.length = logger.RTC_LOG_MAX_BYTES
  failNextAppend = true
  logger.rtcLogger.info('APPEND ERROR AFTER ROLLOVER')
  await within(logger.flushRtcLogs(), 'append error should settle log queue')
  logger.rtcLogger.info('WRITE AFTER APPEND ERROR')
  await within(logger.flushRtcLogs(), 'later log should not be blocked')
  assert.equal(truncations, 2)
  assert.ok(writes[writes.length - 1].includes('WRITE AFTER APPEND ERROR'))
})

test('Session 在 joining/joined 状态拒绝重入', async () => {
  const runtime = await createRuntime()
  const session = new runtime.RtcCallSession()
  const joining = session.join(joinOptions())
  await waitFor(() => session.state === 'joining', 'joining state')
  await assert.rejects(session.join(joinOptions()), (error) => error.category === 'state')
  await settleJoin(runtime, session, joining)
  await joining
  await assert.rejects(session.join(joinOptions()), (error) => error.category === 'state')

  await session.leave()
  await session.dispose()
})

test('连接失败后的重试先 leave 旧频道再 join', async () => {
  const runtime = await createRuntime()
  const session = new runtime.RtcCallSession()
  const firstJoin = session.join(joinOptions())
  await settleJoin(runtime, session, firstJoin)
  await firstJoin

  session.handleConnectionFailure({ state: 5, reason: 1 })
  assert.equal(session.state, 'failed')
  assert.equal(session.channelActive, true)
  const retry = session.join(joinOptions())
  await waitFor(() => runtime.calls.filter((call) => call.name === 'joinChannel').length === 2, 'retry join')
  const leaveIndex = runtime.calls.findIndex((call) => call.name === 'leaveChannel')
  const joinIndexes = runtime.calls.reduce((indexes, call, index) => {
    if (call.name === 'joinChannel') indexes.push(index)
    return indexes
  }, [])
  const secondJoinIndex = joinIndexes[1]
  assert.ok(leaveIndex >= 0 && leaveIndex < secondJoinIndex)
  runtime.emit('joinChannelSuccess', { channel: 'test-channel', uid: 10001, elapsed: 1 })
  await retry
  assert.equal(session.state, 'joined')

  await session.dispose()
})

test('初始化完成前取消会销毁本次创建的 Engine', async () => {
  const runtime = await createRuntime()
  const session = new runtime.RtcCallSession()
  runtime.onCreate(() => session.cancelPendingOperations())

  await assert.rejects(session.initialize('test-app'), (error) => error.category === 'cancelled')
  await waitFor(() => runtime.calls.some((call) => call.name === 'destroyRtcEngine'), 'cancel cleanup')
  assert.equal(session.initialized, false)
  assert.equal(session.appId, '')
})

test('关闭本地视频失败时恢复此前解绑的原生视图', async () => {
  const runtime = await createRuntime()
  let rebound = 0
  const context = {
    isVideo: true,
    videoMuted: false,
    disposed: false,
    session: {
      engineReady: true,
      async enableLocalVideo() {
        throw new Error('mock camera failure')
      }
    },
    beforeLocalVideoDisabled() {},
    onLocalVideoChanged() {
      rebound += 1
    }
  }

  await assert.rejects(
    runtime.callComponent.methods.setVideoMuted.call(context, true),
    /mock camera failure/
  )
  assert.equal(rebound, 1)
  assert.equal(context.videoMuted, false)
})

test('恢复预览失败时保留 previewSuspended 供后续重试', async () => {
  const runtime = await createRuntime()
  const context = {
    previewSuspended: true,
    videoMuted: false,
    disposed: false,
    session: {
      engineReady: true,
      async startPreview() {
        throw new Error('mock preview failure')
      }
    }
  }

  await assert.rejects(
    runtime.callComponent.methods.resumePreview.call(context),
    /mock preview failure/
  )
  assert.equal(context.previewSuspended, true)
})

test('原生销毁异常后 Facade 状态仍可重新初始化', async () => {
  const runtime = await createRuntime()
  const session = new runtime.RtcCallSession()
  await session.initialize('test-app')
  runtime.setDestroyError(new Error('mock destroy failure'))

  await assert.rejects(session.dispose(), /mock destroy failure/)
  assert.equal(runtime.facade.isEngineOwner(session.owner), true)
  const next = new runtime.RtcCallSession()
  await next.initialize('test-app')
  assert.equal(next.engineReady, true)
  runtime.setDestroyError(null)
  await next.dispose()
})
