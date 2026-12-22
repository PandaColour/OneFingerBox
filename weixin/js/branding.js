const { disc, ramp } = require('./ui-controls')

const GAME_NAME = '冒险仓库'
const GAME_DESCRIPTION = '与小猫信使一起推箱击退怪物，闯过森林、花园、冰雪与熔岩中的 120 关。'
const SHARE_TITLE = GAME_NAME + '：用箱子击退怪物！'

// The square asset stays full bleed. Apply a circular mask only on the canvas.
function drawAvatar(ctx, image, x, y, r) {
  if (!image) return
  ctx.save()
  const gold = ramp(ctx, y - r, r * 2, '#fff7bd', '#ffbc30', '#dd801b')
  disc(ctx, x, y + 2, r + 5, gold, '#713416', 4)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.clip()
  ctx.drawImage(image, x - r, y - r, r * 2, r * 2)
  ctx.restore()
}

module.exports = { GAME_NAME, GAME_DESCRIPTION, SHARE_TITLE, drawAvatar }
