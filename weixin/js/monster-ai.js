const { GRID_COLS, GRID_ROWS, MONSTER } = require('./config')
const { AStar } = require('./astar')

// Milliseconds per tile. A normal step is always slower than the hero.
const PACE = {
  [MONSTER.BUG]: 1120, [MONSTER.RED]: 850, [MONSTER.PURPLE]: 680,
  [MONSTER.WOLF]: 960, [MONSTER.BEE]: 625, [MONSTER.SHADOW]: 900,
}
const DIRECTIONS = [[0, 1], [1, 0], [0, -1], [-1, 0]]
const SPAWN_COLUMNS = [0, 3, 7, 1, 6, 4, 2, 5]

function canRush(type) {
  return type === MONSTER.WOLF || type === MONSTER.SHADOW
}

// A step claims both ends until the feet have actually reached the next tile.
// This also prevents head-on swaps, spawns and cherry boxes through a sprite.
function reserveMonsterCells(occupied, monsters, except) {
  for (const m of monsters) {
    if (m === except) continue
    occupied.add(m.col + ',' + m.row)
    if (m.moveElapsed < m.moveDuration) occupied.add(m.fromCol + ',' + m.fromRow)
  }
}

function spawnCell(occupied, hero) {
  // If the player has pushed crates over the entrances, allow reinforcements
  // from the opposite edge. Never erase an obstacle to make room.
  for (const row of [0, GRID_ROWS - 1]) {
    for (const col of SPAWN_COLUMNS) {
      if (Math.abs(hero.col - col) + Math.abs(hero.row - row) < 4) continue
      if (!occupied.has(col + ',' + row)) return { col, row }
    }
  }
  return null
}

function free(col, row, occupied) {
  return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS && !occupied.has(col + ',' + row)
}

function predictTarget(hero, next, occupied) {
  if (!next) return hero
  const dc = Math.sign(next.col - hero.col), dr = Math.sign(next.row - hero.row)
  const col = hero.col + dc, row = hero.row + dr
  return Math.abs(dc) + Math.abs(dr) === 1 && free(col, row, occupied) ? { col, row } : hero
}

function planRush(m, target, occupied) {
  const dx = target.col - m.col, dy = target.row - m.row
  const distance = Math.abs(dx) + Math.abs(dy)
  const limit = m.type === MONSTER.WOLF ? 4 : 2
  if (dx && dy || !distance || distance > limit) return null
  const dc = Math.sign(dx), dr = Math.sign(dy)
  let steps = 0
  // Wolf overruns the target, shadow stops at the intercepted tile.
  const end = m.type === MONSTER.WOLF ? limit : distance
  while (steps < end && free(m.col + dc * (steps + 1), m.row + dr * (steps + 1), occupied)) steps++
  return steps >= distance ? { dc, dr, steps } : null
}

function chooseStep(m, hero, next, occupied, random = Math.random) {
  const shadow = m.type === MONSTER.SHADOW
  const target = shadow ? predictTarget(hero, next, occupied) : hero
  const distance = Math.abs(m.col - target.col) + Math.abs(m.row - target.row)
  const options = DIRECTIONS.map(([dc, dr]) => ({ col: m.col + dc, row: m.row + dr, dc, dr }))
    .filter(p => free(p.col, p.row, occupied))
  if (!options.length) return null

  if (canRush(m.type) && !m.cooldown) {
    const intent = planRush(m, target, occupied)
    if (intent) return { intent, warnTime: shadow ? 760 : 950 }
  }
  const forward = options.find(p => p.dc === m.dc && p.dr === m.dr)
  const turns = options.filter(p => p.dc !== -m.dc || p.dr !== -m.dr)
  const roaming = turns.length ? turns : options
  const pick = cells => cells[Math.floor(random() * cells.length)]
  switch (m.type) {
    case MONSTER.BEE:
      // Hold a lane until a wall or another enemy forces a turn.
      return forward || pick(roaming)
    case MONSTER.PURPLE: {
      // Alternating the preferred axis gives the bat its zigzag approach.
      const toward = options.filter(p => Math.abs(p.col - target.col) + Math.abs(p.row - target.row) < distance)
      return toward.find(p => !!p.dc !== !!m.dc) || toward[0] || pick(roaming)
    }
    case MONSTER.BUG:
      if (distance > 2) return forward && random() < 0.55 ? forward : pick(roaming)
      break
  }

  // Replan at every junction so a newly pushed box can cut off pursuit.
  const path = AStar.findPath(m.col, m.row, target.col, target.row, occupied)
  return path?.[0] || pick(roaming)
}

module.exports = { PACE, canRush, reserveMonsterCells, spawnCell, chooseStep }
