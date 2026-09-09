// Public-facing identity. Technical asset names and save keys stay unchanged.
const GAME_NAME = '冒险仓库'
const GAME_DESCRIPTION = '操控角色推动木箱击退怪物，收集道具，在普通、花园、冰雪和地狱场景中闯关，完成关卡后继续挑战无尽模式。'
const SHARE_TITLE = GAME_NAME + '：用箱子击退怪物！'

function drawGameTitle(ctx, x, y, size = 88) {
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold ${size}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#315534'; ctx.lineWidth = size * 0.18
  ctx.strokeText(GAME_NAME, x, y + size * 0.07)
  ctx.strokeStyle = '#fffce0'; ctx.lineWidth = size * 0.1
  ctx.strokeText(GAME_NAME, x, y)
  ctx.fillStyle = '#ffe76b'
  ctx.fillText(GAME_NAME, x, y)
  ctx.restore()
}

module.exports = { GAME_NAME, GAME_DESCRIPTION, SHARE_TITLE, drawGameTitle }
