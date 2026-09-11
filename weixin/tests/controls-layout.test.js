const { test } = require('node:test')
const assert = require('node:assert/strict')
const { SceneManager } = require('../js/scene-manager')
const { normalizeData } = require('../js/storage')
const { joystickDirection, drawVirtualControls } = require('../js/virtual-controls')

function fixture(w = 390, h = 844, top = 47, bottom = h - 34) {
  global.wx = {
    getWindowInfo: () => ({ windowWidth: w, windowHeight: h, pixelRatio: 3, safeArea: { top, bottom } }),
    getMenuButtonBoundingClientRect: () => ({ bottom: top + 36 }),
  }
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => {} })
  let data = normalizeData()
  const sm = new SceneManager({}, ctx, { images: {}, drawFrame0() {}, drawFrame1() {} },
    { stopBGM() {}, playSound() {} }, { loadGameData: () => structuredClone(data), saveGameData: d => { data = structuredClone(d) } })
  sm.showScene('game', { level: 2 })
  const s = sm.currentScene
  s.grid = Array.from({ length: 10 }, () => Array(8).fill(0)); s.barriers = []; s.monsters = []; s.monsterQueue = []
  s.hero.col = 2; s.hero.row = 5; s.updateHeroAnim()
  return { sm, s }
}
function point(sm, x, y) { return [sm.offsetX + x * sm.scale, sm.offsetY + y * sm.scale] }
function click(sm, x, y, id = 1) { sm.handleTouch('start', x, y, id); sm.handleTouch('end', x, y, id) }
function toggle(sm) { click(sm, ...point(sm, 438, 50), 90) }
function tick(s, ms) { for (let t = 0; t < ms; t += 10) s.update(10) }

test('game is top aligned with comfortable controls and bounded ad reserve on long and short screens', () => {
  for (const [w, h, top] of [[390,844,47],[375,667,20],[320,568,20],[430,932,59],[768,1024,24]]) {
    const { sm } = fixture(w, h, top), layout = sm.controlLayout
    assert.ok(layout, 'screen-space control layout exists')
    assert.equal(sm.offsetY, top + 44)
    assert.ok(sm.offsetX >= 0); assert.ok(sm.offsetX + 640 * sm.scale <= w + 0.01)
    assert.ok(layout.joystick.y - layout.joystick.r > sm.offsetY + 960 * sm.scale)
    assert.ok(layout.joystick.r >= 44)
    assert.ok(layout.strike.y + layout.strike.r <= layout.ad.top)
    assert.ok(layout.ad.top + layout.ad.height <= h - 34 + 0.01)
    assert.ok(layout.ad.height >= 0 && layout.ad.height <= 50)
    assert.ok(layout.joystick.x - layout.joystick.r >= 0)
    assert.ok(layout.strike.x + layout.strike.r <= w)
  }
})

test('portrait game fills screen width before reserving optional advertisement space', () => {
  for (const [w,h,top] of [[390,844,47],[375,812,47],[430,932,59],[390,1000,47]]) {
    const { sm } = fixture(w,h,top)
    assert.equal(sm.offsetX, 0)
    assert.ok(Math.abs(sm.scale * 640 - w) < 1e-8)
    const j = sm.controlLayout.joystick
    assert.ok(j.r >= 44)
    assert.ok(j.y - j.r > sm.offsetY + sm.scale * 960)
  }
  const { sm } = fixture(390,844,47)
  assert.equal(sm.controlLayout.ad.height, 0, 'an unused ad reserve must not shrink the board')
})

test('short screens drop ad reserve and maximize board while keeping the minimum control area', () => {
  const { sm } = fixture(320,568,20)
  assert.equal(sm.controlLayout.ad.height, 0)
  // 470px safe height minus 104px controls and 8px gap; no crop or distortion.
  assert.equal(sm.scale * 960, 358)
  assert.ok(sm.scale * 640 < 320)
  assert.equal(sm.controlLayout.joystick.r, 44)
})

test('HUD switch toggles persistent mode without changing viewport', () => {
  const { sm, s } = fixture(), before = [sm.offsetX, sm.offsetY, sm.scale]
  toggle(sm); assert.equal(s.controlMode, 'gamepad')
  assert.deepEqual([sm.offsetX, sm.offsetY, sm.scale], before)
  toggle(sm); assert.equal(s.controlMode, 'finger')
})

test('grey controls cannot move hero; active joystick supports drag, dead zone and release outside', () => {
  const { sm, s } = fixture(), j = sm.controlLayout?.joystick
  assert.ok(j)
  click(sm, j.x + 30, j.y); tick(s, 400); assert.equal(s.hero.col, 2)
  toggle(sm)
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

test('hidden dead zone radius is halved to 27.5 percent and includes its boundary', () => {
  const { sm, s } = fixture(); toggle(sm)
  const j = sm.controlLayout.joystick, radius = j.r * 0.275
  for (const [dx, dy] of [[0,0],[j.r*0.25,0],[radius,0],[-radius,0],[0,radius],[0,-radius],[radius*0.7,radius*0.7]]) {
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

test('joystick retains original thumb artwork without any extra dead-zone circle', () => {
  const { sm, s } = fixture(), j = sm.controlLayout.joystick, arcs = []
  sm.ctx.arc = (...args) => arcs.push(args)
  for (const [enabled, direction] of [[false,null],[true,null],[true,'left'],[true,'right'],[true,'up'],[true,'down']]) {
    arcs.length = 0
    drawVirtualControls(sm.ctx, sm.controlLayout, s.theme, enabled, direction, false)
    assert.equal(arcs.some(([x,y,r]) => x === j.x && y === j.y && (r === j.r * 0.4 || r === j.r * 0.55 || r === j.r * 0.275)), false)
    assert.ok(arcs.some(([, , r]) => r === j.r * 0.47), 'keep the original thumb circle size')
  }
})

test('two fingers move and strike independently; cancel one does not drop the other', () => {
  const { sm, s } = fixture(); toggle(sm)
  const { joystick: j, strike: a } = sm.controlLayout
  const p = s.gridToScreen(4, 5), b = { col: 4, row: 5, type: 1, animX: p.x, animY: p.y }
  s.barriers.push(b); s.grid[5][4] = 1
  sm.handleTouch('start', j.x + 30, j.y, 1); tick(s, 60)
  sm.handleTouch('start', a.x, a.y, 2)
  sm.handleTouch('cancel', a.x, a.y, 2)
  assert.equal(s.manualDirection, 'right')
  assert.equal(s.pendingStrike, false, 'out-of-range strike must not queue')
  tick(s, 150); assert.equal(b.moving, undefined)
  sm.handleTouch('start', a.x, a.y, 3); sm.handleTouch('end', a.x, a.y, 3)
  assert.equal(b.moving, true); assert.equal(s.manualDirection, 'right')
  sm.handleTouch('cancel'); tick(s, 600); assert.equal(s.heroMoving, false)
})

test('mode switch invalidates old captures, including a held joystick', () => {
  const { sm, s } = fixture(); toggle(sm)
  const j = sm.controlLayout.joystick
  sm.handleTouch('start', j.x + 30, j.y, 1); tick(s, 50)
  const x = s.hero.animX
  toggle(sm); assert.equal(s.controlMode, 'finger')
  sm.handleTouch('move', j.x + 30, j.y, 1)
  const p = s.gridToScreen(6, 5)
  sm.handleTouch('end', ...point(sm, p.x + 38, p.y + 35), 1)
  tick(s, 1000); assert.equal(s.hero.animX, x)
})

test('captured joystick continues outside its circle and can turn far away until released', () => {
  const { sm, s } = fixture(); toggle(sm)
  const j = sm.controlLayout.joystick
  sm.handleTouch('start', j.x + 30, j.y, 1); tick(s, 50)
  sm.handleTouch('move', j.x + j.r + 1, j.y, 1)
  assert.equal(s.manualDirection, 'right')
  tick(s, 550); assert.equal(s.hero.col, 4)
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
  const { sm, s } = fixture(); toggle(sm)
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
  const { sm, s } = fixture(); toggle(sm)
  const { joystick: j, strike: a } = sm.controlLayout
  sm.handleTouch('start', j.x, j.y - j.r * 3, 1)
  sm.handleTouch('move', j.x + 30, j.y, 1)
  assert.equal(s.heroMoving, false)
  sm.handleTouch('end', j.x + 30, j.y, 1)
  sm.handleTouch('start', j.x, j.y, 2)
  sm.handleTouch('move', a.x, a.y, 2)
  assert.equal(s.manualDirection, 'right'); assert.equal(s.pendingStrike, false)
  sm.handleTouch('end', a.x, a.y, 2); tick(s, 400)
  assert.equal(s.hero.col, 2); assert.equal(s.heroMoving, false); assert.equal(s.pendingStrike, false)
})

test('board touches in gamepad mode are ignored, and releases cannot activate a different region', () => {
  const { sm, s } = fixture()
  sm.handleTouch('start', ...point(sm, 100, 300), 1)
  sm.handleTouch('end', ...point(sm, 438, 50), 1)
  assert.equal(s.controlMode, 'finger')
  toggle(sm)
  const p = s.gridToScreen(6, 5)
  click(sm, ...point(sm, p.x + 38, p.y + 35)); tick(s, 700)
  assert.equal(s.hero.col, 2)
})

test('pause and resize clear holds and preserve mode, board and score', () => {
  const { sm, s } = fixture(); toggle(sm); s.score = 777
  const j = sm.controlLayout.joystick, grid = s.grid
  sm.handleTouch('start', j.x + 30, j.y, 1); tick(s, 50)
  const x = s.hero.animX
  sm.resize(); tick(s, 600); assert.equal(s.hero.animX, x); assert.equal(s.heroMoving, false)
  sm.handleTouch('start', j.x, j.y - 30, 2); tick(s, 30)
  const y = s.hero.animY
  click(sm, ...point(sm, 320, 50), 3)
  assert.equal(sm.currentSceneName, 'setting'); assert.equal(s.manualDirection, null)
  sm.currentScene.onTouchEnd(320, 240)
  assert.equal(sm.currentScene, s); assert.equal(s.grid, grid); assert.equal(s.score, 777)
  assert.equal(s.controlMode, 'gamepad'); tick(s, 1000); assert.equal(s.heroMoving, false)
  assert.equal(s.hero.animX, x); assert.equal(s.hero.animY, y)
})

test('controls render icon-only and change from grey to red on every theme', () => {
  const { sm, s } = fixture(), colors = [], labels = []
  sm.ctx.fill = () => colors.push(sm.ctx.fillStyle)
  sm.ctx.fillText = text => labels.push(String(text))
  for (const level of [2, 3, 5, 7]) {
    s.show({ level }); s.setControlMode('finger'); sm.render()
    assert.ok(colors.includes('#a4adb4'))
    colors.length = 0
    s.setControlMode('gamepad'); sm.render()
    assert.ok(colors.includes('#ef5350'))
    assert.ok(labels.every(text => /^[\d -]+$/.test(text)))
  }
})
