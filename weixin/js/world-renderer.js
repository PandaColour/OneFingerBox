const { TILE_H } = require('./config')

// Cocos localZOrder is the current row, increasing towards the viewer.
// Use interpolated feet, never the destination grid row while an object moves.
// Props keep ZoneLayer's row-1; equal depths use stable scene insertion order.
function getDrawList(scene) {
  const list = []
  const add = (entity, kind, depthOffset = 0) => {
    const pos = scene.gridToScreen(entity.col, entity.row)
    const x = entity.animX ?? pos.x
    const y = entity.animY ?? pos.y
    list.push({ entity, kind, x, y, z: y + TILE_H + depthOffset, order: entity.drawOrder ?? list.length })
  }
  for (const b of scene.barriers) add(b, 'barrier')
  for (const m of scene.monsters) add(m, 'monster')
  add(scene.hero, 'hero')
  for (const p of scene.props) add(p, 'prop', -TILE_H)
  return list.sort((a, b) => a.z - b.z || a.order - b.order)
}

function drawWorld(scene, ctx) {
  for (const item of getDrawList(scene)) {
    const { entity, kind, x, y } = item
    ctx.globalAlpha = scene.blinkAlpha(entity)
    if (kind === 'hero') scene.drawHero(ctx)
    else if (kind === 'barrier') scene.drawBarrier(ctx, entity.type, x, y)
    else if (kind === 'monster') scene.drawMonster(ctx, entity.type, x, y)
    else scene.drawProp(ctx, entity.type, x, y)
    ctx.globalAlpha = 1
  }
}

module.exports = { getDrawList, drawWorld }
