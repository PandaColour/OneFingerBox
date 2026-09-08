const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadGameData } = require('../js/storage')
const { SceneManager } = require('../js/scene-manager')
const { ResourceManager } = require('../js/resource-manager')
const { normalizeData } = require('../js/storage')
const { LevelScene } = require('../js/level-scene')

test('level menu retains original five columns, two pages and centered endless entry', () => {
  const nav = []
  const s = new LevelScene({}, { playBGM() {}, playSound() {} }, { loadGameData: () => normalizeData({ unlockedLevel: 38, currentLevel: 1, endlessLevel: 38 }) }, (...args) => nav.push(args))
  s.show()
  s.onTouchStart(530, 280); s.onTouchEnd(530, 280)
  assert.deepEqual(nav.pop(), ['game', { level: 5 }])
  s.onTouchStart(530, 640); s.onTouchEnd(530, 640)
  assert.deepEqual(nav.pop(), ['game', { level: 20 }])
  s.page = 2
  s.onTouchStart(310, 520); s.onTouchEnd(310, 520)
  assert.deepEqual(nav.pop(), ['game', { level: 38 }])
})

test('nine-slice panel keeps original 25px corners without stretching borders', () => {
  const rm = new ResourceManager(), calls = []
  rm.images.sheet0 = {}
  rm.drawPanel({ drawImage: (...args) => calls.push(args) }, 10, 130, 620, 600)
  assert.equal(calls.length, 9)
  assert.deepEqual(calls[0].slice(3), [25, 25, 10, 130, 25, 25])
  assert.deepEqual(calls[4].slice(3), [150, 150, 35, 155, 570, 550])
})

test('endless checkpoint survives replaying authored levels and migrates older saves', () => {
  const migrated = normalizeData({ currentLevel: 35, unlockedLevel: 35 })
  assert.equal(migrated.endlessLevel, 35)
  assert.equal(normalizeData({ ...migrated, currentLevel: 2 }).endlessLevel, 35)
})

test('fresh saves do not share a mutable stars object; malformed data is normalized', () => {
  global.wx = { getStorageSync: () => '' }
  loadGameData().levelStars[1] = 3
  assert.deepEqual(loadGameData().levelStars, {})
  wx.getStorageSync = () => JSON.stringify({ blood: 99, boxProp: -1, levelStars: null, currentLevel: -3, unlockedLevel: 'bad' })
  const data = loadGameData()
  assert.equal(data.blood, 3); assert.equal(data.boxProp, 0)
  assert.equal(data.currentLevel, 1); assert.equal(data.unlockedLevel, 1)
  assert.deepEqual(data.levelStars, {})
})

test('pause and resume preserve the board, schedules and score', () => {
  global.wx = { getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 3 }), getStorageSync: () => '' }
  const audio = { playBGM() {}, stopBGM() {}, playSound() {} }
  const sm = new SceneManager({}, {}, { images: {} }, audio, { loadGameData, saveGameData() {} })
  sm.showScene('game', { level: 1 })
  const s = sm.currentScene; s.score = 650; s.scheduleOnce(() => {}, 1000)
  const grid = s.grid
  sm.showScene('setting', { fromGame: true, level: 1 })
  sm.currentScene.onTouchEnd(320, 240)
  assert.equal(sm.currentScene, s); assert.equal(s.grid, grid)
  assert.equal(s.score, 650); assert.equal(s._pendingSchedules.length, 1)
})

test('DPR backing store and safe-area transforms map input back to game coordinates', () => {
  global.wx = {
    getWindowInfo: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 3, safeArea: { top: 47, bottom: 810 } }),
    getMenuButtonBoundingClientRect: () => ({ bottom: 90 }),
    getSystemInfoSync: () => { throw Error('deprecated fallback should not run') }
  }
  const canvas = {}
  const sm = new SceneManager(canvas, {}, {}, {}, {})
  assert.equal(canvas.width, 1170); assert.equal(canvas.height, 2532)
  assert.ok(sm.offsetY >= 98)
  let touch
  sm.currentScene = { onTouchStart(x, y) { touch = [x, y] } }
  sm.handleTouch('start', sm.offsetX + 200 * sm.scale, sm.offsetY + 300 * sm.scale)
  assert.ok(Math.abs(touch[0] - 200) < 0.001); assert.ok(Math.abs(touch[1] - 300) < 0.001)
})

test('missing critical image rejects loading, so retry UI can appear', async () => {
  global.wx = { createImage: () => ({ set src(value) { queueMicrotask(() => this.onerror(new Error(value))) } }) }
  await assert.rejects(new ResourceManager().loadAll(), /assets/)
})
