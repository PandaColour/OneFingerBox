const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { AStar } = require('../js/astar')
const { BARRIER, MONSTER, PROP } = require('../js/config')
const { CAMPAIGN_LENGTH } = require('../js/campaign')
const { reachableCells } = require('../js/monster-grid')

function game(level, daily = 0) {
  const storage = { loadGameData: () => ({ unlockedLevel: level, levelStars: {} }), saveGameData() {} }
  const scene = new GameScene({}, { playSound() {} }, storage, () => {})
  scene.show({ level, daily })
  return scene
}

// Keep the actual stage rules while moving tests to a reproducible, empty arena.
function arena(level) {
  const s = game(level)
  for (const row of s.grid) row.fill(0)
  s.barriers = []
  s.portals = []
  s.monsters = []
  s.monsterQueue = []
  s.propIndexes = [-1, -1]
  s.random = () => 0
  if (s.devices.length) Object.assign(s.devices[0], { col: 3, row: 5 })
  return s
}

function stand(s, col, row) {
  s.hero.col = col
  s.hero.row = row
  s.updateHeroAnim()
}

function bug(s, col, row) {
  const { x, y } = s.gridToScreen(col, row)
  return s.addWorldEntity('monsters', { col, row, animX: x, animY: y, static: true, type: MONSTER.BUG })
}

test('the first fire switch rewards a direct tap in the actual stage 3 opening', () => {
  const s = game(3)
  const [d] = s.devices
  const p = s.gridToScreen(d.col, d.row)
  s.onTouchEnd(p.x + 38, p.y + 35)
  s.update(1200)
  assert.equal(s.kills, 1)
  assert.equal(s.blood, 3)
  assert.ok(s.deviceEffects.some(e => e.kind === 'fire'))
})

test('finger movement triggers a bolt in transit and requires re-entry after the 15s cooldown', () => {
  const s = arena(5), plate = s.devices[0]
  for (let i = 0; i < 4; i++) bug(s, i, 0)
  assert.ok(s.moveHeroTo(2, 5))
  s.update(100)
  assert.equal(s.kills, 0)
  s.update(20)
  assert.equal(s.kills, 1)
  assert.equal(plate.readyAt, s.elapsed + 15000)
  assert.equal(s.score, 100)
  assert.equal(s.combo, 0)
  s.update(400)
  assert.equal(s.hero.col, 2)
  stand(s, 3, 5)
  s.update(plate.readyAt - s.elapsed - 1)
  assert.equal(s.kills, 1)
  s.update(2000)
  assert.equal(s.kills, 1, 'standing still cannot farm the switch')
  stand(s, 4, 5)
  s.update(1)
  stand(s, 3, 5)
  s.update(1)
  assert.equal(s.kills, 2)
})

test('gamepad fire travels along four open lanes and persists briefly without hitting the player', () => {
  const s = arena(3)
  const wall = { col: 3, row: 7 }
  s.placeBox(wall)
  bug(s, 1, 5)
  bug(s, 6, 5)
  bug(s, 3, 1)
  bug(s, 3, 6)
  const safe = bug(s, 3, 8)
  s.setControlMode('gamepad')
  s.setManualDirection('left')
  s.update(220)
  s.setManualDirection(null)
  assert.deepEqual(s.monsters, [safe])
  assert.ok(s.deviceEffects.every(e => e.kind === 'fire' && !s.grid[e.row][e.col]))
  assert.equal(s.blood, 3)
  bug(s, 3, 3)
  s.update(10)
  assert.equal(s.kills, 5)
  s.update(1200)
  bug(s, 3, 3)
  s.update(10)
  assert.equal(s.kills, 5)
  assert.deepEqual(s.deviceEffects, [])
})

test('vortex affects the area around a moving monster’s physical location', () => {
  const s = arena(6)
  const moving = bug(s, 1, 1)
  moving.row = 2 // destination reserved before its animation starts
  bug(s, 1, 0)
  bug(s, 2, 1)
  const outside = bug(s, 1, 3)
  stand(s, 3, 5)
  s.update(10)
  assert.equal(s.deviceEffects[0].kind, 'vortex')
  assert.equal(s.deviceEffects[0].row, 1)
  assert.deepEqual(s.monsters, [outside])
  assert.equal(s.blood, 3)
})

test('delayed plate locks its 15s countdown on entry and fires even after leaving', () => {
  const s = arena(10), plate = s.devices[0]
  bug(s, 1, 1)
  stand(s, 3, 5)
  s.update(20)
  assert.equal(plate.firesAt, 15020)
  stand(s, 4, 5)
  s.update(5000)
  stand(s, 3, 5)
  s.update(1000)
  stand(s, 4, 5)
  s.update(8999)
  assert.equal(s.kills, 0)
  s.update(1)
  assert.equal(s.kills, 1)
  assert.equal(plate.firesAt, 0)
  assert.equal(plate.readyAt, s.elapsed + 15000)
})

test('a timed one-shot bolt + supply keeps its armed countdown and spent state across floor visits', () => {
  const s = game(32)
  const [d] = s.devices
  function visit(floor) {
    s.changeFloor(floor, true)
    s.update(s.climbTimer)
    for (const m of s.monsters) m.static = true
  }
  for (const m of s.monsters) m.static = true
  s.update(9900)
  stand(s, d.col, d.row)
  s.update(1)
  assert.equal(d.expiresAt, 0, 'arming before expiry protects the countdown')
  assert.equal(d.firesAt, s.elapsed + 15000)
  visit(1)
  s.update(17000)
  visit(0)
  s.update(14999)
  assert.equal(s.kills, 0)
  s.update(1)
  assert.equal(s.kills, 1)
  assert.equal(s.props.filter(p => p.supply).length, 1)
  assert.deepEqual(s.devices, [])
  visit(1)
  visit(0)
  assert.deepEqual(s.devices, [])
  assert.equal(s.props.filter(p => p.supply).length, 1)
})

test('a risky lightning draw can hit either side and respects lethal damage', () => {
  for (const [roll, hp, kills, state] of [[0, 1, 1, 'playing'], [0.999, 1, 0, 'lose'], [0.999, 3, 0, 'playing']]) {
    const s = arena(11)
    s.random = () => roll
    s.blood = hp
    bug(s, 1, 1)
    stand(s, 3, 5)
    s.update(1)
    assert.equal(s.blood, hp - (1 - kills))
    assert.equal(s.kills, kills)
    assert.equal(s.state, state)
  }
})

test('cleared rooms retain unspent supplies once and cannot farm points on cooldown', () => {
  for (const spent of [true, false]) {
    const s = arena(15)
    const [d] = s.devices
    if (spent) {
      stand(s, d.col, d.row)
      s.update(1)
      stand(s, 4, 5)
    }
    s.clearedFloors.add(0)
    s.update(1)
    assert.equal(s.devices.length, spent ? 0 : 1)
    stand(s, d.col, d.row)
    s.update(1)
    assert.equal(s.devices.length, 0)
    const [reward] = s.props
    stand(s, reward.col, reward.row)
    s.update(16000)
    stand(s, d.col, d.row)
    s.update(1)
    assert.equal(s.propGetCount, 1)
    assert.equal(s.props.length, 0)
  }
})

test('temporary switches and unclaimed equipment expire on their own 10s clocks', () => {
  const missed = arena(9)
  missed.update(9999)
  assert.equal(missed.devices.length, 1)
  stand(missed, 3, 5)
  missed.update(1)
  assert.equal(missed.devices.length, 0)
  assert.equal(missed.props.length, 0)

  const s = arena(9)
  s.update(9000)
  stand(s, 3, 5)
  s.update(1)
  assert.equal(s.devices.length, 0)
  const [supply] = s.props
  assert.equal(supply.type, PROP.REDHEART)
  assert.equal(supply.expiresAt, s.elapsed + 10000)
  s.update(9999)
  assert.equal(s.props.length, 1)
  stand(s, supply.col, supply.row)
  s.update(1)
  assert.equal(s.props.length, 0)
  assert.equal(s.propGetCount, 0)
  assert.equal(s.blood, 3)
})

test('supply plate and bolt work together with all four equipment rolls', () => {
  const found = new Set()
  for (const roll of [0, 0.25, 0.5, 0.75]) {
    const s = arena(15)
    s.random = () => roll
    bug(s, 1, 1)
    bug(s, 6, 1)
    stand(s, 3, 5)
    s.update(10)
    assert.equal(s.kills, 1)
    assert.equal(s.props.length, 1)
    const [supply] = s.props
    found.add(supply.type)
    stand(s, supply.col, supply.row)
    s.update(10)
    assert.equal(s.propGetCount, 1)
    if (supply.type === PROP.REDHEART) assert.equal(s.blood, 4)
    if (supply.type === PROP.SHOES) assert.equal(s.speedLevel, 1)
    if (supply.type === PROP.BOMB) assert.equal(s.kills, 2)
    if (supply.type === PROP.CHERRY) assert.equal(s.barriers.length, 3)
  }
  assert.deepEqual(found, new Set([PROP.REDHEART, PROP.SHOES, PROP.BOMB, PROP.CHERRY]))
})

test('kill-gated timed fire + bolt falls once and remains spent after re-entry', () => {
  const s = arena(14)
  assert.equal(s.devices.length, 0)
  s.killMonster(bug(s, 0, 0))
  s.update(100)
  assert.equal(s.devices.length, 0)
  s.killMonster(bug(s, 0, 0))
  s.update(10)
  const [d] = s.devices
  assert.equal(d.bornAt, 110)
  assert.equal(d.expiresAt, 10110)
  bug(s, 0, 0)
  bug(s, d.col, 0)
  stand(s, d.col, d.row)
  s.update(10)
  assert.equal(s.kills, 4)
  assert.deepEqual(new Set(s.deviceEffects.map(e => e.kind)), new Set(['fire', 'bolt']))
  assert.equal(s.devices.length, 0)
  stand(s, 4, 5)
  s.update(16000)
  stand(s, d.col, d.row)
  s.update(10)
  assert.equal(s.devices.length, 0)
  assert.equal(s.pendingDrops.length, 0)
})

test('two destroyed crates cause a switch or gear to drop only on a reachable free tile', () => {
  for (const level of [7, 13]) {
    const s = arena(level)
    for (const row of s.grid) row.fill(BARRIER.STONE)
    s.grid[5][4] = s.grid[2][1] = 0
    for (let i = 0; i < 2; i++) {
      s.placeBox({ col: 0, row: i })
      s.destroyBox(s.getBarrierAt(0, i))
      s.update(20)
      assert.equal(s.pendingDrops.length, 1)
    }
    s.update(12000)
    assert.equal(s.pendingDrops.length, 1, 'an isolated free cell cannot take the drop')
    s.grid[5][5] = 0
    s.update(300)
    assert.equal(s.pendingDrops.length, 0)
    const reward = level === 7 ? s.props[0] : s.devices[0]
    assert.deepEqual([reward.col, reward.row], [5, 5])
    if (level === 7) assert.equal(reward.expiresAt - reward.bornAt, 10000)
    else assert.deepEqual(reward.elements, ['vortex'])
  }
})

test('every campaign floor and endless ship reachable, non-overlapping devices or drop rules', () => {
  for (let level = 1; level <= CAMPAIGN_LENGTH + 2; level++) {
    const s = game(level)
    const singleUse = new Set()
    for (let floor = 0; floor < s.floorCount; floor++) {
      if (floor) {
        s.floorIndex = floor
        s.initFloor()
      }
      const available = s.devices.length + s.pendingDrops.length
      if (level < 3 || (level === 4 && floor === 0)) assert.equal(available, 0)
      else assert.ok(available > 0)
      for (const d of [...s.devices, ...s.pendingDrops]) {
        if (!d.once) continue
        const spell = d.elements.slice().sort().join('+')
        assert.ok(!singleUse.has(spell), 'duplicate one-shot ' + spell + ' in stage ' + level)
        singleUse.add(spell)
      }
      const grid = s.grid.map(row => row.slice())
      for (const p of s.portals) grid[p.row][p.col] = BARRIER.STONE
      const reachable = reachableCells(grid, s.hero)
      const items = [...s.devices, ...s.props]
      const key = p => p.col + ',' + p.row
      const occupied = new Set([s.hero, ...s.monsters, ...s.portals].map(key))
      for (const from of [s.hero, ...s.portals]) for (const to of s.portals) {
        const path = AStar.findPath(from.col, from.row, to.col, to.row, s.getObstacles())
        for (const step of path) occupied.add(key(step))
      }
      for (const item of items) {
        assert.ok(reachable.has(key(item)))
        assert.ok(!occupied.has(key(item)))
        occupied.add(key(item))
        assert.ok(s.reservedCells().has(key(item)))
      }
      if ([53, 61, 66, 101].includes(level) && floor === 0) assert.ok(s.props.some(p => p.type === PROP.REDHEART))
      if (level === 120 && floor === 2) assert.deepEqual(s.devices[0].elements, ['fire', 'vortex', 'bolt'])
    }
  }
})

test('a daily challenge repeats the same device placement and rewards on all floors', () => {
  const a = game(1, 21000), b = game(1, 21000)
  for (let floor = 0; floor < 3; floor++) {
    for (const s of [a, b]) {
      s.floorIndex = floor
      s.initFloor()
      s.kills = 5
      s.boxDestroyCount = 5
      s.update(20)
      assert.ok(s.devices.length)
      assert.equal(s.pendingDrops.length, 0)
    }
    assert.deepEqual(a.devices, b.devices)
    assert.deepEqual(a.props, b.props)
  }
})
