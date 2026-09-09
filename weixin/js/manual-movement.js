// Continuous four-way motion in tile units. Art extends above the logical feet;
// collisions use a compact footprint, not the full (overlapping) sprite image.
const { GRID_COLS, GRID_ROWS } = require('./config')
const CLEARANCE = 0.9 // half hero footprint (0.4) + half obstacle tile (0.5)
const EPSILON = 1e-8

function sweep(position, axis, delta, obstacles) {
  const cross = axis === 'x' ? 'y' : 'x'
  const limit = axis === 'x' ? GRID_COLS - 1 : GRID_ROWS - 1
  const from = position[axis]
  let to = Math.max(0, Math.min(limit, from + delta))
  for (const b of obstacles) {
    if (Math.abs(position[cross] - b[cross]) >= CLEARANCE - EPSILON) continue
    const low = b[axis] - CLEARANCE, high = b[axis] + CLEARANCE
    if (delta > 0 && from <= low + EPSILON) to = Math.min(to, Math.max(from, low))
    else if (delta < 0 && from >= high - EPSILON) to = Math.max(to, Math.min(from, high))
    // A sliding box can overlap a stationary hero: permit escape, not deeper entry.
    else if (from > low && from < high && (b[axis] - from) * delta > 0) to = from
  }
  return { ...position, [axis]: to }
}

function moveManual(position, direction, distance, obstacles) {
  const axis = direction[0] ? 'x' : 'y', cross = axis === 'x' ? 'y' : 'x'
  const sign = direction[0] || direction[1]
  const next = sweep(position, axis, sign * distance, obstacles)
  const remaining = Math.max(0, distance - Math.abs(next[axis] - position[axis]))
  if (remaining < EPSILON) return next

  // Only assist a nearly aligned, clear corridor. Never choose another route.
  const offset = Math.round(position[cross]) - position[cross]
  if (Math.abs(offset) < EPSILON || Math.abs(offset) > 0.25) return next
  const aligned = { ...next, [cross]: Math.round(position[cross]) }
  const probe = sweep(aligned, axis, sign * distance, obstacles)
  if (Math.abs(probe[axis] - aligned[axis]) < distance - EPSILON) return next
  return sweep(next, cross, Math.sign(offset) * Math.min(remaining, Math.abs(offset)), obstacles)
}

// Segment versus expanded obstacle rectangles, for a safe manual → A* entry.
function canReachAnchor(position, anchor, obstacles) {
  const delta = { x: anchor.x - position.x, y: anchor.y - position.y }
  for (const b of obstacles) {
    // Legacy sliding boxes may stop on the hero. Allow a segment escaping an
    // initial overlap without first moving closer to that box's center.
    const inside = Math.abs(position.x - b.x) < CLEARANCE && Math.abs(position.y - b.y) < CLEARANCE
    const outsideEnd = Math.abs(anchor.x - b.x) >= CLEARANCE || Math.abs(anchor.y - b.y) >= CLEARANCE
    const outward = (position.x - b.x) * delta.x + (position.y - b.y) * delta.y >= -EPSILON
    if (inside && outsideEnd && outward) continue
    let enter = 0, leave = 1
    for (const axis of ['x', 'y']) {
      const low = b[axis] - CLEARANCE + EPSILON, high = b[axis] + CLEARANCE - EPSILON
      if (Math.abs(delta[axis]) < EPSILON) {
        if (position[axis] < low || position[axis] > high) { leave = -1; break }
      } else {
        const a = (low - position[axis]) / delta[axis], z = (high - position[axis]) / delta[axis]
        enter = Math.max(enter, Math.min(a, z)); leave = Math.min(leave, Math.max(a, z))
      }
    }
    if (enter <= leave) return false
  }
  return true
}

module.exports = { moveManual, canReachAnchor, CLEARANCE }
