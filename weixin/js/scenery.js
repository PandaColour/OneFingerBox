const { flash, disc, box, line, ramp } = require('./ui-controls')

// Environment art extends beneath the safe area. The playfield remains square
// to the camera regardless of how much of the sky is visible.
function backdrop(ctx, images, view, theme) {
  const { x, y, w, h } = view
  const img = images?.[theme ? theme.id : 'valley']
  if (!img) {
    ctx.fillStyle = theme?.panel || '#135276'
    ctx.fillRect(x, y, w, h)
    return
  }
  if (!theme) {
    ctx.drawImage(img, 0, 0, 1280, 1760, x, y, w, 570 - y + 1)
    ctx.drawImage(img, 0, 1760, 1280, 1120, x, 570, w, h + y - 570)
    return
  }
  ctx.drawImage(img, 0, 0, 1280, 518, x, y, w, 145 - y)
  ctx.drawImage(img, 0, 522, 1280, 798, x, 815, w, h + y - 815)
  // On a tablet the side margins reveal a continuous bank.
  if (x < 0) {
    ctx.drawImage(img, 0, 490, 1280, 24, x, 144, w, 673)
    ctx.fillStyle = ramp(ctx, 144, 673, 'rgba(18,24,60,0)', theme.panel, theme.panel)
    ctx.fillRect(x, 144, w, 673)
  }
}

function atmosphere(ctx, v, theme, time) {
  const t = theme?.row || 0,
    span = v.h + 60
  for (let i = 0; i < 32; i++) {
    const seed = i * 9949.41
    const y = v.y - 30 + ((seed + time * (t === 2 ? 0.05 : 0.034)) % span)
    const cy = t === 3 ? v.y + v.h - (y - v.y) : y
    if (theme && cy > 118 && cy < 840) continue
    const x = v.x + ((i * 153.39) % v.w) + Math.sin(seed + time * 0.001) * 17
    const size = 2 + ((i * 47) % 5)
    ctx.globalAlpha = 0.65 + 0.28 * Math.sin(time * 0.004 + i)
    if (t === 1) {
      ctx.save()
      ctx.translate(x, cy)
      ctx.rotate(time * 0.002 + i)
      box(ctx, -size, -size / 2, size * 2, size, 4, '#ffbdce')
      ctx.restore()
    } else if (t === 0 || (i % 3 === 0 && t === 2)) flash(ctx, x, cy, size + 2, t ? '#fff' : '#fffbae')
    else disc(ctx, x, cy, size * 0.62, t === 2 ? '#fff' : '#ffdb54')
  }
  ctx.globalAlpha = 1
}

function sprite(ctx, atlas, row, index, x, y, w, h, ground = false) {
  if (!atlas) return
  ctx.drawImage(atlas, index * 184, (row * 2 + (ground ? 0 : 1)) * 184, 180, 180, x, y, w, h)
}

function board(ctx, s) {
  const theme = s.theme,
    atlas = s.rm.images?.landscape
  box(ctx, 0, 119, 640, 728, 19, theme.edge, '#23182d', 4)
  box(ctx, 2, 115, 636, 722, 15, theme.trim, theme.edge, 4)
  box(ctx, 9, 123, 622, 706, 10, theme.edge)
  const seed = s.levelNum * 139 + s.floorIndex * 157
  for (let r = 0; r < 10; r++)
    for (let c = 0; c < 8; c++) {
      // Deterministic placement avoids pools of identical decoration. Restrict
      // lava veins to the outer tiles so that attack markers remain legible.
      let k = (((seed + 57 * r + 11 * c + 29 * r * c) % 23) % 4) * 2 + ((c + r + s.floorIndex) & 1)
      if (theme.row === 3 && c > 0 && c < 7 && r > 0 && r < 9) k %= 4
      sprite(ctx, atlas, theme.row, k, 12 + c * 77, 126 + r * 70, 77.45, 70.45, true)
    }
  for (const x of [7, 633]) for (const y of [122, 831]) disc(ctx, x, y, 4, '#fff3af', theme.edge, 2)
  for (let i = 0; i < 8; i++)
    line(
      ctx,
      [
        [26 + i * 77, 839],
        [66 + i * 77, 839],
      ],
      theme.trim,
      3
    )
}
// Reuse one phone-resolution surface for the static 80 tiles. Draw directly
// when an offscreen Canvas isn't available or while showing a second floor.
function ground(ctx, s) {
  const cache = s.groundCache
  if (!cache) return board(ctx, s)
  const id = [s.theme.row, s.levelNum, s.floorIndex, cache.canvas.width].join('/')
  const { canvas, pen } = cache
  if (id !== cache.id) {
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.save()
    pen.scale(canvas.width / 640, canvas.height / 740)
    pen.translate(0, -110)
    board(pen, s)
    pen.restore()
    cache.id = id
  }
  ctx.drawImage(canvas, 0, 110, 640, 740)
}

module.exports = { backdrop, atmosphere, sprite, board, ground }
