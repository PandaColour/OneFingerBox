const { GRID_COLS, GRID_ROWS, HERO_START } = require('./config')
const { reachableCells } = require('./monster-grid')

// Only the active room runs. Keep live references (e.g. a charging monster's
// specific crate, and the daily RNG closure) rather than cloning entity graphs.
const ROOM_FIELDS = [
  'grid', 'barriers', 'monsters', 'props', 'drawSequence', 'anims',
  'monsterQueue', 'monsterSpawnIndex', 'monsterSpawnTimer', 'supplyTimer',
  'propIndexes', 'random', 'elapsed', 'effects', 'floatScores',
  'portals', 'devices', 'deviceEffects', 'pendingDrops', 'hint',
]

function freezeFloor(scene) {
  const room = {}
  for (const name of ROOM_FIELDS) room[name] = scene[name]
  return room
}

function portalsFor(grid, index, count) {
  if (count < 2) return []
  // A short walk from spawn, preferably in a wide aisle. A pair on the
  // middle floor should leave the player room to walk between the openings.
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  const seen = new Set([HERO_START.row * GRID_COLS + HERO_START.col])
  const queue = [{ ...HERO_START, steps: 0 }]
  const choices = []
  for (const cell of queue) {
    let exits = 0
    for (const [dx, dy] of directions) {
      const col = cell.col + dx, row = cell.row + dy
      if (grid[row]?.[col] !== 0) continue
      exits++
      const key = row * GRID_COLS + col
      if (seen.has(key)) continue
      seen.add(key)
      queue.push({ col, row, steps: cell.steps + 1 })
    }
    if (cell.steps < 2 || cell.row === 0 || cell.row === GRID_ROWS - 1) continue
    choices.push({ ...cell, exits })
  }
  const result = []
  const walkable = grid.map(row => row.slice())
  for (const to of [index - 1, index + 1]) {
    if (to < 0 || to >= count) continue
    const up = to > index
    for (const p of choices) {
      const other = result[0]
      const gap = other ? Math.abs(p.col - other.col) + Math.abs(p.row - other.row) : 4
      p.cost = Math.abs(p.steps - 3) * 4 - p.exits * 2 + (up ? p.row : -p.row) +
        (p.col === 0 || p.col === GRID_COLS - 1 ? 4 : 0) + Math.max(0, 4 - gap) * 6
    }
    choices.sort((a, b) => a.cost - b.cost)
    // Check that treating holes as walls would still leave all other tiles
    // connected. This keeps even joystick-only routes usable.
    const best = choices.find(({ col, row }) => {
      walkable[row][col] = 1
      const ok = reachableCells(walkable, HERO_START).size === seen.size - result.length - 1
      walkable[row][col] = 0
      return ok
    }) || choices[0]
    const { col, row } = best
    choices.splice(choices.indexOf(best), 1)
    walkable[row][col] = 1
    result.push({ col, row, to })
  }
  return result
}

// When a player skips ahead, clear the closest unfinished floor next.
function nextUncleared(index, count, cleared) {
  for (let distance = 1; distance < count; distance++) {
    for (const i of [index + distance, index - distance]) {
      if (i >= 0 && i < count && !cleared.has(i)) return i
    }
  }
  return -1
}

module.exports = { freezeFloor, portalsFor, nextUncleared }
