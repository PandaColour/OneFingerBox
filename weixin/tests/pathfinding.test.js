const { test } = require('node:test')
const assert = require('node:assert/strict')
const { AStar } = require('../js/astar')
const { LEVELS } = require('../js/config')
test('pathfinding rejects off-board endpoints and blocked targets', () => {
  assert.equal(AStar.findPath(-1, 0, 3, 3, new Set()), null)
  assert.equal(AStar.findPath(0, 0, 8, 3, new Set()), null)
  assert.equal(AStar.findPath(0, 0, 3, 3, new Set(['3,3'])), null)
})
test('A* paths match BFS shortest distances across all authored maps', () => {
  for (const level of LEVELS) {
    const obs = new Set()
    level.map.forEach((row, r) => row.forEach((value, c) => { if (value) obs.add(c + ',' + r) }))
    const queue = [[4, 5, 0]], distances = new Map([['4,5', 0]])
    for (let i = 0; i < queue.length; i++) {
      const [c, r, d] = queue[i]
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const x = c + dc, y = r + dr, key = x + ',' + y
        if (x < 0 || x > 7 || y < 0 || y > 9 || obs.has(key) || distances.has(key)) continue
        distances.set(key, d + 1); queue.push([x, y, d + 1])
      }
    }
    for (let r = 0; r < 10; r++) for (let c = 0; c < 8; c++) {
      const path = AStar.findPath(4, 5, c, r, obs)
      assert.equal(path ? path.length : undefined, distances.get(c + ',' + r))
      let previous = { col: 4, row: 5 }
      for (const p of path || []) {
        assert.equal(Math.abs(p.col - previous.col) + Math.abs(p.row - previous.row), 1)
        assert.equal(obs.has(p.col + ',' + p.row), false)
        previous = p
      }
    }
  }
})
