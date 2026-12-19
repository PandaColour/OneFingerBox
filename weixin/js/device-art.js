// Draw floor markers in board coordinates so they stay attached to the moving
// floor. These same symbols appear in the field guide.
const { TILE_W, TILE_H } = require('./config')
const { INK, disc, line, flash, label, box, ramp } = require('./ui-controls')

const TAU = 2 * Math.PI
const COLORS = {
  fire: ['#de4835', '#7f122c', '#ffb13b'],
  vortex: ['#16b8c9', '#164087', '#68fff8'],
  bolt: ['#9056ed', '#491583', '#dfafff'],
  supply: ['#42b462', '#046361', '#a2ff7c'],
}
const NAMES = { fire: '喷火', vortex: '龙卷', bolt: '雷电', supply: '补给' }
const seconds = (ms) => Math.ceil(ms / 1000)

function arc(ctx, r, from, to, color, width) {
  ctx.beginPath()
  ctx.arc(0, 0, r, from, to)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.stroke()
}

function drawPortal(ctx, x, y, target, higher = true, cleared = false, time = 0) {
  const light = higher ? '#47fff4' : '#ffc0ff'
  const dark = higher ? '#0d677a' : '#793caa'
  ctx.save()
  ctx.translate(x, y)
  ctx.save()
  ctx.scale(1, 0.74)
  disc(ctx, 0, 3, 34, dark, '#281639', 4)
  disc(ctx, 0, 0, 32, '#140e32', light, 4)
  disc(ctx, 0, 6, 25, '#090619', dark, 3)
  ctx.rotate((time / 680) * (higher ? 1 : -1))
  for (let i = 0; i < 3; i++) {
    ctx.rotate(TAU / 3)
    arc(ctx, 32, 0, 0.72, '#fff', 4)
    arc(ctx, 27, 0.3, 1, dark, 3)
    flash(ctx, 32, 1, 8)
  }
  ctx.restore()
  const dy = higher ? -1 : 1
  const offset = 3 * Math.sin(time / 210)
  for (const gap of [-6, 3])
    line(
      ctx,
      [
        [-20, offset + dy * gap],
        [-13, offset + dy * (gap + 7)],
        [-6, offset + dy * gap],
      ],
      light,
      4
    )
  label(ctx, target, 10, 1, 29, '#fff')
  if (cleared) {
    disc(ctx, 23, -18, 11, '#086453', '#c5fff1', 2)
    line(
      ctx,
      [
        [18, -18],
        [22, -14],
        [28, -22],
      ],
      '#fff',
      3
    )
  }
  ctx.restore()
}

function flame(ctx, phase) {
  const tip = Math.sin(phase) * 5
  ctx.beginPath()
  ctx.moveTo(0, 18)
  ctx.quadraticCurveTo(-22, 14, -13, -9)
  ctx.quadraticCurveTo(-12, -2, -8, 0)
  ctx.quadraticCurveTo(-9, -12, tip, -21)
  ctx.quadraticCurveTo(1, -13, 10, -3)
  ctx.lineTo(12, -10)
  ctx.quadraticCurveTo(23, 14, 0, 18)
  ctx.fillStyle = '#ff8019'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#fff89a'
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, 18)
  ctx.quadraticCurveTo(-13, 12, tip / 2, -6)
  ctx.quadraticCurveTo(13, 11, 0, 18)
  ctx.fillStyle = '#fffaca'
  ctx.fill()
}

function symbol(ctx, kind, time) {
  if (kind === 'fire') flame(ctx, time / 135)
  else if (kind === 'vortex') {
    for (let i = 0; i < 4; i++) {
      const r = 17 - i * 4,
        x = Math.sin(time / 200 + i) * 4,
        y = -13 + i * 9
      line(
        ctx,
        [
          [x - r, y],
          [x - r / 2, y + 4],
          [x + r * 0.6, y + 2],
          [x + r, y - 3],
        ],
        '#ecffff',
        5
      )
    }
  } else if (kind === 'bolt') {
    line(
      ctx,
      [
        [0, -18],
        [13, -18],
        [3, -3],
        [14, -3],
        [-8, 20],
        [-3, 3],
        [-14, 3],
      ],
      '#fff6d2',
      3,
      '#ffce2c'
    )
  } else {
    box(ctx, -15, -7, 30, 24, 4, '#ffbe27', INK, 2)
    for (const d of [-1, 1]) disc(ctx, d * 6, -13, 5, '#e9284a', '#fff6c3', 3)
    box(ctx, -18, -9, 36, 10, 3, '#fff0a9', INK, 2)
    box(ctx, -4, -9, 8, 26, 1, '#f73e56')
  }
}

function timer(ctx, x, y, ms, fill) {
  box(ctx, x - 19, y - 11, 38, 23, 10, fill, '#fffbd4', 2)
  label(ctx, seconds(ms), x, y + 1, 20, '#fff')
}

function drawPlate(ctx, x, y, device, time = 0) {
  const { elements, risky, once, delay, expiresAt, readyAt, firesAt } = device
  const cooling = readyAt > time && !firesAt
  const [top, base, light] = COLORS[elements[0]]
  const rim = risky ? '#ff3546' : '#ffdf7b'
  ctx.save()
  ctx.translate(x, y)
  box(ctx, -33, -26, 66, 55, 15, '#7f492c', INK, 4)
  box(ctx, -33, -29, 66, 53, 15, ramp(ctx, -29, 53, '#fff9cc', rim), INK, 3)
  box(ctx, -29, -25, 58, 45, 12, cooling ? '#484256' : ramp(ctx, -23, 44, top, base), INK, 2)
  const count = elements.length
  const size = count === 1 ? 0.91 : count === 2 ? 0.67 : 0.53
  for (let i = 0; i < count; i++) {
    ctx.save()
    ctx.translate((i - (count - 1) / 2) * (count === 2 ? 26 : 18), -3)
    ctx.scale(size, size)
    if (cooling) ctx.globalAlpha = 0.28
    symbol(ctx, elements[i], time)
    ctx.restore()
  }
  if (risky) {
    disc(ctx, 24, -22, 12, '#d81033', '#fff4ae', 2)
    label(ctx, '!', 24, -21, 21, '#fff')
  }
  if (once) {
    disc(ctx, -24, -22, 11, INK, '#ffdb5b', 2)
    label(ctx, '1', -24, -21, 18, '#ffed86')
  }
  if (firesAt > time) timer(ctx, 0, 18, firesAt - time, risky ? '#c60827' : '#075873')
  else if (cooling) timer(ctx, 0, 0, readyAt - time, '#393349')
  else if (expiresAt > time) timer(ctx, 0, 18, expiresAt - time, '#b13810')
  if (delay && !cooling && !(firesAt > time)) {
    ctx.save()
    if (expiresAt > time) ctx.translate(24, -42)
    disc(ctx, 0, 20, 11, '#403061', '#fff8d6', 2)
    line(
      ctx,
      [
        [0, 14],
        [0, 20],
        [5, 23],
      ],
      '#fff',
      3
    )
    ctx.restore()
  } else if (!risky && !cooling && !firesAt) flash(ctx, 21, -17, 6 + 3 * Math.sin(time / 180), light)
  ctx.restore()
}

function drawFloorFeatures(s, ctx) {
  for (const p of s.portals || []) {
    const { x, y } = s.gridToScreen(p.col, p.row)
    drawPortal(ctx, x + TILE_W / 2, y + 31, p.to + 1, p.to > s.floorIndex, s.clearedFloors.has(p.to), s.elapsed)
  }
  for (const d of s.devices || []) {
    const { x, y } = s.gridToScreen(d.col, d.row)
    drawPlate(ctx, x + TILE_W / 2, y + 31 - dropHeight(s, d), d, s.elapsed)
  }
}

function dropHeight(s, item) {
  if (!(item.bornAt > 0)) return 0
  const t = (s.elapsed - item.bornAt) / 330
  return t < 1 ? 73 * (1 - t * t) : t < 1.4 ? 8 * Math.sin(((t - 1) * Math.PI) / 0.4) : 0
}

function drawSupplyTime(ctx, prop, x, y, time) {
  if (prop.expiresAt > time) timer(ctx, x, y, prop.expiresAt - time, '#b13810')
}

function tornado(ctx, t) {
  // Each ribbon widens and accelerates as it climbs out of the funnel.
  for (let i = 0; i < 9; i++) {
    const u = (i / 9 + t) % 1
    const radius = 9 + u * 52
    const a = t * TAU * 3 + i
    ctx.save()
    ctx.translate(Math.sin(a * 0.6) * 9, 20 - u * 98)
    ctx.scale(1, 0.3)
    disc(ctx, 0, 0, radius, 'rgba(13,115,203,.42)')
    arc(ctx, radius, a, a + 4.9, '#1d60ad', 14)
    arc(ctx, radius, a, a + 3, '#dcffff', 7)
    ctx.restore()
    flash(ctx, radius * Math.cos(a), 20 - u * 98 + Math.sin(a) * 15, 9)
  }
}

function lightning(ctx, t) {
  const path = [[0, 4]]
  for (let i = 1; i <= 6; i++) path.push([Math.sin(i * 5 + Math.floor(t * 8)) * 20, -i * 19])
  for (const [width, color] of [
    [20, '#935af4'],
    [11, '#ffcd2f'],
    [5, '#fff'],
  ])
    line(ctx, path, color, width)
  for (const d of [-1, 1]) line(ctx, [path[4], [27 * d, -56], [21 * d, -54], [37 * d, -36]], '#fff89a', 4)
  flash(ctx, 0, 2, 31 * (1 - t), '#fff')
}

// The first cell is the nozzle. The others arrive in outward runs, already
// clipped to the obstacles present at firing time. Keep a continuous jet even
// if a crate moves during the animation.
function fireJet(ctx, e, count, t) {
  if (!e.dc && !e.dr) {
    disc(ctx, 0, 0, 34 + Math.sin(t * 24) * 4, '#f44712', '#ffae18', 4)
    disc(ctx, 0, 0, 23, '#fff157')
    return
  }
  const step = e.dc ? TILE_W : TILE_H
  ctx.rotate(Math.atan2(e.dr, e.dc))
  ctx.translate(-step, 0)
  const phase = t * TAU * 5 + e.dc * 3 + e.dr * 4
  const length = step * (count + 0.37)
  const flow = 0.8 + 0.2 * Math.sin(phase)
  for (const [width, color] of [
    [26, '#df3110'],
    [22, '#ff8019'],
    [15, '#ffe328'],
    [7, '#fffbd3'],
  ]) {
    const tip = length - (26 - width) * (0.8 + 0.3 * Math.cos(phase))
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (const side of [1, -1]) {
      const points = count * 8
      for (let i = 0; i <= points; i++) {
        const u = side === 1 ? i / points : 1 - i / points
        const x = u * tip
        const a = x * 0.084 - phase
        const taper = Math.min(1, (tip - x) / 46)
        const radius = width * (flow + 0.16 * Math.sin(a + side * 1.7) + 0.1 * Math.cos(a * 2.2)) * taper
        ctx.lineTo(x, Math.sin(a) * 4 + side * radius)
      }
    }
    ctx.fillStyle = color
    ctx.fill()
  }
  for (let i = 0; i < count * 3; i++) {
    const side = i % 2 ? 1 : -1
    const x = ((i * step) / 3 + t * 370) % length
    const y = (24 + Math.sin(2 * i + phase) * 7) * side
    if (i % 3) {
      line(
        ctx,
        [
          [x - 13, y * 0.72],
          [x + 7, y],
          [x, y * 0.65],
        ],
        null,
        0,
        i % 2 ? '#ff9e17' : '#ffcb17'
      )
    } else flash(ctx, x, y, 6, '#fff495')
  }
}

function drawDeviceEffects(s, ctx) {
  const effects = s.deviceEffects || []
  for (let i = 0; i < effects.length; i++) {
    const e = effects[i]
    const t = (s.elapsed - e.start) / e.duration
    if (t < 0 || t >= 1) continue
    const { x, y } = s.gridToScreen(e.col, e.row)
    ctx.save()
    ctx.translate(x + TILE_W / 2, y + TILE_H / 2)
    ctx.globalAlpha = Math.min(1, (1 - t) * 3)
    const color = e.risky ? '#ff3546' : COLORS[e.kind][2]
    if (e.kind !== 'fire') disc(ctx, 0, 0, (18 + t * 30) * (e.kind === 'vortex' ? 2 : 1), null, color, 6 * (1 - t))
    if (e.kind === 'vortex') {
      // The HUD sits just above the spawn line. Lower the crown near the
      // top of the board so the funnel stays visible over the first wave.
      if (e.row === 0) ctx.translate(0, 40)
      tornado(ctx, t)
    } else if (e.kind === 'bolt') {
      if (e.row === 0) ctx.rotate(e.col < 4 ? 1.2 : -1.2)
      lightning(ctx, t)
    } else {
      const start = i
      while (effects[i + 1]?.kind === 'fire' && effects[i + 1].dc === e.dc && effects[i + 1].dr === e.dr) i++
      fireJet(ctx, e, i - start + 1, t)
    }
    ctx.restore()
  }
}

function deviceHint(s) {
  const now = s.elapsed
  const armed = s.devices?.find((d) => d.firesAt > now)
  if (armed)
    return armed.elements.map((e) => NAMES[e]).join('＋') + ' · ' + seconds(armed.firesAt - now) + ' 秒后发动'
  if (s.hint?.until > now) return s.hint.text
  const hints = []
  for (const d of s.devices || []) {
    const name = d.elements.map((e) => NAMES[e]).join('＋')
    if (d.readyAt > now) hints.push(name + ' · 冷却 ' + seconds(d.readyAt - now) + ' 秒')
    else if (d.risky) hints.push(name + ' · 随机命中敌我')
    else if (d.delay && d.expiresAt > now)
      hints.push(seconds(d.expiresAt - now) + ' 秒内踩下，延时 ' + seconds(d.delay) + ' 秒')
    else if (d.delay) hints.push('踩下后 ' + seconds(d.delay) + ' 秒发动' + name)
    else if (d.expiresAt > now) hints.push(name + ' · ' + seconds(d.expiresAt - now) + ' 秒内踩下')
    else if (d.once) hints.push(name + ' · 仅可用一次')
    else if (name === NAMES.supply) hints.push('踩礼盒，掉落随机装备')
    else hints.push('踩下' + name + '机关 · 只伤怪物')
  }
  if (s.portals?.length) hints.push('点洞口可往返各层')
  for (const rule of s.pendingDrops || []) {
    const reward = rule.prop ? '补给' : '机关'
    if (rule.kills > s.kills) hints.push('再击退 ' + (rule.kills - s.kills) + ' 只掉落' + reward)
    else if (rule.boxes > s.boxDestroyCount)
      hints.push('再撞碎 ' + (rule.boxes - s.boxDestroyCount) + ' 箱掉落' + reward)
  }
  if (s.speedLevel) hints.push('疾速靴生效中')
  if (hints.length) return hints[Math.floor(now / 3500) % hints.length]
}

module.exports = {
  drawPlate,
  drawPortal,
  drawFloorFeatures,
  drawDeviceEffects,
  dropHeight,
  drawSupplyTime,
  deviceHint,
}
