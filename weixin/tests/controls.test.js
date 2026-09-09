const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { normalizeData } = require('../js/storage')
const { BARRIER, PROP, TILE_W, TILE_H } = require('../js/config')
const { AStar } = require('../js/astar')

function fixture(level = 2, controlMode) {
  let saved = normalizeData({ controlMode })
  const storage = { loadGameData: () => structuredClone(saved), saveGameData: data => { saved = normalizeData(data) } }
  const s = new GameScene({ images: {} }, { stopBGM() {}, playSound() {} }, storage, () => {})
  s.show({ level })
  if (level !== 1) {
    s.grid = Array.from({ length: 10 }, () => Array(8).fill(0))
    s.barriers = []; s.monsters = []; s.monsterQueue = []
    s.hero.col = 2; s.hero.row = 5; s.updateHeroAnim()
  }
  return s
}
function tick(s, ms) { for (let t = 0; t < ms; t += 10) s.update(Math.min(10, ms - t)) }
function tap(s, col, row) { const p = s.gridToScreen(col, row); s.onTouchEnd(p.x + 38, p.y + 35) }
function box(s, col, row, type = BARRIER.BOX) {
  const p = s.gridToScreen(col, row), b = { col, row, type, animX: p.x, animY: p.y }
  s.barriers.push(b); s.grid[row][col] = type; return b
}

test('control mode defaults safely and persists without altering progress', () => {
  assert.equal(normalizeData().controlMode, 'finger')
  assert.equal(normalizeData({ controlMode: 'bad' }).controlMode, 'finger')
  const s = fixture(); assert.equal(s.controlMode, 'finger')
  s.score = 123; s.setControlMode('gamepad')
  assert.equal(s.score, 123)
  assert.equal(s.storage.loadGameData().controlMode, 'gamepad')
  s.show({ level: 3 }); assert.equal(s.controlMode, 'gamepad')
})

test('finger mode locks manual controls, gamepad mode locks board taps', () => {
  const s = fixture(), b = box(s, 2, 4)
  s.setManualDirection('up'); s.manualStrike(); tick(s, 500)
  assert.equal(s.hero.row, 5); assert.equal(b.moving, undefined)
  tap(s, 3, 5); assert.equal(s.heroMoving, true); tick(s, 300)
  s.setControlMode('gamepad'); tap(s, 5, 5); tick(s, 500)
  assert.equal(s.hero.col, 3)
})

test('switch cancels A* immediately without teleport or old held input', () => {
  const s = fixture(); tap(s, 6, 5); tick(s, 100)
  const x = s.hero.animX
  s.setControlMode('gamepad')
  assert.equal(s.hero.animX, x); assert.equal(s.heroPath.length, 0)
  tick(s, 1000); assert.equal(s.hero.animX, x); assert.equal(s.heroMoving, false)
  s.setManualDirection('down'); tick(s, 100)
  const y = s.hero.animY
  s.setControlMode('finger'); tick(s, 900)
  assert.equal(s.hero.animX, x); assert.equal(s.hero.animY, y)
})

test('finger destination smoothly rejoins A* from a mid-cell manual position', () => {
  const s = fixture(2, 'gamepad')
  s.setManualDirection('right'); tick(s, 100); s.setControlMode('finger'); tap(s, 3, 7)
  const x = s.hero.animX; tick(s, 50)
  assert.ok(Math.abs(s.hero.animX - x) <= TILE_W * 50 / (300 / 1.1) + 0.01)
  assert.equal(s.hero.row, 5)
  tick(s, 1300); assert.deepEqual([s.hero.col, s.hero.row], [3, 7])
})

test('returning to the dead zone stops at the exact current position', () => {
  const s = fixture(2, 'gamepad')
  s.setManualDirection('right'); tick(s, 80)
  const { animX, animY } = s.hero
  s.setManualDirection(null); assert.equal(s.heroMoving, false); tick(s, 500)
  assert.equal(s.hero.animX, animX); assert.equal(s.hero.animY, animY)
})

test('mid-cell turns and reversals affect the very next frame', () => {
  const s = fixture(2, 'gamepad')
  s.setManualDirection('right'); tick(s, 80)
  const { animX, animY } = s.hero
  s.setManualDirection('up'); tick(s, 10)
  assert.equal(s.hero.animX, animX); assert.ok(s.hero.animY < animY)
  assert.equal(s.heroFacing, 'up')
  const y = s.hero.animY
  s.setManualDirection('down'); tick(s, 10)
  assert.ok(s.hero.animY > y); assert.equal(s.hero.animX, animX)
})

test('releasing the joystick smoothly settles on the nearest cell center', () => {
  for (const duration of [80, 180]) {
    const s = fixture(2, 'gamepad')
    s.setManualDirection('right'); tick(s, duration)
    const x = s.hero.animX
    s.releaseManual()
    assert.equal(s.hero.animX, x, 'release must not teleport')
    tick(s, 10)
    assert.ok(Math.abs(s.hero.animX - x) <= TILE_W * 10 / (300 / 1.1) + 1e-6)
    tick(s, 500)
    const goal = s.gridToScreen(duration < 136 ? 2 : 3, 5)
    assert.equal(s.hero.animX, goal.x); assert.equal(s.hero.animY, goal.y)
    assert.equal(s.heroMoving, false)
  }
})

test('new joystick input interrupts release settling on the next frame', () => {
  const s = fixture(2, 'gamepad')
  s.setManualDirection('right'); tick(s, 180); s.releaseManual(); tick(s, 10)
  const { animX, animY } = s.hero
  s.setManualDirection('up'); tick(s, 10)
  assert.equal(s.hero.animX, animX); assert.ok(s.hero.animY < animY)
})

test('cancel and mode change stop release settling without restarting it', () => {
  for (const cancel of [s => s.onTouchCancel(), s => s.setControlMode('finger'), s => s.setManualDirection(null)]) {
    const s = fixture(2, 'gamepad')
    s.setManualDirection('right'); tick(s, 180); s.releaseManual(); tick(s, 10)
    const x = s.hero.animX
    cancel(s); tick(s, 500)
    assert.equal(s.hero.animX, x); assert.equal(s.heroMoving, false)
  }
})

test('release settling avoids an occupied nearest anchor and reaches a safe center', () => {
  const s = fixture(2, 'gamepad'), b = box(s, 6, 5)
  const p = s.gridToScreen(6.49, 5)
  s.hero.animX = p.x; s.hero.animY = p.y
  b.animX = s.gridToScreen(5.55, 5).x; b.moving = true
  s.releaseManual(); tick(s, 500)
  assert.equal(s.hero.animX, s.gridToScreen(7, 5).x)
  assert.equal(s.hero.animY, p.y)
})

test('settling reselects a safe center when its target becomes obstructed', () => {
  const s = fixture(2, 'gamepad')
  s.setManualDirection('right'); tick(s, 180); s.releaseManual(); tick(s, 10)
  const b = box(s, 3, 5)
  tick(s, 500)
  assert.equal(s.hero.animX, s.gridToScreen(2, 5).x)
  assert.ok(b.animX - s.hero.animX >= .9 * TILE_W)
  assert.equal(s.heroMoving, false)
})

test('release settling respects shoe speed and keeps facing for immediate strikes', () => {
  for (const speedLevel of [0, 1]) {
    const s = fixture(2, 'gamepad')
    s.setManualDirection('right'); tick(s, 180)
    const x = s.hero.animX
    s.speedLevel = speedLevel
    s.releaseManual(); tick(s, 10)
    assert.ok(Math.abs(s.hero.animX - x - TILE_W * 10 / (300 / 1.1) * (speedLevel ? 2 : 1)) < 1e-6)
    assert.equal(s.heroFacing, 'right')
  }
})

test('blocked manual movement turns to box but never automatically pushes or routes around', () => {
  const s = fixture(2, 'gamepad'), b = box(s, 2, 4)
  s.setManualDirection('up'); tick(s, 800)
  assert.equal(s.heroFacing, 'up'); assert.equal(s.hero.row, 5); assert.equal(b.moving, undefined)
  assert.equal(s.manualStrike(), true); assert.equal(b.moving, true)
  s.setManualDirection(null)
})

test('strike targets facing adjacent box only and retains shatter rule', () => {
  const s = fixture(2, 'gamepad'), b = box(s, 2, 4)
  box(s, 2, 3, BARRIER.STONE)
  assert.equal(s.manualStrike(), false)
  s.setManualDirection('up'); s.setManualDirection(null)
  assert.equal(s.manualStrike(), true); assert.equal(s.barriers.includes(b), false)
  assert.deepEqual([s.hero.col, s.hero.row], [2, 5])
  assert.equal(s.manualStrike(), false)
})

test('strike acts immediately from an off-center adjacent position and never queues a distant hit', () => {
  const s = fixture(2, 'gamepad'), b = box(s, 4, 5)
  s.setManualDirection('right'); tick(s, 80)
  assert.equal(s.manualStrike(), false); assert.equal(s.pendingStrike, false)
  tick(s, 130)
  assert.equal(b.moving, undefined)
  assert.equal(s.manualStrike(), true); assert.equal(b.moving, true)
  assert.equal(s.pendingStrike, false)
})

test('manual movement uses base speed and doubles after shoes', () => {
  const s = fixture(2, 'gamepad')
  const x = s.hero.animX, y = s.hero.animY
  s.setManualDirection('right'); tick(s, 100)
  assert.ok(Math.abs(s.hero.animX - x - TILE_W * 100 / (300 / 1.1)) < 1e-6)
  s.collectProp({ type: PROP.SHOES, col: 3, row: 5 }); s.setManualDirection('up'); tick(s, 100)
  assert.ok(Math.abs(s.hero.animY - y + TILE_H * 100 / (300 / 1.1 / 2)) < 1e-6)
})

test('cancellation stops immediately and removes held and buffered commands', () => {
  const s = fixture(2, 'gamepad')
  s.setManualDirection('right'); tick(s, 50)
  const x = s.hero.animX
  s.manualStrike(); s.onTouchCancel(); tick(s, 1000)
  assert.equal(s.hero.animX, x); assert.equal(s.heroMoving, false)
  assert.equal(s.manualDirection, null); assert.equal(s.pendingStrike, false)
})

test('manual movement and strikes finish the entire tutorial with original score', () => {
  const s = fixture(1, 'gamepad')
  function walk(col, row) {
    const path = AStar.findPath(s.hero.col, s.hero.row, col, row, s.getObstacles())
    assert.ok(path)
    for (const next of path) {
      const dir = next.col > s.hero.col ? 'right' : next.col < s.hero.col ? 'left' : next.row > s.hero.row ? 'down' : 'up'
      s.setManualDirection(dir); tick(s, 300 / 1.1); s.setManualDirection(null)
    }
    tick(s, 1200)
  }
  function strike(dir) { s.setManualDirection(dir); s.setManualDirection(null); s.manualStrike(); tick(s, 4000) }
  walk(2, 8); strike('up'); walk(2, 3); strike('up'); walk(2, 4); walk(3, 5); walk(4, 4)
  // Side-pushing the final teaching box would miss the last monster and soft-lock.
  walk(3, 3); s.setManualDirection('right'); s.setManualDirection(null)
  assert.equal(s.manualStrike(), false)
  assert.equal(s.tutorialState, 8)
  s.setControlMode('finger'); tap(s, 4, 3)
  assert.equal(s.tutorialState, 8); assert.equal(s.getBarrierAt(4, 3).moving, undefined)
  s.setControlMode('gamepad'); walk(4, 4); strike('up')
  assert.equal(s.state, 'win'); assert.equal(s.score, 2000); assert.equal(s.monsters.length, 0)
})

test('switching away mid tutorial path cannot falsely advance the target', () => {
  const s = fixture(1)
  tap(s, 2, 8); tick(s, 50); s.setControlMode('gamepad'); tick(s, 1000)
  assert.equal(s.tutorialState, 0)
  assert.equal(s.handVisible, true)
})

test('manual tutorial accepts a slightly off-center arrival without sideways teleport', () => {
  const s = fixture(1, 'gamepad')
  s.hero.col = 2; s.hero.row = 7; s.updateHeroAnim()
  s.hero.animX += TILE_W * .2
  const x = s.hero.animX
  s.setManualDirection('down'); tick(s, 500)
  assert.equal(s.tutorialState, 1)
  assert.equal(s.hero.animX, x)
  assert.equal(s.hero.animY, s.gridToScreen(2, 8).y)
})

test('finger handoff chooses a reachable anchor when a moving box occupies the rounded cell', () => {
  const s = fixture(2, 'gamepad'), b = box(s, 6, 5)
  const heroPos = s.gridToScreen(6.49, 5), boxPos = s.gridToScreen(5.55, 5)
  s.hero.animX = heroPos.x; s.hero.animY = heroPos.y
  b.animX = boxPos.x; b.animY = boxPos.y; b.moving = true
  s.setControlMode('finger')
  assert.equal(s.moveHeroTo(7, 4), true)
  assert.equal(s.heroMoving, true)
  assert.equal(s.hero.animX, heroPos.x)
  assert.equal(s.hero.col, 6, 'AI cell still describes physical position during anchor approach')
  tick(s, 800)
  assert.deepEqual([s.hero.col, s.hero.row], [7, 4])
})

test('finger mode can escape a box that slid onto the stationary hero', () => {
  const s = fixture(2, 'gamepad')
  s.hero.col = 7; s.hero.row = 5; s.updateHeroAnim()
  box(s, 7, 5)
  s.setControlMode('finger')
  assert.equal(s.moveHeroTo(7, 4), true)
  tick(s, 500)
  assert.deepEqual([s.hero.col, s.hero.row], [7, 4])
})

test('tutorial cherry automatically defers only the box under an off-center hero', () => {
  const s = fixture(1)
  for (const [col, row] of [[2, 8], [2, 7], [2, 3], [2, 2], [2, 4]]) {
    tap(s, col, row); tick(s, 4000)
  }
  assert.equal(s.tutorialState, 5)
  s.setControlMode('gamepad')
  for (const [direction, tiles] of [['down', 2], ['right', .65], ['up', 1]]) {
    s.setManualDirection(direction); tick(s, tiles * 300 / 1.1); s.setManualDirection(null)
  }
  tick(s, 50)
  assert.equal(s.tutorialState, 7)
  assert.equal(s.getBarrierAt(2, 5), undefined)
  assert.ok(s.getBarrierAt(4, 3)); assert.ok(s.getBarrierAt(7, 3))
  const x = s.hero.animX
  s.setManualDirection('right'); tick(s, .5 * 300 / 1.1); s.setManualDirection(null)
  const b = s.getBarrierAt(2, 5)
  assert.ok(b); assert.ok(s.hero.animX > x)
  assert.ok(s.hero.animX - b.animX >= .9 * TILE_W)
  s.destroyBox(b); tick(s, 100)
  assert.equal(s.getBarrierAt(2, 5), undefined, 'deferred box is inserted only once')
})

test('continuous movement cannot cross a wall or the board edge even in a long frame', () => {
  const s = fixture(2, 'gamepad'), origin = s.gridToScreen(2, 5)
  box(s, 4, 5, BARRIER.STONE)
  s.setManualDirection('right'); s.update(2000)
  assert.ok(s.hero.animX <= origin.x + 1.11 * TILE_W)
  assert.ok(s.hero.animX >= origin.x + TILE_W)
  const x = s.hero.animX
  s.setManualDirection('left'); tick(s, 10); assert.ok(s.hero.animX < x)
  s.update(5000); assert.equal(s.hero.animX, s.gridToScreen(0, 5).x)
})

test('small off-center corridor turns align gradually without clipping corners', () => {
  const s = fixture(2, 'gamepad'), origin = s.gridToScreen(2, 5)
  box(s, 1, 4, BARRIER.STONE); box(s, 3, 4, BARRIER.STONE)
  s.setManualDirection('right'); tick(s, 55)
  s.setManualDirection('up')
  let lastX = s.hero.animX, lastY = s.hero.animY
  for (let n = 0; n < 60; n++) {
    tick(s, 10)
    assert.ok(Math.abs(s.hero.animX - lastX) / TILE_W + Math.abs(s.hero.animY - lastY) / TILE_H <= 10 / (300 / 1.1) + 1e-6)
    for (const b of s.barriers) assert.ok(Math.abs(s.hero.animX - b.animX) >= .9 * TILE_W - 1e-6 || Math.abs(s.hero.animY - b.animY) >= .9 * TILE_H - 1e-6)
    lastX = s.hero.animX; lastY = s.hero.animY
  }
  assert.ok(s.hero.animY < origin.y - TILE_H)
})

test('a large off-center blocked turn does not automatically route around the corner', () => {
  const s = fixture(2, 'gamepad')
  box(s, 3, 4, BARRIER.STONE)
  s.setManualDirection('right'); tick(s, 110)
  const x = s.hero.animX
  s.setManualDirection('up'); tick(s, 1000)
  assert.equal(s.hero.animX, x)
  assert.ok(s.hero.animY >= s.gridToScreen(2, 4).y + .9 * TILE_H - 1e-6)
})

test('random spawns exclude both cells occupied by an off-center hero', () => {
  const s = fixture(2, 'gamepad')
  s.setManualDirection('right'); tick(s, 120); s.setManualDirection(null)
  const cells = s.emptyCells()
  assert.equal(cells.some(p => p.row === 5 && (p.col === 2 || p.col === 3)), false)
})

test('moving boxes block their physical position, not only their rounded cell', () => {
  const s = fixture(2, 'gamepad'), b = box(s, 4, 5)
  b.animX -= TILE_W * .4; b.moving = true
  s.setManualDirection('right'); tick(s, 1000)
  assert.ok(s.hero.animX <= b.animX - .9 * TILE_W + 1e-6)
  assert.equal(s.manualStrike(), false)
})

test('manual displacement is independent of frame partitioning', () => {
  const a = fixture(2, 'gamepad'), b = fixture(2, 'gamepad')
  for (const [dir, duration] of [['right', 117], ['up', 83], ['left', 41]]) {
    a.setManualDirection(dir); b.setManualDirection(dir)
    a.update(duration)
    for (let t = 0; t < duration; t += 7) b.update(Math.min(7, duration - t))
    assert.ok(Math.abs(a.hero.animX - b.hero.animX) < 1e-6)
    assert.ok(Math.abs(a.hero.animY - b.hero.animY) < 1e-6)
  }
})

test('manual contact collects shoes and damage immediately restores base speed', () => {
  const s = fixture(2, 'gamepad'), pos = s.gridToScreen(3, 5)
  s.props.push({ col: 3, row: 5, type: PROP.SHOES, animX: pos.x, animY: pos.y })
  s.setManualDirection('right'); tick(s, 40)
  assert.equal(s.props.length, 0); assert.equal(s.speedLevel, 1)
  const x = s.hero.animX
  tick(s, 50)
  assert.ok(Math.abs(s.hero.animX - x - 2 * TILE_W * 50 / (300 / 1.1)) < 1e-6)
  s.heroHurt()
  const hurtX = s.hero.animX
  tick(s, 50)
  assert.ok(Math.abs(s.hero.animX - hurtX - TILE_W * 50 / (300 / 1.1)) < 1e-6)
})

test('all authored maps keep continuous motion outside static obstacles across repeated turns', () => {
  let seed = 91
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  for (let level = 2; level <= 30; level++) {
    const s = fixture(2, 'gamepad'); s.show({ level })
    s.monsters = []; s.monsterQueue = []
    for (let n = 0; n < 150; n++) {
      s.setManualDirection(['left', 'up', 'right', 'down'][Math.floor(random() * 4)])
      tick(s, 10 + Math.floor(random() * 20) * 10)
      assert.ok(s.hero.animX >= s.gridToScreen(0, 0).x && s.hero.animX <= s.gridToScreen(7, 0).x)
      assert.ok(s.hero.animY >= s.gridToScreen(0, 0).y && s.hero.animY <= s.gridToScreen(0, 9).y)
      for (const b of s.barriers) assert.ok(
        Math.abs(s.hero.animX - b.animX) >= .9 * TILE_W - 1e-6 || Math.abs(s.hero.animY - b.animY) >= .9 * TILE_H - 1e-6,
        `level ${level}, turn ${n}, barrier ${b.col},${b.row}`)
      if (n % 15 === 0) {
        s.releaseManual(); tick(s, 700)
        const center = s.gridToScreen(s.hero.col, s.hero.row)
        assert.equal(s.hero.animX, center.x, `level ${level} release X`)
        assert.equal(s.hero.animY, center.y, `level ${level} release Y`)
      }
    }
  }
})
