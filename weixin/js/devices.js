// Floor switches, timed gear and encounter rewards all use the active floor's
// simulation clock. Leaving a floor preserves its armed switches and charges.
const { GAME_MODE, PROP, TILE_W, TILE_H } = require('./config')
const { AStar } = require('./astar')
const { reachableCells } = require('./monster-grid')

const INTERVAL = 15000
const WINDOW = 10000
const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const GEAR = [PROP.REDHEART, PROP.SHOES, PROP.CHERRY, PROP.BOMB]

function plate(elements, rule = {}) {
  return { elements, once: false, risky: false, delay: 0, ...rule }
}

function gear(rule = {}) {
  return { prop: 'random', lifetime: WINDOW, ...rule }
}

// Keep the first encounters legible. Each property is independent: a plate
// can drop on a kill, have a short activation window and cast several spells.
function plan(level, floor) {
  switch (level) {
    case 1: case 2: return []
    case 3: return [plate(['fire'])]
    case 4: return floor === 1 ? [plate(['supply'], { once: true })] : []
    case 5: return [plate(['bolt'])]
    case 6: return [plate(['vortex'])]
    case 7: return [plate(['fire']), gear({ boxes: 2 })]
    case 8: return floor === 0 ? [plate(['bolt'], { once: true, kills: 2 })] : [plate(['vortex'])]
    case 9: return [plate(['supply'], { once: true, lifetime: WINDOW })]
    case 10: return [plate(['bolt'], { delay: INTERVAL })]
    case 11: return [plate(['bolt'], { risky: true })]
    case 12: return floor === 0 ? [plate(['fire', 'vortex'], { once: true })] : [plate(['supply'])]
    case 13: return [plate(['vortex'], { boxes: 2 })]
    case 14: return [plate(['fire', 'bolt'], { kills: 2, lifetime: WINDOW, once: true })]
    case 15: return [plate(['bolt', 'supply'])]
    case 16:
      if (floor === 0) return [plate(['fire', 'supply'])]
      if (floor === 1) return [plate(['vortex', 'bolt'], { delay: INTERVAL })]
      return [plate(['fire', 'vortex', 'bolt'], { once: true })]
    case 120:
      if (floor === 0) return [plate(['fire', 'supply']), plate(['vortex'], { kills: 3, once: true })]
      if (floor === 1) return [plate(['bolt'], { risky: true }), gear({ boxes: 2 })]
      return [plate(['fire', 'vortex', 'bolt'], { once: true }), gear()]
  }

  // Rotate independently of the eight-stage world cycle, including endless.
  const variants = [
    [plate(['fire']), gear({ kills: 3 })],
    [plate(['vortex'], { once: true }), plate(['supply'], { boxes: 2 })],
    [plate(['bolt', 'supply'], { delay: INTERVAL, lifetime: WINDOW, once: true })],
    [gear({ boxes: 2 }), plate(['fire', 'bolt'], { kills: 2, once: true })],
    [plate(['bolt'], { risky: true }), gear({ kills: 3 })],
    [plate(['vortex', 'supply'], { lifetime: WINDOW, once: true })],
    [plate(['fire'], { delay: INTERVAL }), plate(['bolt'], { boxes: 2, once: true })],
    [plate(['supply']), plate(['vortex'], { kills: 3, lifetime: WINDOW, once: true })],
    [plate(['fire', 'vortex'], { once: true }), gear({ boxes: 3 })],
    [plate(['bolt', 'vortex'], { risky: true, once: true }), gear({ kills: 2 })],
    [plate(['bolt']), plate(['fire', 'supply'], { lifetime: WINDOW, boxes: 2, once: true })],
    [plate(['vortex'], { delay: INTERVAL }), gear({ kills: 2 })],
    [plate(['fire', 'bolt', 'vortex'], { kills: 3, lifetime: WINDOW, once: true })],
  ]
  const rules = variants[(level - 17 + floor * 5) % variants.length]
  if (floor === 0 && [53, 61, 66, 101].includes(level)) rules.push(gear({ prop: PROP.REDHEART, lifetime: 0 }))
  return rules
}

function setupDevices(s) {
  s.devices = []
  s.deviceEffects = []
  s.pendingDrops = []
  if (s.gameMode !== GAME_MODE.NORMAL) return
  s.pendingDrops = s.route ? plan(s.route[s.floorIndex], 0) : plan(s.levelNum, s.floorIndex)
  dropReady(s)
}

function pick(s, options) {
  return options[Math.floor(s.random() * options.length)]
}

// Both the placement preference and damage use the same unobstructed lanes.
function fireCells(s, center) {
  const cells = [{ col: center.col, row: center.row, dc: 0, dr: 0 }]
  for (const [dc, dr] of DIRECTIONS) {
    let col = center.col + dc, row = center.row + dr
    while (!s.isBlocked(col, row)) {
      cells.push({ col, row, dc, dr })
      col += dc
      row += dr
    }
  }
  return cells
}

function dropCell(s, rule) {
  // A joystick user shouldn't need to pass through another floor to reach loot.
  const grid = s.grid.map(row => row.slice())
  for (const p of s.portals) grid[p.row][p.col] = -1
  const reachable = reachableCells(grid, s.hero)
  // A tap to explore a floor should not spend a one-shot switch, trigger a
  // dangerous spell or pick up a bomb on the direct path to a hole.
  if (s.elapsed === 0 && s.portals.length) {
    const obstacles = s.getObstacles()
    for (const from of [s.hero, ...s.portals]) for (const to of s.portals) {
      const path = AStar.findPath(from.col, from.row, to.col, to.row, obstacles)
      for (const p of path || []) reachable.delete(p.col + ',' + p.row)
    }
  }
  const candidates = []
  for (const cell of s.emptyCells()) {
    if (!reachable.has(cell.col + ',' + cell.row)) continue
    const distance = Math.abs(cell.col - s.hero.col) + Math.abs(cell.row - s.hero.row)
    // Prefer a short walk, avoiding the immediate path for risky plates.
    let score = -Math.abs(distance - (rule.risky ? 4 : 2))
    if (rule.elements?.includes('fire')) {
      const lanes = fireCells(s, cell)
      score += lanes.length * 0.6
      if (lanes.some(p => s.getMonsterAt(p.col, p.row))) score += 4
    }
    candidates.push({ cell, score })
  }
  candidates.sort((a, b) => b.score - a.score)
  if (!candidates.length) return
  // Make the first fire switch demonstrate a real hit on an opening tap.
  if (s.levelNum === 3) return candidates[0].cell
  return pick(s, candidates.slice(0, 3)).cell
}

function dropReady(s) {
  for (let i = s.pendingDrops.length - 1; i >= 0; i--) {
    const rule = s.pendingDrops[i]
    if (s.kills < (rule.kills || 0) || s.boxDestroyCount < (rule.boxes || 0) || s.elapsed < (rule.retryAt || 0)) continue
    const cell = dropCell(s, rule)
    if (!cell) {
      // Don't spend the reward or run its expiry clock on a crowded board.
      rule.retryAt = s.elapsed + 250
      continue
    }
    s.pendingDrops.splice(i, 1)
    const placed = { ...cell, bornAt: s.elapsed, expiresAt: rule.lifetime ? s.elapsed + rule.lifetime : 0 }
    if (rule.prop) {
      const type = rule.prop === 'random' ? pick(s, GEAR) : rule.prop
      const { x, y } = s.gridToScreen(cell.col, cell.row)
      s.addWorldEntity('props', { ...placed, type, animX: x, animY: y, supply: true })
    } else {
      s.devices.push({ ...rule, ...placed, readyAt: 0, firesAt: 0, pressed: false })
    }
    if (s.elapsed > 0) {
      s.burst('item', cell)
      s.hint = { text: rule.prop ? '补给已落下，快去捡！' : '新机关已落下！', until: s.elapsed + 1800 }
    }
  }
}

function feet(s, actor) {
  return s.screenToGrid(actor.animX + TILE_W / 2, actor.animY + TILE_H / 2)
}

function cast(s, d) {
  s.audio.playSound(d.elements.includes('supply') && d.elements.length === 1 ? 'yahoo' : 'boom')
  for (const kind of d.elements) {
    if (kind === 'supply') {
      s.pendingDrops.push(gear())
      continue
    }
    const effect = { kind, start: s.elapsed, duration: 1200, risky: d.risky }
    if (kind === 'fire') {
      for (const cell of fireCells(s, d)) s.deviceEffects.push({ ...effect, ...cell })
      continue
    }
    // Risky plates draw from both sides, once per targeted spell. Never hit
    // the player by default just because a wave happens to be between spawns.
    const pool = d.risky && s.monsters.length ? [...s.monsters, s.hero] : s.monsters
    const target = pool.length ? pick(s, pool) : null
    const center = target ? feet(s, target) : { col: d.col, row: d.row }
    if (kind === 'bolt') {
      s.deviceEffects.push({ ...effect, ...center, duration: 550 })
      if (target === s.hero) s.heroHurt()
      else if (target) s.killMonster(target, true)
      if (s.state !== 'playing') return
    } else {
      s.deviceEffects.push({ ...effect, ...center, hitHero: target === s.hero })
    }
  }
}

function damageZone(s, effect) {
  const { col, row, kind } = effect
  const { x, y } = s.gridToScreen(col, row)
  function inside(actor) {
    const dx = (actor.animX - x) / TILE_W, dy = (actor.animY - y) / TILE_H
    return kind === 'fire' ? Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5 : dx * dx + dy * dy <= 1.25 ** 2
  }
  for (let i = s.monsters.length - 1; i >= 0; i--) {
    if (inside(s.monsters[i])) s.killMonster(s.monsters[i], true)
  }
  if (effect.hitHero && inside(s.hero)) {
    effect.hitHero = false
    s.heroHurt()
  }
}

function updateDevices(s) {
  if (s.gameMode !== GAME_MODE.NORMAL || s.state !== 'playing') return
  const now = s.elapsed
  const cleared = s.clearedFloors.has(s.floorIndex)
  for (let i = s.props.length - 1; i >= 0; i--) {
    const p = s.props[i]
    if (p.expiresAt && now >= p.expiresAt) {
      s.props.splice(i, 1)
      s.hint = { text: '补给已过期', until: now + 1300 }
    }
  }

  const hero = s.devices.length && feet(s, s.hero)
  for (let i = s.devices.length - 1; i >= 0; i--) {
    const d = s.devices[i]
    // A cleared room keeps unused or armed plates. Remove spent ones rather
    // than allowing an empty daily floor to farm supply points forever.
    if (cleared) {
      if (d.readyAt && !d.firesAt) {
        s.devices.splice(i, 1)
        continue
      }
      d.once = true
    }
    if (d.expiresAt && now >= d.expiresAt) {
      s.devices.splice(i, 1)
      s.hint = { text: '机关已失效', until: now + 1300 }
      continue
    }
    const pressed = hero.col === d.col && hero.row === d.row
    const entered = pressed && !d.pressed
    d.pressed = pressed
    if (d.firesAt) {
      if (now < d.firesAt) continue
      d.firesAt = 0
    } else {
      if (!entered || now < d.readyAt) continue
      // Expiry applies to stepping on the plate, not a spell already armed.
      d.expiresAt = 0
      if (d.delay) {
        d.firesAt = now + d.delay
        s.audio.playSound('box')
        s.hint = { text: '机关启动，15 秒后生效', until: now + 1600 }
        continue
      }
    }
    cast(s, d)
    if (d.once) {
      s.devices.splice(i, 1)
      s.hint = { text: '一次性机关已用完', until: now + 1300 }
    } else d.readyAt = now + INTERVAL
    if (d.risky) {
      s.hint = { text: d.once ? '敌我随机，机关已用完' : '危险机关，敌我随机', until: now + 1500 }
    }
    if (s.state !== 'playing') return
  }

  for (let i = s.deviceEffects.length - 1; i >= 0; i--) {
    const effect = s.deviceEffects[i]
    if (now >= effect.start + effect.duration) s.deviceEffects.splice(i, 1)
    else if (effect.kind !== 'bolt') damageZone(s, effect)
    if (s.state !== 'playing') return
  }
  dropReady(s)
}

module.exports = { setupDevices, updateDevices }
