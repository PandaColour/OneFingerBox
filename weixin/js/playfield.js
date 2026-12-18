const { ground, board, sprite } = require('./scenery')
const { drawActor } = require('./actors')
const { drawWorld } = require('./world-renderer')
const { CAMPAIGN_LENGTH } = require('./campaign')
const {
  INK,
  PAUSE,
  PRIMARY,
  REPLAY,
  HOME,
  box,
  disc,
  label,
  line,
  star,
  flash,
  button,
  panel,
  icon,
} = require('./ui-controls')

const LESSONS = [
  '点亮起的格子，走到箱子下方',
  '点木箱，向上击退甲虫',
  '跟上木箱，走到它下方',
  '再推一次，撞碎木箱',
  '捡炸弹，清空场上的怪物',
  '捡樱桃，补充木箱',
  '',
  '站到新木箱的下方',
  '向上推，击退最后一只甲虫',
  '干得漂亮！',
]

function arrow(ctx, x, y, dx, dy, size, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(dy, dx))
  line(
    ctx,
    [
      [-size * 0.45, -size],
      [size * 0.45, 0],
      [-size * 0.45, size],
    ],
    color,
    size * 0.46
  )
  ctx.restore()
}

function targets(s, ctx) {
  for (const p of s.heroPath) {
    const pos = s.gridToScreen(p.col, p.row)
    disc(ctx, pos.x + 38, pos.y + 35, 7, '#fffb9f', '#63503d', 2)
  }
  if (s.heroAnim && !s.heroPath.length) {
    disc(ctx, s.heroAnim.toX + 38, s.heroAnim.toY + 35, 18, null, '#fff', 4)
  }
  const aim = s.aim || s.autoPush
  if (aim && !aim.approachOnly && !aim.box.moving) {
    const { box: b, dx, dy } = aim
    for (let c = b.col + dx, r = b.row + dy; !s.isBlocked(c, r); c += dx, r += dy) {
      const p = s.gridToScreen(c, r)
      box(ctx, p.x + 2, p.y + 2, 73, 66, 10, 'rgba(255,234,49,.58)')
      arrow(ctx, p.x + 38, p.y + 35, dx, dy, 14, '#944511')
    }
  }
  for (const m of s.monsters) {
    if (!m.intent || !m.warnTime) continue
    const { dc, dr, steps } = m.intent
    for (let i = 1; i <= steps; i++) {
      const c = m.col + dc * i,
        r = m.row + dr * i
      if (s.isBlocked(c, r)) break
      const p = s.gridToScreen(c, r)
      ctx.globalAlpha = 0.74 + 0.24 * Math.sin(s.elapsed / 57)
      box(ctx, p.x + 2, p.y + 2, 73, 66, 10, '#ff334d', '#ffee93', 4)
      arrow(ctx, p.x + 38, p.y + 35, dc, dr, 16, '#fff')
      ctx.globalAlpha = 1
    }
  }
  for (const a of s.anims) {
    const x = a.barrier.animX + 38,
      y = a.barrier.animY + 35
    const dx = Math.sign(a.toX - a.fromX),
      dy = Math.sign(a.toY - a.fromY)
    for (const offset of [-13, 0, 13]) {
      const length = Math.min(Math.abs(x - a.fromX - 38) + Math.abs(y - a.fromY - 35), offset ? 50 : 72)
      line(
        ctx,
        [
          [x - dy * offset, y - dx * offset],
          [x - dx * length - dy * offset, y - dy * length - dx * offset],
        ],
        'rgba(255,248,191,.74)',
        6
      )
    }
  }
}

function effects(s, ctx) {
  for (const e of s.effects) {
    const t = (s.elapsed - e.start) / 500
    if (t > 1) continue
    const color = { hit: '#ff4450', blocked: '#f83d46', kill: '#ffcf24', break: '#ffb43c', item: '#fff886' }[
      e.kind
    ]
    ctx.globalAlpha = 1 - t
    disc(ctx, e.x, e.y, 21 + t * 46, null, color, 7 * (1 - t))
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        d = (20 + t * 82) * (1 - (i % 3) * 0.18)
      const x = e.x + d * Math.cos(a),
        y = e.y + d * Math.sin(a) + 70 * t * t - 45 * t
      if (e.kind === 'break') box(ctx, x - 5, y - 3, 11, 8, 2, color, '#843d19', 2)
      else flash(ctx, x, y, (1 - t) * 16, i % 2 ? color : '#fff')
    }
  }
  for (const f of s.floatScores) {
    ctx.globalAlpha = Math.min(1, f.timer / 440)
    label(
      ctx,
      f.text,
      Math.max(50, Math.min(590, f.x + 38)),
      f.y + 16,
      30,
      f.color ? '#ff6867' : '#ffef5c',
      INK,
      6
    )
  }
  ctx.globalAlpha = 1
}

function tutorial(s, ctx) {
  const { x, y } = s.gridToScreen(s.handCol, s.handRow)
  const bob = Math.sin(s.handBob * 1.9)
  box(ctx, x + 1, y + 1, 75, 68, 12, 'rgba(255,246,98,.24)', '#825124', 6)
  box(ctx, x + 1, y + 1, 75, 68, 12, null, '#fff872', 4)
  disc(ctx, x + 39, y + 38, 16 + bob * 6, null, '#fff', 3)
  ctx.save()
  ctx.translate(x + 49, y + 56 + bob * 7)
  ctx.rotate(-0.37)
  ctx.beginPath()
  ctx.moveTo(-10, 20)
  ctx.lineTo(-25, 0)
  ctx.quadraticCurveTo(-28, -14, -15, -7)
  ctx.lineTo(-9, -2)
  ctx.lineTo(-9, -24)
  ctx.quadraticCurveTo(-2, -37, 4, -24)
  ctx.lineTo(4, -10)
  ctx.quadraticCurveTo(10, -16, 15, -9)
  ctx.quadraticCurveTo(25, -13, 27, -2)
  ctx.lineTo(24, 15)
  ctx.lineTo(16, 23)
  ctx.closePath()
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = INK
  ctx.stroke()
  box(ctx, -11, 17, 31, 11, 5, '#ffc233', INK, 4)
  ctx.restore()
}

function drawHUD(s, ctx) {
  const { theme, levelNum: n, floorCount: count, floorIndex, score } = s
  const actors = s.rm.images?.actors
  box(ctx, 11, 9, 515, 84, 39, 'rgba(23,19,47,.89)', theme.trim, 4)
  const stage = s.daily ? '每日挑战' : n > CAMPAIGN_LENGTH ? '无尽 ' + (n - CAMPAIGN_LENGTH) : '第 ' + n + ' 关'
  label(ctx, stage, 96, 36, 30, '#ffe36f')
  label(
    ctx,
    count > 1 ? theme.title + ' ' + (floorIndex + 1) + '/' + count : theme.title,
    97,
    70,
    count > 1 ? 20 : 22,
    '#fff'
  )
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = i < s.blood ? 1 : 0.23
    drawActor(ctx, actors, 'prop_3', 212 + i * 55, 78, 59)
  }
  ctx.globalAlpha = 1
  line(
    ctx,
    [
      [375, 29],
      [375, 73],
    ],
    '#887882',
    2
  )
  drawActor(ctx, actors, 'monster_6', 417, 80, 58, s.elapsed)
  const remaining = s.monsters.length + Math.max(0, s.monsterQueue.length - s.monsterSpawnIndex)
  label(ctx, '×' + remaining, 478, 54, 30)
  button(ctx, { x: 543, y: 9, w: 84, h: 87 }, null, 'cream')
  icon(ctx, 'pause', PAUSE.x + 52, 48, 20, '#6e3524')
  if (s.levelNum === 1) {
    box(ctx, 49, 859, 542, 59, 28, 'rgba(22,21,45,.88)', theme.trim, 3)
    label(ctx, LESSONS[s.tutorialState], 320, 890, 26)
  } else {
    box(ctx, 12, 858, 616, 61, 30, 'rgba(22,21,45,.88)', theme.trim, 3)
    star(ctx, 51, 889, 20)
    label(ctx, score, 134, 891, 31, '#ffe682')
    line(
      ctx,
      [
        [217, 874],
        [217, 904],
      ],
      '#978090',
      2
    )
    if (s.combo > 1 && s.comboTimer > 0) {
      label(ctx, s.combo + ' 连击', 419, 885, 30, '#ffdc5a')
      box(ctx, 287, 905, (262 * s.comboTimer) / 2500, 5, 2, '#ffc342')
    } else {
      const hint = s.speedLevel
        ? '疾速靴生效中'
        : s.autoPush?.approachOnly
          ? '再点木箱即可推出'
          : s.levelNum === 2
            ? '近处点箱，远处滑箱'
            : count > 1
              ? floorIndex + 1 === count
                ? '最后一层  ·  击退全部怪物'
                : '第 ' + (floorIndex + 1) + ' / ' + count + ' 层  ·  清怪升层'
              : s.monsterQueue.length === s.monsterSpawnIndex
                ? '击退剩余怪物'
                : '还会有 ' + (s.monsterQueue.length - s.monsterSpawnIndex) + ' 只增援'
      label(ctx, hint, 422, 891, 24)
    }
  }
}

function result(s, ctx) {
  const won = s.state === 'win',
    end = s.levelNum === CAMPAIGN_LENGTH
  if (won && s.resultTime < 2400) {
    for (let i = 0; i < 42; i++) {
      const k = i * 1.618
      const y = s.resultTime * (0.38 + (i % 6) * 0.048) - i * 15
      if (y < 0 || y > 956) continue
      ctx.save()
      ctx.translate(((i * 153) % 635) + 16 * Math.sin(y * 0.015 + k), y)
      ctx.rotate(k + y * 0.013)
      box(ctx, -5, -9, 10, 18, 2, ['#ffb323', '#fffccb', '#5efdf4', '#ff6d70'][i % 4])
      ctx.restore()
    }
  }
  panel(ctx, 26, 177, 588, 631)
  const title = won ? (end ? '主线通关！' : '闯关成功！') : '再试一次'
  label(ctx, title, 320, 257, 61, won ? '#ffe94f' : '#fff5e0', INK, 12)
  if (won) {
    for (let i = 0; i < 3; i++)
      star(
        ctx,
        320 + (i - 1) * 129,
        393 - (i % 2) * 25,
        (i === 1 ? 73 : 56) *
          (1 + 0.15 * Math.sin(Math.max(0, Math.min(1, (s.resultTime - i * 125) / 300)) * Math.PI)),
        i < s.calculateStars()
      )
  } else {
    drawActor(ctx, s.rm.images?.actors, 'hero_down', 320, 443, 135)
  }
  const info = s.daily
    ? won
      ? '连续 ' + s.data.daily.streak + ' 天   ·   今日最佳 ' + s.data.daily.best
      : '每日挑战  ·  第 ' + (s.floorIndex + 1) + ' 层'
    : '第 ' + s.levelNum + ' 关   ·   ' + s.theme.title
  label(ctx, info, 320, 484, 30, INK)
  box(ctx, 81, 518, 478, 91, 29, '#f3ce91')
  for (const [i, item] of [
    ['得分', s.score],
    ['击退', s.kills],
    ['最高连击', s.bestCombo],
  ].entries()) {
    label(ctx, item[0], 163 + 157 * i, 544, 22, '#8b502c')
    label(ctx, item[1], 163 + 157 * i, 582, 32, INK)
  }
  button(ctx, HOME, null, 'cream')
  icon(ctx, 'home', 101, 705, 23)
  if (won && !s.daily) {
    button(ctx, REPLAY, null, 'cream')
    icon(ctx, 'retry', 199, 705, 22)
  } else drawActor(ctx, s.rm.images?.actors, 'monster_6', 201, 744, 80)
  button(ctx, PRIMARY, s.daily ? '再战三层' : won ? (end ? '挑战无尽' : '下一关') : '重新挑战')
}

function renderGame(s, ctx, view = { x: 0, y: 0, w: 640, h: 960 }) {
  if (s.state === 'climbing' && s.nextFloor) {
    const t = Math.min(1, Math.max(0, (940 - s.climbTimer) / 800))
    const distance = 748 * t * t * (3 - 2 * t)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 110, 640, 740)
    ctx.clip()
    ctx.fillStyle = s.theme.panel
    ctx.fillRect(0, 110, 640, 740)
    ctx.translate(0, distance)
    ground(ctx, s)
    drawWorld(s, ctx)
    ctx.translate(0, -748)
    board(ctx, s.nextFloor)
    s.nextFloor.map.forEach((row, r) =>
      row.forEach((type, c) => {
        if (type)
          sprite(ctx, s.rm.images?.landscape, s.nextFloor.theme.row, type - 1, 12 + 77 * c, 114 + 70 * r, 77, 84)
      })
    )
    ctx.restore()
  } else {
    ground(ctx, s)
    targets(s, ctx)
    drawWorld(s, ctx)
    effects(s, ctx)
  }
  drawHUD(s, ctx)
  if (s.handVisible) tutorial(s, ctx)
  if (s.state === 'climbing') {
    box(ctx, 82, 376, 476, 151, 45, INK, s.theme.trim, 6)
    label(ctx, '第 ' + (s.floorIndex + 1) + ' 层已清空', 320, 422, 30)
    label(ctx, '前往第 ' + (s.floorIndex + 2) + ' 层', 320, 479, 41, '#ffda54')
  } else if (s.state === 'win' || s.state === 'lose') {
    ctx.fillStyle = 'rgba(11,11,39,.65)'
    ctx.fillRect(view.x, view.y, view.w, view.h)
    result(s, ctx)
  }
}
module.exports = { renderGame, drawHUD, result }
