const { BARRIER, MONSTER } = require('./config')

// DataStream::RandeMapList: repeated hits turn boxes into stone, then trees.
function generateEndlessLevel(level, random = Math.random) {
  const integer = n => Math.min(n - 1, Math.max(0, Math.floor(random() * n)))
  const progression = 18 - Math.floor((level - 30) / 2)
  const boxCount = progression < 12 ? 15 : progression
  let map
  for (let attempt = 0; attempt < 32; attempt++) {
    map = Array.from({ length: 10 }, () => Array(8).fill(0))
    let boxes = 0
    for (let step = 0; boxes < boxCount && step < 4096; step++) {
      const col = integer(8), row = integer(8) + 1
      if (col === 4 && row === 5) continue
      if (map[row][col] === 0) { map[row][col] = BARRIER.BOX; boxes++ }
      else if (map[row][col] === BARRIER.BOX) { map[row][col] = BARRIER.STONE; boxes-- }
      else if (map[row][col] === BARRIER.STONE && integer(100) > 30) map[row][col] = BARRIER.SMALLTREE
    }
    if (boxes === boxCount && map.flat().includes(BARRIER.STONE) && map.flat().includes(BARRIER.SMALLTREE)) break
    map = null
  }
  // A defective/constant RNG must never hang the game.
  if (!map) {
    map = Array.from({ length: 10 }, () => Array(8).fill(0))
    const cells = []
    for (let row = 1; row < 9; row++) for (let col = 0; col < 8; col++) {
      if (col !== 4 || row !== 5) cells.push({ col, row })
    }
    for (let i = cells.length - 1; i > 0; i--) {
      const j = integer(i + 1); [cells[i], cells[j]] = [cells[j], cells[i]]
    }
    cells.slice(0, boxCount + 2).forEach(({ col, row }, i) => {
      map[row][col] = i < boxCount ? BARRIER.BOX : i === boxCount ? BARRIER.STONE : BARRIER.SMALLTREE
    })
  }
  const count = Math.min(20 + Math.floor((level - 30) / 2), 30)
  const monsters = Array(count).fill(MONSTER.BUG)
  for (let i = 0; i < Math.floor(count / 2); i++) {
    const index = integer(count)
    if (monsters[index] < MONSTER.PURPLE) monsters[index]++
  }
  return { map, monsters }
}

module.exports = { generateEndlessLevel }
