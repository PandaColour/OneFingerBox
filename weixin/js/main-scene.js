const { dayNumber } = require('./daily')
const { drawGameTitle } = require('./branding')
const { drawActor } = require('./actors')
const { sprite } = require('./scenery')
const { themeForLevel } = require('./themes')
const { CAMPAIGN_LENGTH } = require('./campaign')
const { contains, label, icon, box, star, flash, button, INK, CREAM } = require('./ui-controls')

const START = { x: 101, y: 674, w: 438, h: 124 }
const GUIDE = { x: 106, y: 839, w: 201, h: 87 }
const SETTINGS = { x: 333, y: 839, w: 201, h: 87 }
const BOOK = { x: 65, y: 837, w: 89, h: 89 }
const DAILY = { x: 171, y: 837, w: 298, h: 89 }
const GEAR = { x: 486, y: 837, w: 89, h: 89 }

class MainScene {
  constructor(rm, audio, onNavigate, storage) {
    this.rm = rm
    this.audio = audio
    this.onNavigate = onNavigate
    this.storage = storage
    this.elapsed = 0
    this.level = 1
  }
  show() {
    this.data = this.storage.loadGameData()
    this.level = this.data.unlockedLevel
    this.audio.playBGM()
  }
  hide() {}
  onTouchCancel() {
    this.pressed = null
  }
  onTouchStart(x, y) {
    this.pressed = (this.level > 1 ? [START, BOOK, DAILY, GEAR] : [START, GUIDE, SETTINGS]).find((rect) =>
      contains(rect, x, y)
    )
  }
  onTouchEnd(x, y) {
    const hit = this.pressed
    this.pressed = null
    if (!hit || !contains(hit, x, y)) return
    this.audio.playSound('hit')
    if (hit === START) this.onNavigate('game', { level: this.level })
    else if (hit === DAILY) this.onNavigate('game', { daily: dayNumber() })
    else this.onNavigate('setting', { guide: hit === GUIDE || hit === BOOK })
  }
  update(dt) {
    this.elapsed += dt
  }
  render(ctx) {
    const { actors, courier, landscape } = this.rm.images
    const time = this.elapsed,
      wave = Math.sin(time / 350)
    drawGameTitle(ctx, 320, 116)
    drawActor(ctx, actors, 'monster_8', 104, 339 + wave * 12, 121, time)
    drawActor(ctx, actors, 'monster_6', 555, 365 - wave * 13, 117, time)
    if (courier) ctx.drawImage(courier, 48, 224 + wave * 6, 385, 385)
    ctx.save()
    ctx.translate(467, 483 - wave * 5)
    ctx.rotate(0.16 + wave * 0.041)
    sprite(ctx, landscape, 0, 0, -105, -112, 210, 216)
    ctx.restore()
    for (const [x, y] of [
      [142, 400],
      [411, 308],
      [524, 594],
      [66, 490],
    ])
      flash(ctx, x, y, 13 + wave * 5, '#fffaa0')
    const n = this.level
    const stage = n > CAMPAIGN_LENGTH ? '无尽 ' + (n - CAMPAIGN_LENGTH) : '第 ' + n + ' 关'
    box(ctx, 111, 599, 418, 62, 30, 'rgba(22,40,59,.92)', '#fff5c9', 4)
    star(ctx, 148, 630, 19)
    label(ctx, stage + '  ·  ' + themeForLevel(n).title, 292, 632, 26)
    drawActor(ctx, actors, 'prop_3', 442, 653, 47)
    label(ctx, '×' + (n === 1 ? 3 : this.data.blood), 485, 632, 26, '#fff7cf')
    button(ctx, START, n === 1 ? '开始冒险' : '继续冒险', 'gold', 53, this.pressed === START)
    if (this.level > 1) {
      for (const [b, key] of [
        [BOOK, 'book'],
        [GEAR, 'gear'],
      ]) {
        button(ctx, b, null, 'cream', 0, this.pressed === b)
        icon(ctx, key, b.x + 44, b.y + 40 + (this.pressed === b ? 6 : 0), 24, INK)
      }
      const record = this.data.daily
      const today = record?.day === dayNumber()
      button(
        ctx,
        DAILY,
        today ? '今日最佳  ' + record.best : '每日三层挑战',
        'teal',
        today ? 27 : 31,
        this.pressed === DAILY
      )
      return
    }
    for (const [r, image, text] of [
      [GUIDE, 'book', '图鉴'],
      [SETTINGS, 'gear', '设置'],
    ]) {
      const dy = this.pressed === r ? 6 : 0
      button(ctx, r, null, 'teal', 0, dy > 0)
      icon(ctx, image, r.x + 54, r.y + 39 + dy, 21, CREAM)
      label(ctx, text, r.x + 128, r.y + 42 + dy, 32, CREAM, '#174467', 4)
    }
  }
}
module.exports = { MainScene, START, GUIDE, SETTINGS }
