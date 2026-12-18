const { test } = require('node:test')
const assert = require('node:assert/strict')
const { normalizeData } = require('../js/storage')
const { SceneManager } = require('../js/scene-manager')
const { BARRIER } = require('../js/config')

function fixture() {
  global.wx = {
    getWindowInfo: () => ({
      windowWidth: 393,
      windowHeight: 852,
      pixelRatio: 3,
      safeArea: { top: 58, bottom: 818 },
    }),
  }
  const sm = new SceneManager(
    {},
    {},
    { images: {} },
    { stopBGM() {}, playSound() {} },
    { loadGameData: normalizeData, saveGameData() {} }
  )
  sm.showScene('game', { level: 2 })
  const g = sm.currentScene
  g.grid = Array.from({ length: 10 }, () => Array(8).fill(0))
  g.monsters = []
  g.monsterQueue = []
  g.barriers = []
  g.placeBox({ col: 2, row: 3 })
  const b = g.barriers[0]
  function point(c, r) {
    const p = g.gridToScreen(c, r)
    return [sm.offsetX + (p.x + 38) * sm.scale, sm.offsetY + (p.y + 35) * sm.scale]
  }
  function tap(c, r) {
    sm.handleTouch('start', ...point(c, r), 6)
    sm.handleTouch('end', ...point(c, r), 6)
  }
  function swipe(dx, dy, stop = 'end') {
    sm.handleTouch('start', ...point(b.col, b.row), 4)
    const to = point(b.col + dx, b.row + dy)
    sm.handleTouch('move', ...to, 4)
    assert.equal(g.aim.box, b)
    sm.handleTouch(stop, ...to, 4)
    assert.equal(g.aim, null)
  }
  return { sm, g, b, tap, swipe, point }
}

test('sliding on a distant crate moves to its opposite side and pushes in all four directions', () => {
  for (const [dx, dy, col, row] of [
    [0, -1, 2, 0],
    [0, 1, 2, 9],
    [-1, 0, 0, 3],
    [1, 0, 7, 3],
  ]) {
    const { sm, g, b, swipe } = fixture()
    swipe(dx, dy)
    assert.ok(g.autoPush)
    assert.equal(b.moving, undefined)
    sm.update(4000)
    assert.deepEqual([b.col, b.row], [col, row])
    assert.deepEqual([g.hero.col, g.hero.row], [2 - dx, 3 - dy])
    assert.equal(g.grid[row][col], BARRIER.BOX)
    assert.equal(g.autoPush, null)
  }
})

test('a distant tap only approaches the crate, a second tap makes the shot', () => {
  const { sm, g, b, tap } = fixture()
  tap(2, 3)
  sm.update(3000)
  assert.deepEqual([b.col, b.row], [2, 3])
  assert.equal(Math.abs(2 - g.hero.col) + Math.abs(3 - g.hero.row), 1)
  tap(2, 3)
  assert.equal(b.moving, true)
})

test('a new destination, a pad, a pause, a different box or a cancel supersedes the shot', () => {
  for (const action of ['tap', 'hold', 'pause', 'replace', 'cancel']) {
    const { sm, g, b, tap, swipe } = fixture()
    swipe(0, -1, action === 'cancel' ? 'cancel' : 'end')
    sm.update(65)
    if (action === 'tap') tap(7, 5)
    if (action === 'hold') {
      const j = sm.controlLayout.joystick
      sm.handleTouch('start', j.x + 30, j.y, 8)
      sm.handleTouch('end', j.x + 30, j.y, 8)
    }
    if (action === 'pause') {
      sm.suspend()
      sm.currentScene.onTouchEnd(320, 240)
    }
    if (action === 'replace') {
      g.destroyBox(b)
      g.placeBox({ col: 2, row: 3 })
    }
    sm.update(3000)
    assert.equal(g.autoPush, null)
    assert.equal(g.grid[3][2], BARRIER.BOX, action)
    assert.equal(g.lastStrike, -Infinity)
  }
})

test('swiping toward an occupied approach tile does not push from a different side', () => {
  const { sm, g, b, swipe } = fixture()
  g.placeBox({ col: 2, row: 4 })
  swipe(0, -1)
  sm.update(3000)
  assert.equal(g.heroMoving, false)
  assert.equal(g.effects.length, 0)
  assert.equal(b.moving, undefined)
  assert.equal(g.grid[3][2], BARRIER.BOX)
})

test('immediate adjacent swipe can shatter a blocked crate and never punches the monster', () => {
  const { g, b, swipe } = fixture()
  g.hero.col = 2
  g.hero.row = 4
  g.updateHeroAnim()
  g.placeBox({ col: 2, row: 2 })
  swipe(0, -1)
  assert.ok(!g.barriers.includes(b))
  assert.equal(g.barriers.length, 1)
  assert.equal(g.lastStrike, 0)
})

test('a teaching shot can be recovered by touch after walking away with the joystick', () => {
  for (const row of [7, 8]) {
    const { sm, g, tap } = fixture()
    sm.showScene('game', { level: 1 })
    tap(2, 8)
    sm.update(1800)
    assert.equal(g.tutorialState, 1)
    const j = sm.controlLayout.joystick
    sm.handleTouch('start', j.x + 31, j.y, 4)
    sm.update(220)
    sm.handleTouch('end', j.x + 31, j.y, 4)
    sm.update(500)
    assert.equal(g.hero.col, 3)
    tap(2, row)
    sm.update(600)
    assert.deepEqual([g.hero.col, g.hero.row], [2, 8])
    assert.equal(g.tutorialState, 1)
    tap(2, 7)
    sm.update(1100)
    assert.equal(g.tutorialState, 2)
  }
})
