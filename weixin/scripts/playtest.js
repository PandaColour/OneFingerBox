// Seeded smoke test of the production game loop. Run with node scripts/playtest.js
// or choose levels and sample size: RUNS=10 node scripts/playtest.js 2 16 120 121
// Use --all to exercise the full campaign, including the tutorial.
// This is a greedy player, not a solver. Losses help flag balancing questions.
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { BARRIER, PROP, TILE_W, TILE_H, HERO_MAX_BLOOD } = require('../js/config')
const { CAMPAIGN_LENGTH, floorCount } = require('../js/campaign')
const { normalizeData } = require('../js/storage')

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]]
const key = p => p.col + ',' + p.row
const distance = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row)

function chooseTap(scene) {
  if (scene.levelNum === 1) return scene.handVisible ? { col: scene.handCol, row: scene.handRow } : null
  // Evaluate reachable firing positions. Take only the next step so a moving
  // enemy can be dodged or a better shot taken before reaching a distant box.
  const idle = scene.elapsed - Math.max(0, scene.lastStrike) > 5000
  const start = { ...scene.hero, cost: 0 }
  const queue = [start]
  const visited = new Set([key(start)])
  const danger = new Set()
  const holes = new Set(scene.portals.map(key))
  for (const m of scene.monsters) {
    danger.add(key(m))
    if (m.intent) {
      for (let n = 1; n <= m.intent.steps; n++) {
        danger.add(key({ col: m.col + n * m.intent.dc, row: m.row + n * m.intent.dr }))
      }
    }
  }

  let best = -Infinity, tap
  function consider(cell, target, value) {
    const score = value - cell.cost
    if (score > best) {
      best = score
      tap = cell.first || target
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i]
    const prop = scene.props.find(p => p.row === cell.row && p.col === cell.col)
    if (prop) {
      const reward = prop.type === PROP.BOMB ? 16 : prop.type === PROP.REDHEART && scene.blood < HERO_MAX_BLOOD ? (scene.blood === 1 ? 14 : 9) : 3
      consider(cell, cell, reward)
    }
    const plate = scene.devices.find(p => p.row === cell.row && p.col === cell.col)
    if (plate && !plate.risky && !plate.pressed && !plate.firesAt && scene.elapsed >= plate.readyAt) {
      const power = plate.elements.includes('vortex') ? 12 : plate.elements.includes('bolt') ? 10 : 5
      consider(cell, cell, plate.delay ? 4 : power)
    }
    for (const [dc, dr] of directions) {
      const col = cell.col + dc, row = cell.row + dr
      const next = { col, row }
      if (!scene.isBlocked(col, row)) {
        // The bot taps each step as a destination. Walk past a hole using
        // a tap beyond it, just as a player would, to avoid a floor change.
        if (visited.has(key(next))) continue
        visited.add(key(next))
        const risky = !scene.invincibleTime && danger.has(key(next))
        queue.push({ col, row, first: cell.first || (holes.has(key(next)) ? null : next), cost: cell.cost + 0.7 + (risky ? 8 : 0) })
        continue
      }
      const box = scene.getBarrierAt(col, row)
      if (box?.type !== BARRIER.BOX || box.moving) continue
      let length = 0, reward = 0
      for (let c = col + dc, r = row + dr; !scene.isBlocked(c, r); c += dc, r += dr) {
        length++
        const p = { col: c, row: r }
        for (const m of scene.monsters) {
          const d = distance(m, p)
          if (!d) reward += 9
          else if (d === 1) reward += 1
        }
      }
      // Break jammed boxes for items and open routes when no shot is lined up.
      if (!length && scene.props.length < 2) reward = 2.5
      // If the player keeps changing targets, commit to a nearby crate.
      if (!cell.first && holes.has(key(cell)) && key(cell) !== key(start)) continue
      consider(cell, box, idle ? 5 : reward + length * 0.1)
    }
  }
  return tap
}

function run(level, seed, save = normalizeData({ unlockedLevel: level }), explore = false) {
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const storage = {
    loadGameData: () => normalizeData(save),
    saveGameData: data => Object.assign(save, normalizeData(data)),
  }
  const scene = new GameScene({}, { stopBGM() {}, playSound() {} }, storage, () => {})
  scene.show({ level })
  assert.equal(scene.blood, save.blood)
  let ms = 0, nextTap = 0
  let seekUpperFloors = explore && scene.floorCount > 1
  let visits = 0
  while (ms < 120000 * scene.floorCount && ['playing', 'climbing'].includes(scene.state)) {
    if (ms >= nextTap && scene.state === 'playing' && !scene.heroMoving) {
      // During a continuous expedition walk to the top first, then fight back
      // down. If a crate blocks a hole, fight through the normal route.
      const hole = seekUpperFloors && scene.portals.find(p => p.to > scene.floorIndex)
      if (!hole || ms > 9000) seekUpperFloors = false
      const tap = seekUpperFloors ? hole : chooseTap(scene)
      if (tap) {
        const pos = scene.gridToScreen(tap.col, tap.row)
        scene.onTouchEnd(pos.x + TILE_W / 2, pos.y + TILE_H / 2)
      }
      nextTap = ms + 200
    }
    const from = scene.floorIndex
    const entered = scene.nextFloor?.viaPortal
    scene.update(20)
    if (from !== scene.floorIndex && entered) visits++
    ms += 20
    assert.equal(new Set(scene.monsters.map(key)).size, scene.monsters.length, 'enemy stack')
    assert.equal(new Set(scene.barriers.map(key)).size, scene.barriers.length, 'barrier stack')
    for (const m of scene.monsters) {
      if (m.moveElapsed < m.moveDuration) continue
      const obstacle = scene.getBarrierAt(m.col, m.row)
      assert.ok(!obstacle || obstacle.moving, 'enemy inside a stationary obstacle on level ' + level)
    }
  }
  if (scene.state === 'win') {
    assert.equal(save.unlockedLevel, level + 1)
    assert.equal(save.blood, scene.blood)
    if (level > 1) assert.equal(scene.clearedFloors.size, scene.floorCount)
  }
  return { state: scene.state, kills: scene.kills, floor: scene.floorIndex + 1, ms, visits }
}

function journey() {
  const save = normalizeData()
  const starts = [0, 0, 0, 0, 0, 0]
  let retries = 0, transfers = 0
  for (let n = 1; n <= CAMPAIGN_LENGTH + 1; n++) {
    for (let attempt = 0; ; attempt++) {
      assert.ok(attempt < 50, 'stuck at ' + n)
      assert.equal(save.unlockedLevel, n)
      starts[save.blood]++
      const trial = run(n, n * 1000 + attempt, save, true)
      transfers += trial.visits
      if (trial.state === 'win') break
      assert.equal(trial.state, 'lose', 'timeout at ' + n)
      assert.equal(save.blood, 3)
      retries++
    }
  }
  console.log({ cleared: Object.keys(save.levelStars).length, retries, transfers, startsByHeartCount: starts.slice(1) })
}

const args = process.argv.slice(2)
const all = args.includes('--all')
const levels = args.filter(arg => arg !== '--all').map(Number)
if (all) levels.unshift(...Array.from({ length: CAMPAIGN_LENGTH }, (_, i) => i + 1))
if (!levels.length) levels.push(2, 4, 8, 16, 21, 40, 60, 90, 120, 121)
const runs = Number(process.env.RUNS || 5)
assert.ok(Number.isInteger(runs) && runs > 0, 'RUNS must be a positive integer')
const random = Math.random
try {
  if (args.includes('--journey')) return journey()
  const results = levels.map(level => {
    assert.ok(Number.isInteger(level) && level > 0, 'choose a positive level number')
    const trials = Array.from({ length: runs }, (_, i) => run(level, level * 1000 + i))
    const wins = trials.filter(t => t.state === 'win')
    return {
      level, floors: floorCount(level), runs, wins: wins.length,
      clearSeconds: wins.length ? Math.round(wins.reduce((n, t) => n + t.ms, 0) / wins.length / 1000) : '-',
      bestKills: Math.max(...trials.map(t => t.kills)),
      bestFloor: Math.max(...trials.map(t => t.floor)),
      timeouts: trials.filter(t => t.state !== 'win' && t.state !== 'lose').length,
    }
  })
  const shown = all ? results.filter(r => r.wins < runs / 2 || r.timeouts) : results
  if (shown.length) console.table(shown)
  const cleared = results.filter(r => r.wins).length
  const wins = results.reduce((n, r) => n + r.wins, 0)
  const timeouts = results.reduce((n, r) => n + r.timeouts, 0)
  console.log(cleared + '/' + levels.length + ' levels cleared, ' +
    wins + '/' + levels.length * runs + ' wins, ' + timeouts + ' timeouts.')
} finally {
  Math.random = random
}
