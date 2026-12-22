const { GAME_NAME, drawAvatar } = require('./branding')
const { ramp, label, box, line, disc, flash } = require('./ui-controls')

// Keep the courier and the crate together. The feet stay just above the
// controls, with extra screen height going to sky and the shaded dock.
const WIDTH = 640
const HEIGHT = WIDTH * 1672 / 941
const ART_TOP = -183
const EAR_TOP = ART_TOP + WIDTH * 503 / 941
const INK = '#062e46'

function drawCover(ctx, { depot, wordmark, avatar }, view) {
  const { x, y, w, h } = view
  const bottom = y + h
  if (x < 0 || !depot) {
    ctx.fillStyle = ramp(ctx, y, h, '#076c91', '#24b8c8', '#094660', INK)
    ctx.fillRect(x, y, w, h)
  }
  if (depot) {
    ctx.drawImage(depot, 0, ART_TOP, WIDTH, HEIGHT)
    if (y < ART_TOP) {
      ctx.fillStyle = ramp(ctx, y, ART_TOP - y, '#065377', '#066d90')
      ctx.fillRect(0, y, WIDTH, ART_TOP - y + 1)
      ctx.fillStyle = ramp(ctx, ART_TOP, 52, '#066d90', 'rgba(6,109,144,0)')
      ctx.fillRect(0, ART_TOP, WIDTH, 52)
    }
    const edge = ART_TOP + HEIGHT
    if (bottom > edge) {
      ctx.fillStyle = '#032639'
      ctx.fillRect(0, edge - 1, WIDTH, bottom - edge + 2)
      ctx.fillStyle = ramp(ctx, edge - 70, 70, 'rgba(3,38,57,0)', '#032639')
      ctx.fillRect(0, edge - 70, WIDTH, 70)
    }
    if (x < -1) {
      ctx.fillStyle = 'rgba(1,25,41,.53)'
      ctx.fillRect(x, y, -x, h)
      ctx.fillRect(WIDTH, y, -x, h)
      ctx.fillStyle = '#efbc68'
      for (const left of [0, WIDTH - 2]) ctx.fillRect(left, y, 2, h)
    }
  } else if (avatar) {
    drawAvatar(ctx, avatar, 320, 380, 122)
    flash(ctx, 194, 302, 18)
    flash(ctx, 440, 460, 12)
  } else {
    // A wax-sealed letter gives immediate feedback before the JPEG decodes.
    ctx.save()
    ctx.translate(320, 380)
    ctx.rotate(-0.13)
    box(ctx, -90, -54, 180, 118, 16, '#ba692c', INK, 6)
    box(ctx, -90, -59, 180, 113, 16, ramp(ctx, -59, 112, '#fffcea', '#ffcf63'), '#ffecab', 5)
    line(ctx, [[-86, 46], [0, -14], [86, 46]], '#edaf50', 4)
    line(ctx, [[-84, -53], [0, 11], [84, -53]], '#da9141', 5, '#fff7d6')
    disc(ctx, 0, 11, 22, ramp(ctx, -11, 42, '#ff8063', '#dc3421'), '#be491a', 4)
    flash(ctx, 0, 11, 13, '#ffeb96')
    flash(ctx, -114, -48, 18)
    flash(ctx, 116, 32, 10)
    ctx.restore()
  }
  const top = Math.max(view.safeTop ?? y, -300)
  const space = EAR_TOP - top
  const logoHeight = Math.min(208, space - 22)
  const logoWidth = logoHeight * 520 / 204
  const logoY = top + (space - logoHeight) * 0.4
  if (wordmark) ctx.drawImage(wordmark, 320 - logoWidth / 2, logoY, logoWidth, logoHeight)
  else label(ctx, GAME_NAME, 320, logoY + logoHeight / 2, 85, '#fff6bd', INK, 9)
}

function drawProgress(ctx, progress, failed) {
  if (failed) {
    box(ctx, 123, 702, 394, 82, 41, INK, '#ffc963', 3)
    label(ctx, '加载失败，轻触重试', 320, 744, 32)
    return
  }
  box(ctx, 126, 746, 388, 26, 13, '#042337', '#ffdf9f', 3)
  if (progress) {
    const width = 378 * progress / 100
    box(ctx, 131, 751, width, 16, 8, ramp(ctx, 751, 16, '#fffabd', '#ffce32', '#ff8d16'))
    flash(ctx, 131 + width, 759, 17)
  }
  label(ctx, progress + '%', 320, 711, 34, '#fff8db', INK, 5)
}

module.exports = { drawCover, drawProgress }
