const { GRID_COLS, GRID_ROWS } = require('./config')

const DIRECTIONS = [[0, 1], [1, 0], [0, -1], [-1, 0]]

// A single flood fill is enough to test every possible firing position.
function reachableCells(grid, start) {
  const queue = [start]
  const reached = new Set([start.col + ',' + start.row])
  for (let i = 0; i < queue.length; i++) {
    for (const [dc, dr] of DIRECTIONS) {
      const col = queue[i].col + dc, row = queue[i].row + dr
      if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS || grid[row][col]) continue
      const key = col + ',' + row
      if (reached.has(key)) continue
      reached.add(key)
      queue.push({ col, row })
    }
  }
  return reached
}

function canLaunch(grid, { col, row }, reached) {
  return DIRECTIONS.some(([dc, dr]) =>
    reached.has((col - dc) + ',' + (row - dr)) && grid[row + dr]?.[col + dc] === 0)
}

module.exports = { reachableCells, canLaunch }
