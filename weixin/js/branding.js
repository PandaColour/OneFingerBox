const { label, ramp, flash } = require('./ui-controls')
const GAME_NAME = '冒险仓库'
const GAME_DESCRIPTION = '与小猫信使一起推箱击退怪物，闯过森林、花园、冰雪与熔岩中的 120 关。'
const SHARE_TITLE = GAME_NAME + '：用箱子击退怪物！'

function drawGameTitle(ctx, x, y) {
  ctx.save()
  ctx.translate(x, y)
  // Arched two-tone lettering. Paint the shared outside keyline first.
  for (let pass = 0; pass < 3; pass++) {
    Array.from(GAME_NAME).forEach((char, i) => {
      ctx.save()
      ctx.translate((i - 1.5) * 128, Math.abs(i - 1.5) * 17 - 11)
      ctx.rotate((i - 1.5) * 0.083)
      const ink = '#452239'
      if (pass === 0) label(ctx, char, 0, 12, 131, ink, ink, 34)
      else if (pass === 1) label(ctx, char, 0, 0, 131, '#a14c25', ink, 30)
      else {
        label(ctx, char, 0, 3, 131, '#d97d28', '#fffddf', 17)
        label(ctx, char, 0, -2, 131, ramp(ctx, -54, 112, '#ffffea', '#fff899', '#ffb221'), '#984017', 6)
      }
      ctx.restore()
    })
  }
  flash(ctx, -238, -58, 17)
  flash(ctx, 237, 76, 14)
  ctx.restore()
}

module.exports = { GAME_NAME, GAME_DESCRIPTION, SHARE_TITLE, drawGameTitle }
