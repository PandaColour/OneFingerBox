const { test } = require('node:test')
const assert = require('node:assert/strict')
const { CAMPAIGN_LENGTH, campaignFloor, floorCount } = require('../js/campaign')
const { BARRIER, GRID_COLS, GRID_ROWS, HERO_START, LEVELS, MAX_MONSTERS, MONSTER } = require('../js/config')
const { GameScene } = require('../js/game-scene')
const { canRush, spawnCell } = require('../js/monster-ai')

function *rooms() {
  for (let level = 2; level <= CAMPAIGN_LENGTH; level++) {
    for (let i = 0; i < floorCount(level); i++) {
      yield { ...campaignFloor(level, i), level, name: `level ${level}, floor ${i + 1}` }
    }
  }
}

test('the campaign keeps the scripted tutorial and hands off to endless after 120', () => {
  assert.equal(CAMPAIGN_LENGTH, 120)
  assert.deepEqual(campaignFloor(1), LEVELS[0])
  assert.equal(floorCount(1), 1)
  assert.equal(floorCount(4), 2)
  assert.equal(floorCount(16), 3)
  assert.equal(floorCount(120), 3)
  assert.equal(floorCount(121), 1)
  assert.equal(campaignFloor(121), null)
  assert.equal(campaignFloor(0), null)
  assert.equal(campaignFloor(4, -1), null)
  assert.equal(campaignFloor(4, 0.5), null)

  const counts = [0, 0, 0, 0]
  for (let level = 1; level <= CAMPAIGN_LENGTH; level++) {
    const count = floorCount(level)
    counts[count]++
    assert.equal(campaignFloor(level, count), null)
    const queues = new Set()
    for (let i = 0; i < count; i++) {
      const floor = campaignFloor(level, i)
      queues.add(floor.monsters.join(','))
      floor.map[0][0] = BARRIER.STONE
      floor.monsters.unshift(-1)
      const replay = campaignFloor(level, i)
      assert.equal(replay.map[0][0], BARRIER.NULL)
      assert.ok(!replay.monsters.includes(-1))
    }
    assert.equal(queues.size, count, 'repeated monster queue in level ' + level)
  }
  assert.deepEqual(counts.slice(1), [76, 29, 15])
})

test('the first regular level rewards repeating the upward tutorial shot immediately', () => {
  const audio = { stopBGM() {}, playSound() {} }
  const storage = { loadGameData: () => ({ levelStars: {} }) }
  const scene = new GameScene({}, audio, storage, () => {})
  scene.show({ level: 2 })
  const { col, row } = HERO_START
  assert.ok(scene.processTap(col, row - 1))
  scene.update(600)
  assert.equal(scene.kills, 1)
  assert.deepEqual([scene.hero.col, scene.hero.row], [col, row])
})

test('each floor changes the board even after mirroring and swapping obstacle art', () => {
  const previous = []
  for (const { map, name } of rooms()) {
    assert.equal(map.length, GRID_ROWS, name)
    assert.ok(map.every(row => row.length === GRID_COLS), name)
    assert.ok(map.flat().every(tile => Object.values(BARRIER).includes(tile)), name)
    // Stone and trees play the same role. A near-copy with one relocated crate
    // would still differ in only two cells. Check both axes and 180° rotation.
    const rows = map.map(row => row.map(tile => Math.min(tile, BARRIER.STONE)))
    for (const board of [rows, rows.map(row => row.slice().reverse())]) {
      for (const cells of [board.flat(), board.slice().reverse().flat()]) {
        for (const other of previous) {
          let differences = 0
          for (let k = 0; k < cells.length && differences < 8; k++) {
            if (cells[k] !== other.cells[k]) differences++
          }
          assert.ok(differences >= 8, `${name} too similar to ${other.name}`)
        }
      }
    }
    previous.push({ cells: rows.flat(), name })
  }
})

// Flood only empty tiles. Enumerate shots from actual standing positions,
// counting the distance the box will slide before hitting the next obstacle.
function opening(map) {
  const queue = [{ ...HERO_START, steps: 0 }]
  const distances = new Map([[HERO_START.row * GRID_COLS + HERO_START.col, 0]])
  const shots = []
  for (const { col, row, steps } of queue) {
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = col + dc, y = row + dr
      const key = y * GRID_COLS + x
      if (map[y]?.[x] === BARRIER.NULL && !distances.has(key)) {
        queue.push({ col: x, row: y, steps: steps + 1 })
        distances.set(key, steps + 1)
      }
      if (map[y]?.[x] !== BARRIER.BOX) continue
      let length = 0
      while (map[y + (length + 1) * dr]?.[x + (length + 1) * dc] === BARRIER.NULL) length++
      if (length) shots.push({ key, x, y, dc, dr, steps, length })
    }
  }
  return { distances, shots }
}

test('all floors have escape routes, connected entrances and multiple useful lines of fire', () => {
  for (const { map, monsters, name } of rooms()) {
    assert.equal(map[HERO_START.row][HERO_START.col], BARRIER.NULL, name)
    assert.ok([...map[0], ...map.at(-1)].every(tile => tile === BARRIER.NULL), name)
    const { distances, shots } = opening(map)
    const tiles = map.flat()
    assert.equal(distances.size, tiles.filter(t => t === BARRIER.NULL).length, name + ' isolated tiles')
    assert.ok([...distances.values()].filter(steps => steps === 1).length >= 2, name + ' exits')
    assert.ok(tiles.filter(t => t === BARRIER.BOX).length >= monsters.length, name + ' supply')
    assert.ok(new Set(shots.map(s => s.key)).size >= 8, name + ' movable boxes')
    const long = shots.filter(s => s.length >= 3)
    assert.ok(long.length >= 6, name + ' long shots')
    assert.ok(long.some(s => s.steps <= 2), name + ' quick shot')
    assert.ok(long.some(s => s.dc), name + ' crossfire')
    assert.ok(long.some(s => s.dr === -1 && s.steps <= 5), name + ' upward shot')

    const gates = new Set()
    for (let i = 0; i < Math.min(MAX_MONSTERS, monsters.length); i++) {
      const { col, row } = spawnCell(gates, HERO_START)
      assert.equal(row, 0, name)
      gates.add(col + ',' + row)
      assert.ok(distances.get(col) <= 17, name + ' entrance ' + col)
    }
    assert.ok(shots.some(s => s.steps <= 8 && s.dr === -1 && s.length >= 2 &&
      s.length === s.y && gates.has(s.x + ',0')), name + ' unobstructed gate shot')
  }
})

test('enemy types appear gradually and waves never crowd the player with rush attacks', () => {
  const first = new Map()
  for (const { level, monsters, name } of rooms()) {
    assert.ok(monsters.length >= 4 && monsters.length <= 12, name)
    for (const [i, type] of monsters.entries()) {
      assert.ok(Object.values(MONSTER).includes(type), name)
      if (!first.has(type)) first.set(type, level)
      assert.ok(monsters.slice(i, i + MAX_MONSTERS).filter(canRush).length <= 2, name)
    }
  }
  assert.deepEqual(first, new Map([
    [MONSTER.BUG, 2], [MONSTER.RED, 3], [MONSTER.PURPLE, 4],
    [MONSTER.WOLF, 5], [MONSTER.BEE, 9], [MONSTER.SHADOW, 15],
  ]))
  assert.deepEqual(new Set(campaignFloor(120, 2).monsters), new Set(Object.values(MONSTER)))
})
