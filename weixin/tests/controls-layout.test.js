const { test } = require('node:test')
const assert = require('node:assert/strict')
const { SceneManager } = require('../js/scene-manager')
const { normalizeData } = require('../js/storage')
const { TILE_W, TILE_H } = require('../js/config')
const { PAUSE } = require('../js/ui-controls')
const { JOYSTICK_DEAD_ZONE_RATIO, joystickDirection, drawVirtualControls } = require('../js/virtual-controls')

function fixture(w = 390, h = 844, top = 47, bottom = h - 34) {
  global.wx = {
    getWindowInfo: () => ({ windowWidth: w, windowHeight: h, pixelRatio: 3, safeArea: { top, bottom } }),
    getMenuButtonBoundingClientRect: () => ({ bottom: top + 36 }),
  }
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => {} })
  let data = normalizeData()
  const sm = new SceneManager({}, ctx, { images: {} }, { stopBGM() {}, playSound() {} }, {
    loadGameData: () => structuredClone(data),
    saveGameData: d => { data = structuredClone(d) },
  })
  sm.showScene('game', { level: 2 })
  const s = sm.currentScene
  s.grid = Array.from({ length: 10 }, () => Array(8).fill(0))
  s.barriers = []
  s.monsters = []
  s.monsterQueue = []
  s.hero.col = 2
  s.hero.row = 5
  s.updateHeroAnim()
  return { sm, s }
}

function point(sm, x, y) { return [sm.offsetX + x * sm.scale, sm.offsetY + y * sm.scale] }
function cell(sm, col, row) {
  const { x, y } = sm.scenes.game.gridToScreen(col, row)
  return point(sm, x + TILE_W / 2, y + TILE_H / 2)
}
function click(sm, x, y, id = 1) { sm.handleTouch('start', x, y, id); sm.handleTouch('end', x, y, id) }
function tick(s, ms) { for (let t = 0; t < ms; t += 10) s.update(10) }
function pause(sm) { return point(sm, PAUSE.x + PAUSE.w / 2, PAUSE.y + PAUSE.h / 2) }

test('the board, status strip and both thumb targets fit between capsule and safe bottom', () => {
  for (const [w,h,top] of [[390,844,47],[375,667,20],[320,568,20],[430,932,59],[768,1024,24]]) {
    const { sm } = fixture(w,h,top)
    const { joystick: j, strike: a } = sm.controlLayout
    assert.equal(sm.top, top + 44)
    assert.ok(sm.offsetY >= sm.top - 1e-8)
    assert.ok(sm.offsetX >= 0)
    assert.ok(Math.abs(2 * sm.offsetX + 640 * sm.scale - w) < 1e-8)
    assert.ok(j.r >= 44 && a.r >= 36)
    assert.ok(j.x + j.r < w / 2 && a.x - a.r > w / 2)
    for (const pad of [j, a]) {
      // Include the seven-pixel touch allowance around each visible pad.
      const radius = pad.r + 7
      assert.ok(pad.x - radius >= 0 && pad.x + radius <= w)
      assert.ok(pad.y - radius >= sm.offsetY + 928 * sm.scale - 1e-8)
      assert.ok(pad.y + radius <= h - 34 + 1e-8)
    }
    assert.deepEqual([sm.canvas.width, sm.canvas.height], [3 * w, 3 * h])
    assert.ok(pause(sm)[1] > sm.top)
  }
})

test('tall phones use full width and short screens preserve the full board above the pads', () => {
  for (const [w,h,top] of [[390,844,47],[375,812,47],[430,932,59],[390,1000,47]]) {
    const { sm } = fixture(w,h,top)
    assert.equal(sm.offsetX, 0)
    assert.ok(Math.abs(sm.scale * 640 - w) < 1e-8)
  }
  const { sm } = fixture(320,568,20)
  assert.equal(sm.controlLayout.joystick.r, 44)
  assert.ok(sm.scale * 640 < 320)
  assert.equal(sm.scale * 928, 534 - 64 - 102)
})

test('capsule failures and a capsule higher than the safe edge fall back to the safe area', () => {
  const { sm } = fixture()
  for (const getCapsule of [undefined, () => ({ bottom: 10 }), () => { throw Error('unavailable') }]) {
    wx.getMenuButtonBoundingClientRect = getCapsule
    sm.resize()
    assert.equal(sm.top, 47)
    assert.ok(sm.offsetY >= 47)
  }
  wx.getWindowInfo = () => ({ windowWidth: 375, windowHeight: 812, pixelRatio: 4 })
  sm.resize()
  assert.deepEqual([sm.top, sm.bottom, sm.dpr], [0, 812, 3])
  assert.ok(sm.controlLayout.joystick.y + sm.controlLayout.joystick.r <= 812)
})

test('a joystick drag interrupts a tap route in place and a new board tap takes over on release', () => {
  const { sm, s } = fixture()
  const j = sm.controlLayout.joystick
  const before = [sm.offsetX, sm.offsetY, sm.scale]
  click(sm, ...cell(sm, 6, 5))
  tick(s, 80)
  assert.ok(s.heroAnim)
  const { animX, animY } = s.hero
  sm.handleTouch('start', j.x, j.y - 30, 2)
  assert.equal(s.controlMode, 'gamepad')
  assert.equal(s.heroAnim, null)
  assert.deepEqual([s.hero.animX, s.hero.animY], [animX, animY])
  assert.equal(s.storage.loadGameData().controlMode, 'finger', 'implicit input changes do not write storage')
  tick(s, 60)
  assert.ok(s.hero.animY < animY)
  sm.handleTouch('end', j.x, j.y, 2)
  click(sm, ...cell(sm, 6, 5))
  assert.equal(s.controlMode, 'finger')
  assert.equal(s.manualSettling, false)
  tick(s, 1500)
  assert.deepEqual([s.hero.col, s.hero.row], [6, 5])
  assert.deepEqual([sm.offsetX, sm.offsetY, sm.scale], before)
})

test('strike works from tap mode and board input waits for both thumbs to lift', () => {
  const { sm, s } = fixture()
  const { joystick: j, strike: a } = sm.controlLayout
  s.placeBox({ col: 2, row: 6 })
  sm.handleTouch('start', a.x, a.y, 1)
  assert.equal(s.controlMode, 'gamepad')
  assert.ok(s.barriers[0].moving)
  sm.handleTouch('start', j.x, j.y, 2)
  sm.handleTouch('cancel', j.x, j.y, 2)
  assert.ok(sm.held('strike'))
  click(sm, ...cell(sm, 6, 5), 3)
  assert.equal(s.heroMoving, false)
  sm.handleTouch('end', a.x, a.y, 1)
  click(sm, ...cell(sm, 6, 5), 4)
  assert.equal(s.controlMode, 'finger')
  tick(s, 1200)
  assert.equal(s.hero.col, 6)
})

test('joystick supports drag, dead zone and release outside from first contact', () => {
  const { sm, s } = fixture(), j = sm.controlLayout?.joystick
  assert.ok(j)
  sm.handleTouch('start', j.x, j.y, 1); tick(s, 100); assert.equal(s.heroMoving, false)
  sm.handleTouch('move', j.x + 30, j.y, 1); tick(s, 50)
  const x = s.hero.animX
  sm.handleTouch('move', j.x, j.y, 1); tick(s, 600)
  assert.equal(s.hero.animX, x); assert.equal(s.heroMoving, false)
  sm.handleTouch('move', j.x, j.y - 30, 1); tick(s, 20)
  sm.handleTouch('end', -10, -10, 1); tick(s, 500)
  const center = s.gridToScreen(2, 5)
  assert.equal(s.hero.animX, center.x); assert.equal(s.hero.animY, center.y); assert.equal(s.heroMoving, false)
})

test('the hidden 22 percent dead zone includes its boundary and immediately stops movement', () => {
  const { sm, s } = fixture()
  assert.equal(JOYSTICK_DEAD_ZONE_RATIO, 0.22)
  const j = sm.controlLayout.joystick, radius = j.r * JOYSTICK_DEAD_ZONE_RATIO
  for (const [dx, dy] of [[0,0],[j.r*0.2,0],[radius,0],[-radius,0],[0,radius],[0,-radius],[radius*0.7,radius*0.7]]) {
    assert.equal(joystickDirection(j, j.x + dx, j.y + dy), null)
    sm.handleTouch('start', j.x + dx, j.y + dy, 1); tick(s, 500)
    assert.equal(s.heroMoving, false); assert.deepEqual([s.hero.col, s.hero.row], [2,5])
    sm.handleTouch('end', j.x + dx, j.y + dy, 1)
  }
  for (const [dx, dy, direction] of [[radius+1,0,'right'],[-radius-1,0,'left'],[0,radius+1,'down'],[0,-radius-1,'up']]) {
    assert.equal(joystickDirection(j, j.x + dx, j.y + dy), direction)
  }
  sm.handleTouch('start', j.x + radius * 0.8, j.y, 2)
  sm.handleTouch('move', j.x + radius + 1, j.y, 2)
  assert.equal(s.manualDirection, 'right'); tick(s, 50)
  const x = s.hero.animX
  sm.handleTouch('move', j.x + radius * 0.8, j.y, 2); tick(s, 500)
  assert.equal(s.hero.animX, x); assert.equal(s.heroMoving, false)
  sm.handleTouch('move', j.x + j.r * 3, j.y, 2)
  assert.equal(s.manualDirection, 'right')
})

test('diagonal jitter keeps the current axis until a decisive turn, reversal or return to center', () => {
  const { sm, s } = fixture()
  const j = sm.controlLayout.joystick
  sm.handleTouch('start', j.x + 30, j.y, 1)
  for (const [dx,dy,expected] of [
    [30,32,'right'], [30,38,'down'], [33,30,'down'], [-40,30,'left'],
    [-31,-33,'left'], [-31,-40,'up'], [0,0,null], [32,-30,'right'], [-32,0,'left'],
  ]) {
    sm.handleTouch('move', j.x + dx, j.y + dy, 1)
    assert.equal(s.manualDirection, expected, [dx,dy].join(','))
  }
})

test('the thumb follows each direction without drawing a dead-zone marker or text', () => {
  const { sm } = fixture(), j = sm.controlLayout.joystick, arcs = []
  sm.ctx.arc = (...args) => arcs.push(args)
  sm.ctx.fillText = () => assert.fail('controls are icon-only')
  for (const [direction,dx,dy] of [[null,0,0],['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]]) {
    arcs.length = 0
    drawVirtualControls(sm.ctx, sm.controlLayout, direction, false)
    assert.ok(!arcs.some(([x,y,r]) => x === j.x && y === j.y && r === j.r * JOYSTICK_DEAD_ZONE_RATIO))
    const thumb = arcs.find(([, , r]) => r === j.r * 0.49)
    assert.ok(thumb)
    assert.equal(Math.sign(thumb[0] - j.x), dx)
    assert.equal(Math.sign(thumb[1] + 1 - j.y), dy)
  }
})

test('two fingers move and strike independently; cancel one does not drop the other', () => {
  const { sm, s } = fixture()
  const { joystick: j, strike: a } = sm.controlLayout
  s.placeBox({ col: 4, row: 5 })
  const b = s.barriers[0]
  sm.handleTouch('start', j.x + 30, j.y, 1); tick(s, 60)
  sm.handleTouch('start', a.x, a.y, 2)
  sm.handleTouch('cancel', a.x, a.y, 2)
  assert.equal(s.manualDirection, 'right')
  assert.equal(s.pendingStrike, false, 'out-of-range strike must not queue')
  tick(s, 150); assert.equal(b.moving, undefined)
  sm.handleTouch('start', a.x, a.y, 3); sm.handleTouch('end', a.x, a.y, 3)
  assert.equal(b.moving, true); assert.equal(s.manualDirection, 'right')
  sm.handleTouch('cancel'); tick(s, 600); assert.equal(s.heroMoving, false)
  assert.equal(sm.touches.size, 0)
})

test('captured joystick continues outside its circle and can turn far away until released', () => {
  const { sm, s } = fixture()
  const j = sm.controlLayout.joystick
  sm.handleTouch('start', j.x + 30, j.y, 1); tick(s, 50)
  sm.handleTouch('move', j.x + j.r + 1, j.y, 1)
  assert.equal(s.manualDirection, 'right')
  tick(s, 390); assert.equal(s.hero.col, 4)
  sm.handleTouch('move', j.x, j.y - j.r * 6, 1)
  assert.equal(s.manualDirection, 'up')
  tick(s, 600); assert.ok(s.hero.row < 5)
  sm.handleTouch('end', j.x, j.y - j.r * 6, 1); tick(s, 400)
  assert.equal(s.heroMoving, false); assert.equal(s.manualDirection, null)
  const stopped = [s.hero.col, s.hero.row]
  sm.handleTouch('move', j.x + 30, j.y, 1); tick(s, 600)
  assert.deepEqual([s.hero.col, s.hero.row], stopped)
})

test('outside joystick capture returns to dead zone and retains ownership against other fingers', () => {
  const { sm, s } = fixture()
  const j = sm.controlLayout.joystick
  sm.handleTouch('start', j.x, j.y, 1)
  sm.handleTouch('move', j.x + j.r * 3, j.y, 1)
  assert.equal(s.manualDirection, 'right')
  sm.handleTouch('start', j.x - 30, j.y, 2)
  assert.equal(s.manualDirection, 'right')
  sm.handleTouch('move', j.x, j.y, 1); tick(s, 500)
  assert.equal(s.manualDirection, null)
  assert.equal(s.hero.col, 2); assert.equal(s.heroMoving, false)
  sm.handleTouch('move', j.x, j.y + j.r * 4, 1)
  assert.equal(s.manualDirection, 'down')
  sm.handleTouch('cancel', j.x, j.y + j.r * 4, 1); tick(s, 500)
  assert.equal(s.heroMoving, false); assert.equal(s.manualDirection, null)
})

test('joystick drag across strike button stays movement and fresh touches must begin inside joystick', () => {
  const { sm, s } = fixture()
  const { joystick: j, strike: a } = sm.controlLayout
  s.placeBox({ col: 3, row: 5 })
  sm.handleTouch('start', j.x - j.r - 8, j.y, 1)
  sm.handleTouch('move', j.x + 30, j.y, 1)
  assert.equal(s.heroMoving, false)
  sm.handleTouch('end', j.x + 30, j.y, 1)
  sm.handleTouch('start', j.x, j.y, 2)
  sm.handleTouch('move', a.x, a.y, 2)
  assert.equal(s.manualDirection, 'right'); assert.equal(s.pendingStrike, false)
  sm.handleTouch('end', a.x, a.y, 2); tick(s, 400)
  assert.equal(s.hero.col, 2); assert.equal(s.heroMoving, false); assert.equal(s.pendingStrike, false)
  assert.equal(s.grid[5][3], 1)
})

test('a pad cancels pending board input and prevents queued taps while held', () => {
  for (const kind of ['joystick', 'strike']) {
    const { sm, s } = fixture()
    const pad = sm.controlLayout[kind]
    const destination = cell(sm, 6, 5)
    sm.handleTouch('start', ...destination, 1)
    sm.handleTouch('start', pad.x, pad.y, 2)
    sm.handleTouch('start', ...destination, 3)
    sm.handleTouch('end', pad.x, pad.y, 2)
    sm.handleTouch('end', ...destination, 1)
    sm.handleTouch('end', ...destination, 3)
    tick(s, 1000)
    assert.equal(s.controlMode, 'gamepad')
    assert.equal(s.hero.col, 2)
    assert.equal(sm.touches.size, 0)
  }
})

test('touches cannot cross between the board and pause or activate on a cancelled release', () => {
  const { sm, s } = fixture()
  const tile = cell(sm, 6, 5)
  for (const [start, end] of [[tile, pause(sm)], [pause(sm), tile]]) {
    sm.handleTouch('start', ...start, 1)
    sm.handleTouch('end', ...end, 1)
    sm.handleTouch('start', ...end, 2)
    sm.handleTouch('cancel', ...end, 2)
    sm.handleTouch('end', ...end, 2)
    assert.equal(sm.currentScene, s)
    assert.equal(s.heroMoving, false)
  }
  click(sm, ...point(sm, 320, 50))
  click(sm, ...point(sm, 438, 50))
  assert.equal(sm.currentScene, s)
  assert.equal(s.controlMode, 'finger')
})

test('the right-side pause button cancels both holds, resume preserves the session', () => {
  const { sm, s } = fixture()
  const { joystick: j, strike: a } = sm.controlLayout
  const grid = s.grid
  s.score = 777
  sm.handleTouch('start', j.x + 30, j.y, 1)
  sm.handleTouch('start', a.x, a.y, 2)
  tick(s, 50)
  const { animX, animY } = s.hero
  assert.ok(pause(sm)[0] > sm.screenW * 0.8)
  click(sm, ...pause(sm), 3)
  assert.equal(sm.currentSceneName, 'setting')
  assert.equal(s.manualDirection, null)
  assert.equal(sm.touches.size, 0)
  click(sm, ...point(sm, 320, 270), 4)
  assert.equal(sm.currentScene, s)
  assert.equal(s.grid, grid)
  assert.equal(s.score, 777)
  assert.equal(s.controlMode, 'gamepad')
  sm.handleTouch('move', j.x + 30, j.y, 1)
  sm.handleTouch('end', ...cell(sm, 6, 5), 2)
  tick(s, 500)
  assert.equal(s.heroMoving, false)
  assert.deepEqual([s.hero.animX, s.hero.animY], [animX, animY])
})

test('resize cancels a partial drag and old screen coordinates cannot revive it', () => {
  const { sm, s } = fixture()
  const j = sm.controlLayout.joystick
  sm.handleTouch('start', j.x + 30, j.y, 1)
  tick(s, 50)
  const x = s.hero.animX
  wx.getWindowInfo = () => ({ windowWidth: 320, windowHeight: 568, pixelRatio: 2 })
  sm.resize()
  assert.notEqual(sm.controlLayout.joystick.y, j.y)
  sm.handleTouch('move', j.x + 30, j.y, 1)
  sm.handleTouch('end', ...pause(sm), 1)
  tick(s, 600)
  assert.equal(sm.currentScene, s)
  assert.equal(s.hero.animX, x)
  assert.equal(s.heroMoving, false)
  click(sm, ...cell(sm, 6, 5), 2)
  tick(s, 1200)
  assert.equal(s.hero.col, 6)
})

test('stale releases cannot act on the result overlay', () => {
  const { sm, s } = fixture()
  const target = point(sm, 400, 700)
  sm.handleTouch('start', ...target, 1)
  s.finishLevel(true)
  sm.handleTouch('end', ...target, 1)
  assert.equal(s.state, 'win')
  assert.equal(s.levelNum, 2)
  click(sm, ...target, 2)
  assert.equal(s.levelNum, 3)
})

test('a previous floor cannot retain control or cancel a fresh drag on the next floor', () => {
  const { sm, s } = fixture()
  sm.showScene('game', { level: 4 })
  const { joystick: j, strike: a } = sm.controlLayout
  sm.handleTouch('start', j.x + 30, j.y, 1)
  sm.handleTouch('start', a.x, a.y, 2)
  s.monsters = []
  s.monsterSpawnIndex = s.monsterQueue.length
  sm.update(10)
  assert.equal(s.state, 'climbing')
  sm.update(1200)
  assert.equal(s.floorIndex, 1)
  assert.equal(s.manualDirection, null)
  sm.handleTouch('start', j.x, j.y - 30, 3)
  assert.equal(s.manualDirection, 'up')
  assert.equal(sm.held('strike'), false)
  sm.handleTouch('end', j.x, j.y, 1)
  sm.handleTouch('move', a.x, a.y, 2)
  assert.equal(s.manualDirection, 'up')
})

test('each theme shows both pads during play and hides them while paused', () => {
  const { sm } = fixture()
  const arcs = []
  sm.ctx.arc = (...args) => arcs.push(args)
  function hasPad(pad) { return arcs.some(([x,y,r]) => x === pad.x && y === pad.y && r >= pad.r) }
  for (const level of [2, 3, 5, 7]) {
    sm.showScene('game', { level })
    const { joystick: j, strike: a } = sm.controlLayout
    for (const mode of ['finger', 'gamepad']) {
      sm.scenes.game.setControlMode(mode)
      arcs.length = 0
      sm.render()
      assert.ok(hasPad(j) && hasPad(a))
    }
    click(sm, ...pause(sm))
    arcs.length = 0
    sm.render()
    assert.ok(!hasPad(j) && !hasPad(a))
  }
})
