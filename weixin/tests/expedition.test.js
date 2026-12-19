const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { CAMPAIGN_LENGTH, floorCount } = require('../js/campaign')
const { normalizeData } = require('../js/storage')
const { AStar } = require('../js/astar')
const { HERO_START, PROP, BARRIER } = require('../js/config')
const { randomFor } = require('../js/daily')

test.beforeEach(t => t.mock.method(Math, 'random', randomFor(1743, 1)))

function fixture(level, blood = 3, daily = 0) {
  let save = normalizeData({ unlockedLevel: level, blood, version: 2 })
  const storage = {
    loadGameData: () => normalizeData(save),
    saveGameData: d => { save = normalizeData(d) },
  }
  const s = new GameScene({ images: {} }, { playSound() {} }, storage, () => {})
  s.show({ level, daily })
  return s
}

function tap(s, cell) {
  const p = s.gridToScreen(cell.col, cell.row)
  s.onTouchEnd(p.x + 38, p.y + 35)
}

function travel(s, to) {
  const portal = s.portals.find(p => p.to === to)
  assert.ok(portal, 'expected a hole to floor ' + to)
  tap(s, portal)
  for (let i = 0; i < 300 && s.state === 'playing'; i++) s.update(10)
  assert.equal(s.state, 'climbing')
  assert.ok(s.nextFloor.viaPortal)
  assert.equal(s.nextFloor.floorIndex, to)
  s.update(s.climbTimer)
  assert.equal(s.floorIndex, to)
  assert.equal(s.state, 'playing')
}

function clear(s) {
  s.monsterSpawnIndex = s.monsterQueue.length
  for (const m of [...s.monsters]) s.killMonster(m)
  s.checkWinCondition()
}

test('all campaign and daily holes are reachable, reserved, reciprocal and safe to stand on', () => {
  let checked = 0
  function check(s) {
    for (let i = 0; i < s.floorCount; i++) {
      const expected = [i - 1, i + 1].filter(n => n >= 0 && n < s.floorCount)
      assert.deepEqual(s.portals.map(p => p.to).sort(), expected)
      const used = new Set()
      for (const { col, row } of s.portals) {
        const key = col + ',' + row
        assert.ok(!used.has(key))
        used.add(key)
        assert.equal(s.grid[row][col], 0)
        assert.ok(s.reservedCells().has(key))
        assert.ok(AStar.findPath(HERO_START.col, HERO_START.row, col, row, s.getObstacles())?.length)
        assert.ok(!s.devices.concat(s.props, s.monsters).some(p => p.col === col && p.row === row))
      }
      assert.equal(s.floorIndex, i)
      if (i + 1 < s.floorCount) {
        travel(s, i + 1)
        s.update(40)
        assert.equal(s.state, 'playing')
      }
    }
    while (s.floorIndex > 0) travel(s, s.floorIndex - 1)
    assert.equal(s.clearedFloors.size, 0)
  }
  for (let n = 1; n <= CAMPAIGN_LENGTH; n++) {
    const s = fixture(n)
    if (floorCount(n) === 1) assert.deepEqual(s.portals, [])
    else { check(s); checked++ }
  }
  assert.equal(checked, 44)
  for (let day = 20001; day <= 20020; day++) check(fixture(9, 4, day))
})

test('leaving a live floor freezes its exact map, combat, pickups, clock and spent devices', () => {
  const s = fixture(16)
  s.destroyBox(s.barriers.find(b => b.type === BARRIER.BOX))
  s.killMonster(s.monsters[0])
  s.blood = 4
  s.speedLevel = 1
  const board = s.grid
  const hole = s.portals[0]
  tap(s, hole)
  for (let i = 0; i < 300 && s.state === 'playing'; i++) s.update(10)
  const snapshot = () => JSON.stringify([s.grid, s.barriers, s.monsters, s.monsterQueue, s.monsterSpawnTimer,
    s.monsterSpawnIndex, s.props, s.devices, s.pendingDrops, s.anims, s.elapsed])
  const original = snapshot()
  const kills = s.kills
  assert.equal(s.state, 'climbing')
  s.update(s.climbTimer)
  assert.equal(s.floorIndex, 1)
  assert.equal(s.blood, 4)
  assert.equal(s.speedLevel, 1)
  s.update(330)
  s.killMonster(s.monsters[0])
  s.blood = 2
  travel(s, 0)
  assert.equal(s.grid, board)
  assert.equal(snapshot(), original)
  assert.equal(s.blood, 2)
  assert.equal(s.kills, kills + 1)
  assert.equal(s.boxDestroyCount, 1)
  assert.equal(s.storage.loadGameData().unlockedLevel, 16)
})

test('clearing the top floor first cannot bypass the rest, and revisits never respawn enemies', () => {
  const s = fixture(16)
  travel(s, 1)
  travel(s, 2)
  clear(s)
  assert.equal(s.state, 'climbing')
  assert.equal(s.nextFloor.floorIndex, 1)
  assert.equal(s.storage.loadGameData().levelStars[16], undefined)
  s.update(s.climbTimer)
  travel(s, 2)
  s.update(1800)
  assert.equal(s.monsters.length, 0)
  assert.equal(s.state, 'playing')
  travel(s, 1)
  clear(s)
  s.update(s.climbTimer)
  assert.equal(s.floorIndex, 0)
  clear(s)
  assert.equal(s.state, 'win')
  assert.equal(s.clearedFloors.size, 3)
  assert.equal(s.storage.loadGameData().unlockedLevel, 17)
})

test('hearts carry through the real save, new scenes, campaign to endless and a death reset', () => {
  for (const n of [2, 120, 121]) {
    const s = fixture(n)
    assert.equal(s.blood, 3)
    for (let i = 0; i < 4; i++) s.collectProp({ ...s.hero, type: PROP.REDHEART })
    assert.equal(s.blood, 5)
    s.finishLevel(true)
    const next = new GameScene({}, s.audio, s.storage, () => {})
    next.show({ level: n + 1 })
    assert.equal(next.blood, 5)
    next.heroHurt()
    next.finishLevel(true)
    next.show({ level: n + 2 })
    assert.equal(next.blood, 4)
    next.blood = 1
    next.finishLevel(true)
    next.show({ level: n + 3 })
    assert.equal(next.blood, 1)
    next.heroHurt()
    assert.equal(next.state, 'lose')
    next.show({ level: n + 3 })
    assert.equal(next.blood, 3)
  }
})

test('daily challenges and earlier-stage replays never spend the current checkpoint hearts', () => {
  const s = fixture(12, 5)
  for (const params of [{ daily: 21111 }, { level: 11 }, { level: 1 }]) {
    s.show(params)
    assert.equal(s.blood, 3)
    s.blood = 1
    s.finishLevel(true)
    s.show(params)
    s.finishLevel(false)
    s.show({ level: 12 })
    assert.equal(s.blood, 5)
  }
})

test('walking across a hole and cancelling a tap keep the player on this floor', () => {
  const s = fixture(4)
  const hole = s.portals[0]
  const beyond = { col: 2, row: 3 }
  tap(s, beyond)
  assert.ok(s.heroPath.some(p => p.col === hole.col && p.row === hole.row))
  s.update(990)
  assert.deepEqual([s.floorIndex, s.hero.col, s.hero.row], [0, beyond.col, beyond.row])
  tap(s, hole)
  s.update(60)
  s.onTouchCancel()
  s.update(270)
  assert.equal(s.floorIndex, 0)
  assert.equal(s.state, 'playing')
  tap(s, hole)
  assert.equal(s.state, 'climbing')
})

test('a joystick crossing goes up, stays on the landing, and walks back without any screen taps', () => {
  const s = fixture(4)
  s.setControlMode('gamepad', false)
  s.setManualDirection('up')
  s.update(440)
  s.setManualDirection('left')
  s.update(220)
  assert.equal(s.state, 'climbing')
  s.update(s.climbTimer)
  assert.equal(s.floorIndex, 1)
  s.update(1000)
  assert.equal(s.state, 'playing')
  const { col, row } = s.hero
  const [away, back] = [
    ['up', 'down', 0, -1], ['left', 'right', -1, 0], ['right', 'left', 1, 0], ['down', 'up', 0, 1],
  ].find(([, , dx, dy]) => !s.isBlocked(col + dx, row + dy))
  s.setManualDirection(away)
  s.update(220)
  s.setManualDirection(back)
  s.update(220)
  assert.equal(s.nextFloor.floorIndex, 0)
  s.update(s.climbTimer)
  assert.equal(s.floorIndex, 0)
  assert.equal(s.manualDirection, null)
  assert.equal(s.state, 'playing')
})

test('a short thumb nudge that settles back onto a landing never bounces the player back', () => {
  const s = fixture(4)
  travel(s, 1)
  s.setControlMode('gamepad', false)
  s.setManualDirection('up')
  s.update(80)
  s.releaseManual()
  s.update(140)
  assert.equal(s.state, 'playing')
  assert.equal(s.floorIndex, 1)
  assert.ok(s.atPortal(s.portals[0]))
})
