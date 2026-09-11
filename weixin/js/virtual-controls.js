// Window-space controls are independent of the 640x960 world and its Z ordering.
const MODE_SWITCH = { x: 378, y: 6, w: 120, h: 88 }
// Hidden neutral zone: half the previous 0.55 radius; thumb artwork is unchanged.
const JOYSTICK_DEAD_ZONE_RATIO = 0.275
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
const inCircle = (c, x, y) => Math.hypot(x - c.x, y - c.y) <= c.r

function layoutControls(width, top, bottom) {
  const available = Math.max(1, bottom - top)
  const minPadHeight = Math.min(104, available * 0.3), gap = 8
  // Fill width first. Only short screens that cannot fit the board plus usable
  // controls scale down; a hypothetical ad must never reduce the game viewport.
  const scale = Math.max(0.001, Math.min(width / 640, (available - minPadHeight - gap) / 960))
  const padHeight = Math.min(128, Math.max(minPadHeight, available - 960 * scale - gap))
  const adHeight = Math.max(0, Math.min(50, available - 960 * scale - padHeight - gap))
  const padTop = bottom - adHeight - padHeight
  const radius = Math.min(48, padHeight / 2 - 8, width * 0.16)
  return {
    scale, offsetX: (width - 640 * scale) / 2, offsetY: top,
    joystick: { x: width * 0.25, y: padTop + padHeight / 2, r: radius },
    strike: { x: width * 0.77, y: padTop + padHeight / 2, r: radius * 0.82 },
    ad: { top: padTop + padHeight, height: Math.max(0, bottom - padTop - padHeight) },
  }
}

function joystickDirection(j, x, y) {
  const dx = x - j.x, dy = y - j.y, distance = Math.hypot(dx, dy)
  // Include the rim; the tiny tolerance absorbs window-coordinate rounding.
  if (distance <= j.r * JOYSTICK_DEAD_ZONE_RATIO + 1e-6) return null
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath()
}
function disc(ctx, x, y, r, fill, stroke, width = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke() }
}
function line(ctx, points, color, width = 3) {
  ctx.beginPath(); ctx.moveTo(...points[0]); for (const p of points.slice(1)) ctx.lineTo(...p)
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke()
}
function handIcon(ctx, x, y, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 32, size / 32)
  ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(-16, 0)
  ctx.quadraticCurveTo(-16, -5, -12, -3); ctx.lineTo(-6, 3); ctx.lineTo(-6, -14)
  ctx.quadraticCurveTo(-2, -20, 1, -14); ctx.lineTo(1, -3)
  ctx.quadraticCurveTo(5, -7, 8, -3); ctx.quadraticCurveTo(14, -5, 15, 1)
  ctx.lineTo(14, 11); ctx.lineTo(9, 17); ctx.lineTo(-5, 17); ctx.closePath()
  ctx.fillStyle = color; ctx.fill(); ctx.restore()
}
function stickIcon(ctx, x, y, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 32, size / 32)
  line(ctx, [[-13,12],[13,12]], color, 6)
  line(ctx, [[0,10],[0,-5]], color, 5)
  disc(ctx, 0, -10, 7, color); ctx.restore()
}
function lockIcon(ctx, x, y) {
  disc(ctx, x, y, 12, '#56616c', '#f6f4e8', 2)
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(x, y - 3, 4, Math.PI, 0); ctx.stroke()
  ctx.fillStyle = '#fff'; roundRect(ctx, x - 6, y - 3, 12, 10, 2); ctx.fill()
}

function drawModeSwitch(ctx, mode) {
  const active = mode === 'gamepad'
  ctx.save()
  roundRect(ctx, 382, 24, 112, 54, 27); ctx.fillStyle = '#24383d'; ctx.fill()
  ctx.strokeStyle = '#fff4cf'; ctx.lineWidth = 3; ctx.stroke()
  handIcon(ctx, 410, 50, 22, active ? '#a4adb4' : '#fff')
  stickIcon(ctx, 466, 50, 24, active ? '#fff' : '#a4adb4')
  disc(ctx, active ? 466 : 410, 50, 23, active ? '#ef5350' : '#e8e5d7', '#fff9e9', 3)
  if (active) stickIcon(ctx, 466, 50, 25, '#fff9e9')
  else handIcon(ctx, 410, 48, 24, '#47525a')
  ctx.restore()
}

function drawVirtualControls(ctx, layout, theme, enabled, direction, striking) {
  const { joystick: j, strike: a } = layout
  const red = '#ef5350', gray = '#a4adb4', rim = '#fff3d6'
  ctx.save()
  // A light rim remains visible against all four themes, including lava.
  for (const c of [j, a]) {
    disc(ctx, c.x, c.y + 5, c.r + 5, 'rgba(0,0,0,0.22)')
    disc(ctx, c.x, c.y, c.r + 4, theme.panel, rim, 3)
    disc(ctx, c.x, c.y, c.r - 2, enabled ? red : gray)
  }
  for (const [dx, dy] of [[0,-1],[1,0],[0,1],[-1,0]]) {
    const x = j.x + dx * j.r * 0.71, y = j.y + dy * j.r * 0.71
    const px = -dy * 4, py = dx * 4
    line(ctx, [[x - dx*3 + px,y - dy*3 + py],[x + dx*3,y + dy*3],[x - dx*3 - px,y - dy*3 - py]], rim, 2.5)
  }
  const vector = enabled && ({ up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] }[direction]) || [0,0]
  const kx = j.x + vector[0] * j.r * 0.25, ky = j.y + vector[1] * j.r * 0.25
  disc(ctx, kx, ky + 3, j.r * 0.47, enabled ? '#a3313b' : '#6e7882')
  disc(ctx, kx, ky, j.r * 0.47, enabled ? '#ff8171' : '#cbd0d1', rim, 2)
  disc(ctx, kx - 5, ky - 7, 4, 'rgba(255,255,255,0.55)')
  ctx.save(); ctx.translate(a.x, a.y + (striking && enabled ? 3 : 0)); ctx.scale(a.r / 40, a.r / 40)
  // Cartoon glove striking a small burst: no language-dependent text or font glyphs.
  roundRect(ctx, -18, -13, 29, 26, 7); ctx.fillStyle = rim; ctx.fill()
  roundRect(ctx, -12, 6, 17, 13, 4); ctx.fill()
  line(ctx, [[-10,-9],[-10,-1]], enabled ? '#bd3e40' : '#77838d', 2)
  line(ctx, [[-3,-9],[-3,-1]], enabled ? '#bd3e40' : '#77838d', 2)
  line(ctx, [[17,-10],[23,-16]], rim, 3); line(ctx, [[19,0],[27,0]], rim, 3); line(ctx, [[16,9],[23,14]], rim, 3)
  ctx.restore()
  if (!enabled) { lockIcon(ctx, j.x + j.r * 0.73, j.y + j.r * 0.72); lockIcon(ctx, a.x + a.r * 0.72, a.y + a.r * 0.72) }
  ctx.restore()
}

module.exports = { MODE_SWITCH, inRect, inCircle, layoutControls, joystickDirection, drawModeSwitch, drawVirtualControls }
