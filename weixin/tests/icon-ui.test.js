const { test } = require('node:test')
const assert = require('node:assert/strict')
const { SceneManager } = require('../js/scene-manager')
const { normalizeData } = require('../js/storage')
const { dayNumber, dailyRoute, recordDaily } = require('../js/daily')
const { themeForLevel } = require('../js/themes')
const { campaignFloor } = require('../js/campaign')

function fixture(raw) {
  global.wx = {
    getWindowInfo: () => ({
      windowWidth: 390,
      windowHeight: 844,
      pixelRatio: 3,
      safeArea: { top: 47, bottom: 810 },
    }),
  }
  let data = normalizeData(raw)
  const audio = { playSound() {}, playBGM() {}, stopBGM() {}, toggleMusic() {}, toggleSound() {} }
  const storage = {
    loadGameData: () => structuredClone(data),
    saveGameData: (d) => {
      data = normalizeData(d)
    },
  }
  const labels = []
  const ctx = new Proxy({ fillText: (t) => labels.push(t) }, { get: (o, k) => (k in o ? o[k] : () => {}) })
  const sm = new SceneManager({}, ctx, { images: {} }, audio, storage)
  sm.showScene('main')
  function tap(x, y) {
    for (const kind of ['start', 'end'])
      sm.handleTouch(kind, sm.offsetX + x * sm.scale, sm.offsetY + y * sm.scale, 1)
  }
  return { sm, tap, labels, game: sm.scenes.game, read: storage.loadGameData }
}

test('one tap starts the tutorial or continues at the latest campaign or endless stage', () => {
  for (const level of [1, 2, 31, 100, 120, 121, 165]) {
    const { sm, tap, labels, game } = fixture({ unlockedLevel: level })
    sm.render()
    assert.ok(labels.includes(level === 1 ? '开始冒险' : '继续冒险'))
    tap(320, 730)
    assert.equal(sm.currentSceneName, 'game')
    assert.equal(game.levelNum, level)
    sm.render()
    assert.ok(labels.includes(level > 120 ? '无尽 ' + (level - 120) : '第 ' + level + ' 关'))
    assert.equal(sm.scenes.level, undefined)
  }
})

test('home, guide, pause, replay and result controls point at the visible targets', () => {
  const { sm, game, labels, tap, read } = fixture({ unlockedLevel: 120 })
  tap(111, 881)
  sm.render()
  assert.ok(labels.includes('怪物图鉴'))
  tap(540, 109)
  tap(320, 731)
  game.score = 7654
  tap(585, 52)
  assert.equal(sm.currentSceneName, 'setting')
  tap(320, 276)
  assert.equal(game.score, 7654)
  tap(585, 52)
  tap(194, 566)
  assert.equal(game.score, 0)
  game.finishLevel(false)
  tap(410, 706)
  assert.equal(game.levelNum, 120)
  assert.equal(game.blood, 3)
  game.finishLevel(true)
  sm.render()
  assert.ok(labels.includes('主线通关！'))
  assert.equal(read().unlockedLevel, 121)
  tap(201, 711)
  assert.equal(game.levelNum, 120)
  game.finishLevel(true)
  tap(450, 705)
  assert.equal(game.levelNum, 121)
  game.finishLevel(false)
  tap(103, 704)
  assert.equal(sm.currentSceneName, 'main')
  assert.equal(sm.currentScene.level, 121)
})

test('daily expedition runs three different worlds and preserves campaign records', () => {
  const { sm, game, tap, read } = fixture({ unlockedLevel: 6, boxProp: 2, levelStars: { 1: 3 } })
  const before = read()
  tap(313, 874)
  assert.equal(game.daily, dayNumber())
  const route = dailyRoute(game.daily)
  assert.equal(game.floorCount, 3)
  assert.equal(new Set(route.map((n) => themeForLevel(n).id)).size, 3)
  const first = game.grid,
    sequence = game.propIndexes
  tap(585, 52)
  tap(194, 566)
  assert.deepEqual(game.grid, first)
  assert.deepEqual(game.propIndexes, sequence)
  game.finishLevel(false)
  tap(455, 706)
  assert.deepEqual(read(), before)
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(game.grid, campaignFloor(route[i]).map)
    assert.equal(game.theme, themeForLevel(route[i]))
    game.score += 1200
    game.monsters = []
    game.monsterSpawnIndex = game.monsterQueue.length
    game.checkWinCondition()
    sm.render()
    if (i < 2) {
      sm.update(500)
      sm.render()
      sm.update(600)
    }
  }
  assert.equal(game.state, 'win')
  const after = read()
  assert.deepEqual(after.daily, { day: dayNumber(), best: 3600, streak: 1 })
  assert.deepEqual({ ...after, daily: before.daily }, before)
  tap(410, 710)
  assert.equal(game.daily, dayNumber())
})

test('daily best, streak and refresh are tied to local calendar dates', () => {
  const day = dayNumber(new Date(2026, 11, 17, 23, 59))
  assert.equal(dayNumber(new Date(2026, 11, 18, 0, 1)), day + 1)
  const prev = { day, best: 1300, streak: 3 }
  assert.deepEqual(recordDaily(prev, day, 700), prev)
  assert.equal(recordDaily(prev, day, 2700).best, 2700)
  assert.equal(recordDaily(prev, day + 1, 700).streak, 4)
  assert.equal(recordDaily(prev, day + 2, 700).streak, 1)
  for (let i = 0; i < 365; i++) {
    const route = dailyRoute(day + i)
    assert.equal(new Set(route.map((n) => themeForLevel(n).id)).size, 3)
    assert.ok(route.every((n) => campaignFloor(n)))
  }
})

test('opening the device guide from pause freezes a live delayed plate until the player resumes', () => {
  const { sm, game, labels, tap } = fixture({ unlockedLevel: 10, blood: 5 })
  sm.render()
  assert.ok(labels.includes('×5'))
  tap(320, 730)
  const plate = game.devices[0]
  const p = game.gridToScreen(plate.col, plate.row)
  tap(p.x + 38, p.y + 35)
  for (let i = 0; i < 200 && !plate.firesAt; i++) sm.update(20)
  const remaining = plate.firesAt - game.elapsed
  assert.equal(remaining, 15000)
  tap(585, 52)
  tap(308, 701)
  sm.render()
  assert.ok(labels.includes('机关图鉴'))
  assert.ok(labels.includes('地洞'))
  tap(300, 858)
  sm.render()
  assert.ok(labels.includes('怪物图鉴'))
  sm.update(20000)
  tap(540, 109)
  assert.equal(sm.currentSceneName, 'setting')
  tap(320, 276)
  assert.equal(sm.currentSceneName, 'game')
  assert.equal(plate.firesAt - game.elapsed, remaining)
  sm.update(20)
  assert.equal(plate.firesAt - game.elapsed, remaining - 20)
})

test('a stun drops old touches and new gameplay input but still permits pause and resume', () => {
  const { sm, game, tap } = fixture({ unlockedLevel: 3 })
  tap(320, 730)
  const finger = game.gridToScreen(3, 5)
  sm.handleTouch('start', sm.offsetX + (finger.x + 38) * sm.scale, sm.offsetY + (finger.y + 35) * sm.scale, 2)
  for (let n = 0; n < 330 && !game.stunTime; n++) sm.update(20)
  assert.ok(game.stunTime > 0)
  assert.equal(sm.held('board'), false)
  const { joystick } = sm.controlLayout
  sm.handleTouch('start', joystick.x + 40, joystick.y, 3)
  assert.equal(sm.held('joystick'), false)
  const before = game.stunTime
  tap(585, 52)
  sm.update(5000)
  assert.equal(sm.currentSceneName, 'setting')
  tap(320, 276)
  assert.equal(game.stunTime, before)
  sm.update(before)
  sm.handleTouch('end', sm.offsetX + (finger.x + 38) * sm.scale, sm.offsetY + (finger.y + 35) * sm.scale, 2)
  assert.equal(game.heroMoving, false)
})
