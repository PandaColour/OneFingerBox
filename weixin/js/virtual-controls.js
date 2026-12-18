const { INK, CREAM, ramp, disc, line, box } = require('./ui-controls')
const JOYSTICK_DEAD_ZONE_RATIO = 0.22
const inCircle = (c, x, y) => Math.hypot(x - c.x, y - c.y) <= c.r + 7

// Keep the entire board, including its bottom lip, above both thumbs. The
// status line lives in the space between the board and the pads.
function layoutControls(width, top, bottom) {
  const available = Math.max(1, bottom - top)
  const pad = Math.min(148, Math.max(102, available * 0.18), available * 0.29)
  const scale = Math.max(0.001, Math.min(width / 640, (available - pad) / 928))
  const slack = available - pad - 928 * scale
  const offsetY = top + slack * 0.63
  const radius = Math.min(59, pad / 2 - 7, width * 0.159)
  const y = bottom - pad / 2 - Math.min(26, slack * 0.24)
  return {
    scale,
    offsetX: (width - 640 * scale) / 2,
    offsetY,
    joystick: { x: width * 0.232, y, r: radius },
    strike: { x: width * 0.768, y, r: radius * 0.82 },
  }
}

function joystickDirection(j, x, y, previous) {
  const dx = x - j.x,
    dy = y - j.y
  if (Math.hypot(dx, dy) <= j.r * JOYSTICK_DEAD_ZONE_RATIO + 1e-6) return null
  const horizontal = dx > 0 ? 'right' : 'left',
    vertical = dy > 0 ? 'down' : 'up'
  // A thumb near the diagonal should not chatter between axes.
  if (previous === horizontal && Math.abs(dx) * 1.2 > Math.abs(dy)) return previous
  if (previous === vertical && Math.abs(dy) * 1.2 > Math.abs(dx)) return previous
  return Math.abs(dx) > Math.abs(dy) ? horizontal : vertical
}

function drawVirtualControls(ctx, layout, direction, striking) {
  const { joystick: j, strike: a } = layout
  ctx.save()
  for (const { x, y, r } of [j, a]) {
    disc(ctx, x, y + 4, r + 5, 'rgba(10,9,29,.45)')
    disc(ctx, x, y, r + 3, INK, '#ffe6a4', 2.5)
    disc(ctx, x, y, r - 1, ramp(ctx, y - r, r * 2, '#243455', '#354871', '#111936'), '#764144', 1.5)
  }
  const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  for (const [dir, [dx, dy]] of Object.entries(dirs)) {
    const x = j.x + dx * j.r * 0.75,
      y = j.y + dy * j.r * 0.75
    const px = -dy * 6,
      py = dx * 6
    line(
      ctx,
      [
        [x - dx * 3 + px, y - dy * 3 + py],
        [x + dx * 3, y + dy * 3],
        [x - dx * 3 - px, y - dy * 3 - py],
      ],
      dir === direction ? '#65fff6' : CREAM,
      3
    )
  }
  const [dx, dy] = dirs[direction] || [0, 0]
  const x = j.x + dx * j.r * 0.27,
    y = j.y + dy * j.r * 0.27,
    r = j.r * 0.49
  disc(ctx, x, y + 3, r + 1, '#134970', INK, 2)
  disc(ctx, x, y - 1, r, ramp(ctx, y - r, 2 * r, '#c9fff7', '#48e6d9', '#2088c8'), CREAM, 2)
  disc(ctx, x - 6, y - 10, 3.5, '#fff')
  const ay = a.y + (striking ? 2 : -2)
  disc(ctx, a.x, a.y + 3, a.r - 4, '#a62a38')
  disc(ctx, a.x, ay, a.r - 5, ramp(ctx, ay - a.r, a.r * 2, '#ffcc84', '#ff6c3f', '#e92445'), CREAM, 2)
  ctx.translate(a.x, ay)
  ctx.scale(a.r / 42, a.r / 42)
  ctx.rotate(-0.16)
  box(ctx, -16, 3, 22, 16, 4, '#ffcd43', INK, 2.5)
  box(ctx, -21, -15, 33, 25, 7, CREAM, INK, 2.5)
  for (let i = -11; i < 7; i += 8)
    line(
      ctx,
      [
        [i, -14],
        [i, -5],
      ],
      INK,
      2.4
    )
  box(ctx, -3, 0, 17, 10, 5, CREAM, INK, 2.5)
  for (let i = -1; i <= 1; i++)
    line(
      ctx,
      [
        [18, -2 + i * 7],
        [25, -2 + i * 12],
      ],
      CREAM,
      3.5
    )
  ctx.restore()
}

module.exports = { JOYSTICK_DEAD_ZONE_RATIO, inCircle, layoutControls, joystickDirection, drawVirtualControls }
