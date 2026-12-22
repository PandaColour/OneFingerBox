const { dayNumber } = require('./daily')
const { drawActor } = require('./actors')
const { themeForLevel } = require('./themes')
const { CAMPAIGN_LENGTH } = require('./campaign')
const { contains, label, icon, box, ramp, line, flash, CREAM } = require('./ui-controls')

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
    const n = this.level
    const pressed = this.pressed
    if (n > 1) {
      const stage = n > CAMPAIGN_LENGTH ? '无尽 ' + (n - CAMPAIGN_LENGTH) : '第 ' + n + ' 关'
      box(ctx, 120, 602, 400, 56, 28, 'rgba(3,30,47,.81)')
      label(ctx, stage + '  ·  ' + themeForLevel(n).title, 274, 631, 26)
      drawActor(ctx, this.rm.images.actors, 'prop_3', 430, 652, 43)
      label(ctx, '×' + this.data.blood, 473, 631, 26)
    }
    launchButton(ctx, n === 1 ? '开始冒险' : '继续冒险', pressed === START, this.elapsed)
    if (n === 1) {
      secondary(ctx, GUIDE, pressed, 'book', '图鉴')
      secondary(ctx, SETTINGS, pressed, 'gear', '设置')
    } else {
      const record = this.data.daily
      const today = record?.day === dayNumber()
      secondary(ctx, BOOK, pressed, 'book')
      secondary(ctx, DAILY, pressed, null, today ? '今日最佳  ' + record.best : '每日三层挑战')
      secondary(ctx, GEAR, pressed, 'gear')
    }
  }
}

function launchButton(ctx, text, pressed, time) {
  const { x, y, w, h } = START
  box(ctx, x - 3, y + 7, w + 6, h, 62, 'rgba(0,16,29,.48)')
  box(ctx, x, y + 4, w, h - 5, 60, '#ad4e14', '#613317', 5)
  ctx.save()
  ctx.translate(x, y + (pressed ? 9 : 0))
  const face = ramp(ctx, 0, 112, '#fff399', '#ffd747', '#ffad1e', '#ff8c13')
  box(ctx, 0, 0, w, 112, 56, face, '#ffdf7c', 5)
  box(ctx, 6, 5, w - 12, 100, 50, null, '#ffefac', 3)
  box(ctx, 26, 8, w - 52, 46, 23, ramp(ctx, 8, 46, 'rgba(255,255,255,.59)', 'rgba(255,245,155,0)'))
  const ink = '#743111'
  line(ctx, [[94, 37], [94, 75], [125, 56]], ink, 9, ink)
  label(ctx, text, w / 2 + 31, 58, 52, ink, '#ffec93', 3)
  if (!pressed) {
    flash(ctx, w - 36, 11, 14 + Math.sin(time / 350) * 7)
    flash(ctx, 30, 95, 9 - Math.sin(time / 350) * 4)
  }
  ctx.restore()
}

function secondary(ctx, rect, pressed, symbol, text) {
  const { x, y, w, h } = rect
  const down = pressed === rect
  const cy = y + h / 2 + (down ? 4 : 0)
  const fill = down ? '#03657b' : 'rgba(4,35,54,.68)'
  box(ctx, x + 4, cy - 39, w - 8, 78, 39, fill, 'rgba(255,234,171,.8)', 2.5)
  if (symbol) icon(ctx, symbol, text ? x + 55 : x + w / 2, cy, 20, '#ffe296')
  if (text) label(ctx, text, x + w / 2 + (symbol ? 27 : 0), cy + 1, 31, CREAM)
}

module.exports = { MainScene, START, GUIDE, SETTINGS }
