const { test } = require('node:test')
const assert = require('node:assert/strict')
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
  for (const name of ['TouchStart', 'TouchEnd', 'TouchCancel', 'Hide', 'Show', 'WindowResize']) wx['on' + name] = fn => { callbacks[name] = fn }
  const app = startGame()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(app.ready, true)
  assert.ok(loadingText.every(text => /^[\d%↻]+$/.test(text)), loadingText.join('|'))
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
