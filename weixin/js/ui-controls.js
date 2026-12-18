// All measurements are in design units, except for the independent thumb pads.
const INK = '#41233a'
const CREAM = '#fff9d9'
const PAUSE = { x: 533, y: 0, w: 105, h: 104 }
const PRIMARY = { x: 248, y: 652, w: 322, h: 108 }
const REPLAY = { x: 156, y: 662, w: 86, h: 92 }
const HOME = { x: 58, y: 662, w: 86, h: 92 }
const contains = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h

function paint(ctx, fill, stroke, lineWidth = 3) {
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.lineWidth = lineWidth
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}
function ramp(ctx, y, h, ...colors) {
  const gradient = ctx.createLinearGradient?.(0, y, 0, y + h)
  if (!gradient) return colors[0]
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  return gradient
}
function box(ctx, x, y, w, h, r, ...style) {
  r = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
  paint(ctx, ...style)
}
function disc(ctx, x, y, r, ...style) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  paint(ctx, ...style)
}
function line(ctx, pts, stroke, width = 3, fill) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(...pts[0])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i])
  if (fill) ctx.closePath()
  paint(ctx, fill, stroke, width)
}
function label(ctx, text, x, y, size, color = CREAM, stroke, width = 5) {
  ctx.font = 'bold ' + size + 'px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  if (stroke) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.strokeText(String(text), x, y)
  }
  ctx.fillStyle = color
  ctx.fillText(String(text), x, y)
}
function star(ctx, x, y, r, on = true) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      s = i % 2 === 0 ? r : r * 0.57
    pts.push([x + Math.sin(a) * s, y - Math.cos(a) * s])
  }
  line(
    ctx,
    pts,
    on ? '#903d1e' : '#ad8a71',
    r * 0.11,
    on ? ramp(ctx, y - r, r * 2, '#fff8a1', '#ffce1e', '#ff8c1b') : '#cfb090'
  )
  if (on)
    line(
      ctx,
      [
        [x - 0.52 * r, y - 0.18 * r],
        [x - 0.22 * r, y - 0.23 * r],
        [x, y - 0.64 * r],
      ],
      '#fffde3',
      r * 0.12
    )
}
function flash(ctx, x, y, r, color = '#fff') {
  const pts = []
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      s = i % 2 === 0 ? r : r * 0.32
    pts.push([x + Math.sin(a) * s * 0.76, y - Math.cos(a) * s])
  }
  line(ctx, pts, null, 0, color)
}
const paints = {
  gold: ['#fff991', '#ffce2d', '#ff9423', '#bf4e1f', '#803416'],
  teal: ['#90fff0', '#30d5c7', '#12a7ba', '#08608d', '#124168'],
  cream: ['#fffffd', '#fff4ce', '#ffda8f', '#cf8336', '#713422'],
  red: ['#ffb896', '#ff6e52', '#ef3b42', '#ae2141', '#761637'],
}
function button(ctx, rect, text, style = 'gold', size = 38, pressed = false) {
  const { x, w, h } = rect,
    y = rect.y + (pressed ? 6 : 0),
    radius = Math.min(44, h / 2)
  const [top, mid, end, bottom, stroke] = paints[style]
  box(ctx, x, y + 9, w, h - 4, radius, 'rgba(18,13,41,.32)')
  box(ctx, x, y, w, h, radius, bottom, INK, 6)
  box(ctx, x + 2, y + 2, w - 4, h - 12, radius - 2, ramp(ctx, y, h - 12, top, mid, end), stroke, 3)
  box(ctx, x + 6, y + 5, w - 12, h - 19, radius - 6, null, 'rgba(255,255,255,.71)', 3)
  line(
    ctx,
    [
      [x + radius * 0.78, y + 11],
      [x + radius + 19, y + 10],
    ],
    '#fff8e8',
    5
  )
  if (text)
    label(
      ctx,
      text,
      x + w / 2,
      y + h / 2 - 2,
      size,
      style === 'gold' || style === 'cream' ? stroke : '#fff',
      style === 'gold' ? '#fff098' : style === 'cream' ? null : stroke,
      3
    )
}
function icon(ctx, type, x, y, r, color = INK) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r / 20, r / 20)
  const path = (pts, w = 5, fill) => line(ctx, pts, color, w, fill)
  if (type === 'pause') {
    for (const i of [-12, 4]) box(ctx, i, -15, 8, 30, 3, color)
  } else if (type === 'home') {
    path([
      [-18, -1],
      [0, -16],
      [18, -1],
    ])
    path(
      [
        [-13, -1],
        [-13, 14],
        [-4, 14],
        [-4, 5],
        [4, 5],
        [4, 14],
        [13, 14],
        [13, -1],
        [0, -11],
      ],
      2,
      color
    )
  } else if (type === 'gear') {
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4)
      box(ctx, -3, -20, 6, 9, 2, color)
    }
    disc(ctx, 0, 0, 12, null, color, 8)
  } else if (type === 'book') {
    for (let i = 0; i < 2; i++) {
      ctx.scale(-1, 1)
      path(
        [
          [0, 15],
          [0, -12],
          [9, -15],
          [17, -15],
          [17, 12],
          [9, 12],
          [0, 15],
        ],
        3
      )
      path(
        [
          [6, -6],
          [12, -7],
        ],
        2.8
      )
    }
  } else if (type === 'retry') {
    ctx.beginPath()
    ctx.arc(0, 0, 14, -1.9, 3.2)
    ctx.strokeStyle = color
    ctx.lineWidth = 5
    ctx.stroke()
    path(
      [
        [0, -20],
        [-8, -13],
        [0, -6],
      ],
      4
    )
  } else if (type === 'close') {
    path([
      [-11, -11],
      [11, 11],
    ])
    path([
      [-11, 11],
      [11, -11],
    ])
  } else if (type === 'arrow') {
    path(
      [
        [-6, -11],
        [6, 0],
        [-6, 11],
      ],
      7
    )
  }
  ctx.restore()
}
function panel(ctx, x, y, w, h) {
  box(ctx, x, y + 12, w, h, 45, 'rgba(12,9,27,.38)')
  box(ctx, x, y, w, h, 45, '#d27b3e', INK, 7)
  box(ctx, x + 5, y + 4, w - 10, h - 16, 40, ramp(ctx, y, h, '#fffcde', '#ffe9ba'), '#8c432c', 4)
  box(ctx, x + 13, y + 12, w - 26, h - 32, 33, null, '#e7aa61', 3)
}
module.exports = {
  INK,
  CREAM,
  PAUSE,
  PRIMARY,
  REPLAY,
  HOME,
  contains,
  box,
  ramp,
  disc,
  line,
  label,
  star,
  flash,
  button,
  icon,
  panel,
}
