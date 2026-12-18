const { BARRIER, MONSTER, GRID_COLS, GRID_ROWS, HERO_START } = require('./config')
const { CAMPAIGN_LENGTH } = require('./campaign')
const { reachableCells } = require('./monster-grid')

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))))
    const temp = items[j]
    items[j] = items[i]
    items[i] = temp
  }
  return items
}

// Reserve a shot straight up from the start and both outer spawn lanes.
// Try each cell once, so a constant random source cannot stall generation.
function generateEndlessLevel(level, random = Math.random) {
  const wave = Math.max(0, level - CAMPAIGN_LENGTH - 1)
  const map = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(0))
  const candidates = []
  for (let row = 1; row < GRID_ROWS - 1; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (col === HERO_START.col && row <= HERO_START.row) continue
      if (row === HERO_START.row && Math.abs(col - HERO_START.col) <= 1) continue
      candidates.push({ col, row })
    }
  }
  map[HERO_START.row - 1][HERO_START.col] = BARRIER.BOX
  const boxCount = 15 - Math.min(3, Math.floor(wave / 6))
  const walls = 5 + Math.min(5, Math.floor(wave / 4))
  const tiles = shuffle([
    ...Array(boxCount - 1).fill(BARRIER.BOX),
    ...Array.from({ length: walls }, (_, i) => i % 2 ? BARRIER.SMALLTREE : BARRIER.STONE),
  ], random)
  let free = GRID_COLS * GRID_ROWS - 1
  for (const { col, row } of shuffle(candidates, random)) {
    map[row][col] = tiles[tiles.length - 1]
    if (reachableCells(map, HERO_START).size === free - 1) {
      tiles.pop()
      free--
      if (!tiles.length) break
    } else {
      map[row][col] = 0
    }
  }

  const count = Math.min(24, 14 + Math.floor(wave / 2))
  const monsters = []
  while (monsters.length < count) monsters.push(...shuffle(Object.values(MONSTER), random))
  return { map, monsters: monsters.slice(0, count) }
}

module.exports = { generateEndlessLevel }
