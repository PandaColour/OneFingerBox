const { TILE_H, TILE_W, BARRIER } = require('./config')
const { sprite } = require('./scenery')
const { drawActor } = require('./actors')
const { disc, flash, line, label, star, INK } = require('./ui-controls')
const { dropHeight, drawSupplyTime } = require('./device-art')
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

function shadow(ctx, x, y, w) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, 0.3)
  disc(ctx, 0, 0, w / 2, 'rgba(31,20,55,.26)')
  ctx.restore()
}
function drawWorld(s, ctx) {
  const images = s.rm.images || {}
  const time = s.elapsed
  for (const { entity: e, kind, x, y } of getDrawList(s)) {
    const cx = x + TILE_W / 2,
      feet = y + TILE_H - 5
    const phase = time + e.col * 113 + e.row * 31
    const bob = Math.sin(phase / 183)
    if (kind === 'hero') {
      shadow(ctx, cx, feet, 64)
      if (s.speedLevel) flash(ctx, cx - 24, feet - 25 + bob * 4, 11, '#fff576')
      ctx.globalAlpha = s.invincibleTime > 0 ? 0.48 + Math.abs(Math.sin(time / 80)) * 0.52 : 1
      drawActor(
        ctx,
        images.actors,
        'hero_' + s.heroFacing,
        cx,
        feet + 2,
        88,
        time,
        s.heroMoving,
        time - s.lastStrike < 165
      )
      ctx.globalAlpha = 1
      // A small marker stays with the courier when the board is crowded.
      if (s.stunTime > 0) {
        for (let i = 0; i < 3; i++) {
          const angle = (i * 2 * Math.PI) / 3 + time / 84
          star(ctx, cx + Math.cos(angle) * 29, feet - 91 + Math.sin(angle) * 8, 10)
        }
      } else if (s.arrivalPortal) {
        // The courier covers the return hole. Keep its destination visible.
        const up = s.arrivalPortal.to > s.floorIndex
        const cy = feet - 97 + bob * 3
        disc(ctx, cx, cy, 20, '#140e32', up ? '#47fff4' : '#ffc0ff', 3)
        label(ctx, (up ? '↑' : '↓') + (s.arrivalPortal.to + 1), cx, cy, 22, '#fff')
      } else if (s.levelNum !== 1 || !s.handVisible) {
        const top = feet - 94 + Math.sin(time / 220) * 3
        line(
          ctx,
          [
            [cx - 9, top],
            [cx + 9, top],
            [cx, top + 10],
          ],
          INK,
          3,
          '#ffea33'
        )
      }
    } else if (kind === 'barrier') {
      const crate = e.type === BARRIER.BOX
      shadow(ctx, cx, feet + 1, 69)
      const variant = e.type === BARRIER.SMALLTREE && (e.row + e.col) % 3 === 1 ? 4 : e.type - 1
      const h = crate ? 84 : 82,
        w = crate ? 77 : 76
      sprite(ctx, images.landscape, s.theme.row, variant, cx - w / 2, feet + 7 - h, w, h)
    } else if (kind === 'monster') {
      const fly = e.type === 8 || e.type === 10
      shadow(ctx, cx, feet, 55)
      const lift = fly ? 8 + bob * 5 : Math.abs(Math.sin(phase / 135)) * 3
      drawActor(
        ctx,
        images.actors,
        'monster_' + e.type,
        cx,
        feet - lift,
        e.type === 9 ? 80 : 74,
        phase,
        e.moveElapsed < e.moveDuration
      )
      if (e.warnTime > 0) {
        disc(ctx, cx, feet - 77, 15, '#f43544', INK, 3)
        label(ctx, '!', cx, feet - 77, 25, '#fff')
      }
    } else {
      shadow(ctx, cx, feet, 43)
      const base = feet - dropHeight(s, e)
      disc(ctx, cx, base - 29 + bob * 3, 28, 'rgba(255,251,158,.54)', '#fff6af', 2)
      drawActor(ctx, images.actors, 'prop_' + e.type, cx, base - 2 + bob * 3, 55, time)
      flash(ctx, cx + 21, base - 50 - bob * 2, 8)
      drawSupplyTime(ctx, e, cx, base - 8, time)
    }
  }
}

module.exports = { getDrawList, drawWorld }
