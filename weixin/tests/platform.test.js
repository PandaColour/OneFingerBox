const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadGameData } = require('../js/storage')
const { SceneManager } = require('../js/scene-manager')
const { ResourceManager } = require('../js/resource-manager')
const { normalizeData } = require('../js/storage')

test('migration continues at the furthest stage without dropping legacy stars or controls', () => {
  const old = normalizeData({
    currentLevel: 2,
    unlockedLevel: 35,
    endlessLevel: 35,
    controlMode: 'gamepad',
    levelStars: { 1: 3, 32: 2 },
  })
  assert.equal(old.currentLevel, 35)
  assert.equal(old.endlessLevel, 121)
  assert.equal(old.version, 2)
  assert.equal(old.controlMode, 'gamepad')
  assert.equal(old.levelStars[32], 2)
  assert.deepEqual(normalizeData(old), old)
  assert.equal(normalizeData({ currentLevel: 1, unlockedLevel: 3, endlessLevel: 31 }).currentLevel, 3)
  assert.equal(normalizeData({ currentLevel: 7, unlockedLevel: 123 }).endlessLevel, 123)
  assert.equal(normalizeData(normalizeData()).unlockedLevel, 1)
})

test('fresh saves do not share a mutable stars object; malformed data is normalized', () => {
  global.wx = { getStorageSync: () => '' }
  loadGameData().levelStars[1] = 3
  assert.deepEqual(loadGameData().levelStars, {})
  wx.getStorageSync = () =>
    JSON.stringify({ blood: 99, boxProp: -1, levelStars: null, currentLevel: -3, unlockedLevel: 'bad' })
  const data = loadGameData()
  assert.equal(data.blood, 3)
  assert.equal(data.boxProp, 0)
  assert.equal(data.currentLevel, 1)
  assert.equal(data.unlockedLevel, 1)
  assert.deepEqual(data.levelStars, {})
})

test('pause and resume preserve the board, schedules and score', () => {
  global.wx = {
    getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 3 }),
    getStorageSync: () => '',
  }
  const audio = { playBGM() {}, stopBGM() {}, playSound() {} }
  const sm = new SceneManager({}, {}, { images: {} }, audio, { loadGameData, saveGameData() {} })
  sm.showScene('game', { level: 1 })
  const s = sm.currentScene
  s.score = 650
  s.scheduleOnce(() => {}, 1000)
  const grid = s.grid
  sm.showScene('setting', { fromGame: true, level: 1 })
  sm.currentScene.onTouchEnd(320, 240)
  assert.equal(sm.currentScene, s)
  assert.equal(s.grid, grid)
  assert.equal(s.score, 650)
  assert.equal(s._pendingSchedules.length, 1)
})

test('DPR backing store and safe-area transforms map input back to game coordinates', () => {
  global.wx = {
    getWindowInfo: () => ({
      windowWidth: 390,
      windowHeight: 844,
      pixelRatio: 3,
      safeArea: { top: 47, bottom: 810 },
    }),
    getMenuButtonBoundingClientRect: () => ({ bottom: 90 }),
    getSystemInfoSync: () => {
      throw Error('deprecated fallback should not run')
    },
  }
  const canvas = {}
  const sm = new SceneManager(canvas, {}, {}, {}, {})
  assert.equal(canvas.width, 1170)
  assert.equal(canvas.height, 2532)
  assert.ok(sm.offsetY >= 98)
  let touch
  sm.currentScene = {
    onTouchStart(x, y) {
      touch = [x, y]
    },
  }
  sm.handleTouch('start', sm.offsetX + 200 * sm.scale, sm.offsetY + 300 * sm.scale)
  assert.ok(Math.abs(touch[0] - 200) < 0.001)
  assert.ok(Math.abs(touch[1] - 300) < 0.001)
})

test('missing critical image rejects loading, so retry UI can appear', async () => {
  global.wx = {
    createImage: () => ({
      set src(value) {
        queueMicrotask(() => this.onerror(new Error(value)))
      },
    }),
  }
  await assert.rejects(new ResourceManager().loadAll(), /assets/)
})
