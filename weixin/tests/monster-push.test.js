const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { BARRIER, MONSTER } = require('../js/config')

function game(level = 2) {
  const scene = new GameScene({}, { playSound() {} }, {
    loadGameData: () => ({ levelStars: {}, unlockedLevel: level }),
    saveGameData() {},
  }, () => {})
  scene.show({ level })
  scene.random = () => 0.5
  return scene
}

function lane(type = MONSTER.RED, row = 1) {
  const s = game()
  for (const line of s.grid) line.fill(0)
  s.barriers = []
  s.props = []
  s.propIndexes = [-1, -1]
  s.monsterQueue = []
  const pos = s.gridToScreen(4, row)
  const m = { type, col: 4, row, animX: pos.x, animY: pos.y, moveElapsed: 0, moveDuration: 0 }
  s.monsters = [m]
  s.placeBox({ col: 4, row: row + 1 })
  return { s, m, box: s.barriers[0] }
}

test('the first red hunter takes position and launches a warned shot on the real third map', () => {
  const s = game(3)
  const red = s.monsters.find(m => m.type === MONSTER.RED)
  assert.ok(red)
  const start = [red.col, red.row]
  for (let i = 0; i < 300 && !red.warnTime; i++) s.update(20)
  assert.notDeepEqual([red.col, red.row], start)
  assert.ok(red.intent?.push && red.warnTime >= 1000)
  assert.equal(red.intent.box, s.getBarrierAt(4, 4))
  s.update(red.warnTime)
  assert.equal(s.anims[0].hostile, true)
  s.update(100)
  assert.equal(s.blood, 2)
  assert.ok(s.stunTime > 0)
})

test('a hostile crate interrupts movement, breaks on contact and stuns only during recovery', () => {
  const { s, m, box } = lane()
  s.moveMonster(m)
  assert.deepEqual(m.intent, { push: true, box, dc: 0, dr: 1, steps: 8 })
  s.update(m.warnTime - 1)
  assert.equal(s.anims.length, 0)
  s.update(1)
  assert.ok(s.anims[0].hostile)
  assert.ok(m.moveDelay && m.cooldown)
  s.update(290)
  assert.ok(s.moveHeroTo(7, 5))
  s.update(80)
  assert.equal(s.damageTaken, 1)
  assert.equal(s.blood, 2)
  assert.equal(s.stunTime, 650)
  assert.equal(s.heroAnim, null)
  assert.equal(s.heroMoving, false)
  assert.equal(s.heroPath.length, 0)
  assert.equal(s.anims.length, 0)
  assert.ok(!s.barriers.includes(box))
  assert.ok(!s.grid.flat().includes(BARRIER.BOX))
  assert.equal(s.boxDestroyCount, 1)
  s.placeBox({ col: 4, row: 4 })
  const crate = s.getBarrierAt(4, 4)
  const tap = s.gridToScreen(6, 5)
  s.onTouchEnd(tap.x + 38, tap.y + 35)
  assert.equal(s.heroMoving, false)
  assert.equal(s.swipeBox(crate, 0, -1), false)
  s.setControlMode('gamepad', false)
  assert.equal(s.controlMode, 'finger')
  const before = [s.hero.animX, s.hero.animY]
  s.update(649)
  assert.deepEqual([s.hero.animX, s.hero.animY], before)
  s.update(1)
  assert.equal(s.stunTime, 0)
  assert.ok(s.stopHeroCheck)
  assert.ok(s.pushBox(crate))
})

test('a gamepad hit clears held motion and prevents a queued strike', () => {
  const { s, m } = lane()
  s.setControlMode('gamepad', false)
  s.moveMonster(m)
  s.update(m.warnTime)
  s.update(290)
  s.setManualDirection('right')
  s.update(60)
  assert.ok(s.stunTime > 0)
  assert.equal(s.manualDirection, null)
  s.placeBox({ col: 5, row: 5 })
  s.setManualDirection('right')
  assert.equal(s.manualDirection, null)
  assert.equal(s.manualStrike(), false)
  s.update(s.stunTime)
  assert.ok(s.manualStrike())
})

test('a dodge leaves the line fixed and a cleared obstacle cannot lengthen the warning', () => {
  const { s, m, box } = lane(MONSTER.SHADOW)
  s.placeBox({ col: 4, row: 7 })
  s.moveMonster(m)
  assert.equal(m.intent.steps, 5)
  s.destroyBox(s.getBarrierAt(4, 7))
  s.moveHeroTo(5, 5)
  s.update(m.warnTime)
  s.update(600)
  assert.deepEqual([box.col, box.row], [4, 6])
  assert.equal(box.moving, false)
  assert.equal(s.blood, 3)
  assert.ok(!s.stunTime)
})

test('a counter-shot or replacing the marked crate cancels a pending shove', () => {
  for (const counter of [true, false]) {
    const { s, m, box } = lane(MONSTER.RED, 3)
    s.moveMonster(m)
    assert.ok(m.intent.push)
    const delay = m.warnTime
    if (counter) assert.ok(s.pushBox(box))
    else {
      s.destroyBox(box)
      s.placeBox({ col: 4, row: 4 })
    }
    s.update(delay)
    assert.equal(s.monsters.length, counter ? 0 : 1)
    assert.equal(s.blood, 3)
    assert.equal(s.anims.length, 0)
    if (!counter) assert.ok(s.getBarrierAt(4, 4))
  }
})

test('protection absorbs a hit without stun and a lethal shove ends the run exactly once', () => {
  for (const protectedHero of [true, false]) {
    const { s, m } = lane()
    s.blood = 1
    s.moveMonster(m)
    s.update(m.warnTime)
    if (protectedHero) {
      s.stopHeroCheck = true
      s.invincibleTime = 1500
    }
    s.update(500)
    assert.equal(s.blood, protectedHero ? 1 : 0)
    assert.equal(s.damageTaken, protectedHero ? 0 : 1)
    assert.equal(s.state, protectedHero ? 'playing' : 'lose')
    assert.ok(!s.stunTime)
    assert.equal(s.barriers.length, 0)
    assert.equal(s.anims.length, 0)
  }
})

test('both types of sliding crates cross features but shatter if a feature is the landing tile', () => {
  const { s, m } = lane()
  s.isFloorFeature = (col, row) => col === 4 && [0, 4, 9].includes(row)
  s.moveMonster(m)
  s.moveHeroTo(5, 5)
  s.update(m.warnTime + 650)
  assert.equal(s.getBarrierAt(4, 4)?.moving, undefined)
  assert.ok(s.barriers[0].row > 4)
  s.update(400)
  assert.equal(s.barriers.length, 0)
  s.monsters = []
  s.placeBox({ col: 4, row: 4 })
  s.moveHeroTo(4, 5)
  s.update(240)
  assert.ok(s.pushBox(s.barriers[0]))
  s.update(600)
  assert.equal(s.barriers.length, 0)
  assert.equal(s.boxDestroyCount, 2)
  assert.ok(!s.grid.flat().includes(BARRIER.BOX))
})

test('an unexpected obstruction cannot trap a sliding box on a floor feature', () => {
  const { s, m } = lane()
  s.isFloorFeature = (col, row) => col === 4 && row === 4
  s.moveMonster(m)
  s.moveHeroTo(5, 5)
  s.update(m.warnTime)
  s.update(290)
  s.placeBox({ col: 4, row: 5 })
  s.update(100)
  assert.equal(s.anims.length, 0)
  assert.equal(s.getBarrierAt(4, 4), undefined)
  assert.equal(s.grid[4][4], 0)
  assert.equal(s.grid[5][4], BARRIER.BOX)
  assert.equal(s.barriers.length, 1)
})

test('friendly fire scores the same before and after landing, and a counter-push reclaims the crate', () => {
  for (const lag of [0, 70]) {
    const { s, m, box } = lane()
    s.hero.row = 3
    s.updateHeroAnim()
    s.placeBox({ col: 4, row: 4 })
    s.moveMonster(m)
    s.moveHeroTo(5, 3)
    s.update(m.warnTime)
    const enter = (col, row) => {
      const p = s.gridToScreen(col, row)
      const bug = { type: MONSTER.BUG, col, row, animX: p.x, animY: p.y }
      s.monsters.push(bug)
      s.moveMonster(bug)
      s.update(145 - lag)
      assert.equal(box.moving, false)
      assert.deepEqual([bug.col, bug.row], [box.col, box.row])
      // The late entrant is still between tiles when the crate comes to rest.
      assert.equal(s.monsters.includes(bug), lag > 0)
      s.update(60)
      assert.ok(!s.monsters.includes(bug))
      assert.equal(s.getBarrierAt(box.col, box.row), box)
    }
    s.update(lag)
    enter(3, 3)
    assert.equal(s.score, 100)
    assert.equal(s.combo, 0)

    for (const [col, row] of [[2, 3], [2, 4], [3, 5]]) s.placeBox({ col, row })
    assert.ok(s.pushBox(box))
    s.update(lag)
    enter(3, 4)
    assert.equal(s.score, 200)
    assert.equal(s.combo, 1)
  }
})
