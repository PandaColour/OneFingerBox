const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { AudioManager } = require('../js/audio-manager')
const { startGame } = require('../js/runtime')

test('audio contexts are bounded and disposed when app hides or sound is disabled', () => {
  const contexts = []
  global.wx = {
    getStorageSync: () => '', setStorageSync() {},
    createInnerAudioContext() {
      const audio = { play() {}, pause() {}, stop() {}, destroy() { this.destroyed = true }, onEnded() {}, onError() {} }
      contexts.push(audio); return audio
    }
  }
  const audio = new AudioManager(); audio.init()
  for (let i = 0; i < 30; i++) audio.playSound('kill')
  assert.ok(contexts.filter(c => !c.destroyed).length <= 8)
  audio.toggleSound()
  assert.equal(contexts.filter(c => !c.destroyed).length, 0)
  audio.playBGM(); const bgm = audio.bgm
  audio.suspend(); assert.equal(audio.suspended, true)
  audio.resume(); assert.equal(audio.bgm, bgm)
  audio.stopBGM(); assert.equal(bgm.destroyed, true)
})

test('runtime cancels interrupted touches and auto-pauses on hide without losing tutorial state', async () => {
  const callbacks = {}, frames = [], loadingText = []
  const ctx = new Proxy({ fillText: text => loadingText.push(String(text)), getImageData() {
    const data = new Uint8ClampedArray(4 * 4 * 4)
    for (let i = 3; i < data.length; i += 4) data[i] = 255
    return { width: 4, height: 4, data }
  } }, { get(target, key) { return key in target ? target[key] : () => {} } })
  global.requestAnimationFrame = fn => frames.push(fn)
  global.wx = {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({ width: 4, height: 4, set src(value) { queueMicrotask(() => this.onload()) } }),
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 }),
    getStorageSync: () => '', setStorageSync() {},
    createInnerAudioContext: () => ({ play() {}, pause() {}, stop() {}, destroy() {}, onEnded() {}, onError() {} }),
  }
  for (const name of ['TouchStart', 'TouchEnd', 'TouchCancel', 'Hide', 'Show', 'WindowResize', 'ShareAppMessage']) wx['on' + name] = fn => { callbacks[name] = fn }
  const app = startGame()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(app.ready, true)
  assert.ok(loadingText.includes('冒险仓库'), 'loading page identifies the same game as the main menu')
  assert.ok(loadingText.every(text => text === '冒险仓库' || /^[\d%↻]+$/.test(text)), loadingText.join('|'))
  assert.equal(callbacks.ShareAppMessage().title, '冒险仓库：用箱子击退怪物！')
  assert.equal(frames.length, 1)
  app.scenes.showScene('game', { level: 1 })
  const scene = app.scenes.currentScene, grid = scene.grid
  scene.score = 300
  callbacks.Hide(); assert.equal(app.scenes.currentSceneName, 'setting')
  callbacks.Show(); assert.equal(app.scenes.currentSceneName, 'setting')
  app.scenes.currentScene.onTouchEnd(320, 240)
  assert.equal(app.scenes.currentScene, scene); assert.equal(scene.grid, grid); assert.equal(scene.score, 300)
  const pos = scene.gridToScreen(2, 8)
  const touch = { identifier: 7, clientX: app.scenes.offsetX + (pos.x + 38) * app.scenes.scale, clientY: app.scenes.offsetY + (pos.y + 35) * app.scenes.scale }
  callbacks.TouchStart({ touches: [touch] }); callbacks.TouchCancel()
  callbacks.TouchEnd({ changedTouches: [touch] })
  assert.equal(scene.heroMoving, false)
  callbacks.TouchStart({ touches: [touch] }); callbacks.TouchEnd({ changedTouches: [touch] })
  assert.equal(scene.heroMoving, true)
  frames.shift()()
  assert.equal(frames.length, 1, 'one render loop only')
  delete global.requestAnimationFrame
})

async function createRuntimeHarness() {
  const callbacks = {}, frames = []
  const ctx = new Proxy({ getImageData() {
    const data = new Uint8ClampedArray(4 * 4 * 4)
    for (let i = 3; i < data.length; i += 4) data[i] = 255
    return { width: 4, height: 4, data }
  } }, { get(target, key) { return key in target ? target[key] : () => {} } })
  global.requestAnimationFrame = fn => frames.push(fn)
  global.wx = {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({ width: 4, height: 4, set src(value) { queueMicrotask(() => this.onload()) } }),
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 }),
    getStorageSync: () => '', setStorageSync() {},
    createInnerAudioContext: () => ({ play() {}, pause() {}, stop() {}, destroy() {}, onEnded() {}, onError() {} }),
  }
  for (const name of ['TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel', 'Hide', 'Show', 'WindowResize']) {
    wx['on' + name] = fn => { callbacks[name] = fn }
  }
  const app = startGame()
  await new Promise(resolve => setImmediate(resolve))
  return { app, callbacks, frames }
}

test('runtime forwards simultaneous pointer starts and moves once per identifier', async t => {
  t.after(() => { delete global.requestAnimationFrame })
  const { app, callbacks } = await createRuntimeHarness()
  const calls = []
  app.scenes.handleTouch = (...args) => calls.push(args)
  const one = { identifier: 11, clientX: 10, clientY: 20 }
  const two = { identifier: 22, clientX: 30, clientY: 40 }
  callbacks.TouchStart({ touches: [one], changedTouches: [one] })
  callbacks.TouchStart({ touches: [one, two], changedTouches: [two] })
  callbacks.TouchStart({ touches: [one, two] })
  callbacks.TouchMove({ touches: [one, { ...two, clientX: 35 }], changedTouches: [{ ...two, clientX: 35 }] })
  assert.deepEqual(calls, [
    ['start', 10, 20, 11],
    ['start', 30, 40, 22],
    ['move', 35, 40, 22],
  ])
})

test('runtime cancels one pointer without losing another and supports global cancel', async t => {
  t.after(() => { delete global.requestAnimationFrame })
  const { app, callbacks } = await createRuntimeHarness()
  const calls = []
  app.scenes.handleTouch = (...args) => calls.push(args)
  const one = { identifier: 1, clientX: 10, clientY: 20 }
  const two = { identifier: 2, clientX: 30, clientY: 40 }
  callbacks.TouchStart({ changedTouches: [one, two], touches: [one, two] })
  callbacks.TouchCancel({ changedTouches: [one], touches: [two] })
  callbacks.TouchMove({ changedTouches: [{ ...two, clientX: 31 }], touches: [two] })
  callbacks.TouchCancel({})
  callbacks.TouchEnd({ changedTouches: [two], touches: [] })
  assert.deepEqual(calls.slice(2), [
    ['cancel', 10, 20, 1],
    ['move', 31, 40, 2],
    ['cancel'],
  ])
})

test('hide and resize globally cancel pointers and stale releases are ignored', async t => {
  t.after(() => { delete global.requestAnimationFrame })
  const { app, callbacks } = await createRuntimeHarness()
  const calls = []
  app.scenes.handleTouch = (...args) => calls.push(args)
  const touch = { identifier: 9, clientX: 80, clientY: 90 }
  callbacks.TouchStart({ changedTouches: [touch], touches: [touch] })
  callbacks.Hide()
  callbacks.TouchEnd({ changedTouches: [touch], touches: [] })
  callbacks.Show()
  callbacks.TouchStart({ changedTouches: [touch], touches: [touch] })
  callbacks.WindowResize()
  callbacks.TouchEnd({ changedTouches: [touch], touches: [] })
  assert.deepEqual(calls, [
    ['start', 80, 90, 9], ['cancel'],
    ['start', 80, 90, 9], ['cancel'],
  ])
})

test('browser adapter emits WeChat-like multi-pointer touch payloads including moves', () => {
  const handlers = {}, documentHandlers = {}, canvases = []
  class FakeImage {}
  Object.defineProperty(FakeImage.prototype, 'src', { configurable: true, set(value) { this._src = value } })
  const document = {
    hidden: false,
    body: { append() {} },
    createElement(name) {
      assert.equal(name, 'canvas')
      const canvas = { captured: [], setPointerCapture(id) { this.captured.push(id) } }
      canvases.push(canvas); return canvas
    },
    addEventListener(name, fn) { documentHandlers[name] = fn },
  }
  const context = {
    console, document, Image: FakeImage, HTMLImageElement: FakeImage, Audio: class {},
    innerWidth: 375, innerHeight: 667, devicePixelRatio: 2,
    localStorage: { getItem() {}, setItem() {} },
    addEventListener(name, fn) { handlers[name] = fn },
  }
  context.window = context
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../preview/wx-browser.js'), 'utf8'), context)
  const events = []
  for (const name of ['TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel']) {
    context.wx['on' + name](event => events.push([name, event]))
  }
  const canvas = context.wx.createCanvas()
  canvas.onpointerdown({ pointerId: 5, clientX: 10, clientY: 20 })
  canvas.onpointerdown({ pointerId: 6, clientX: 30, clientY: 40 })
  canvas.onpointermove({ pointerId: 6, clientX: 35, clientY: 45 })
  canvas.onpointercancel({ pointerId: 5, clientX: 12, clientY: 22 })
  canvas.onpointerup({ pointerId: 6, clientX: 36, clientY: 46 })
  assert.deepEqual(canvas.captured, [5, 6])
  const summaries = events.map(([name, event]) => [name, [...event.touches].map(t => t.identifier), [...event.changedTouches].map(t => t.identifier)])
  assert.deepEqual(summaries, [
    ['TouchStart', [5], [5]],
    ['TouchStart', [5, 6], [6]],
    ['TouchMove', [5, 6], [6]],
    ['TouchCancel', [6], [5]],
    ['TouchEnd', [], [6]],
  ])
})
