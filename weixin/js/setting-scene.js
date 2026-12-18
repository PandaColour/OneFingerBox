const { drawActor } = require('./actors')
const { CAMPAIGN_LENGTH } = require('./campaign')
const { INK, CREAM, contains, box, label, icon, panel, button, star } = require('./ui-controls')

const BACK = { x: 132, y: 221, w: 376, h: 100 }
const MUSIC = { x: 99, y: 365, w: 207, h: 85 }
const SOUND = { x: 333, y: 365, w: 207, h: 85 }
const RESTART = { x: 98, y: 520, w: 215, h: 90 }
const EXIT = { x: 331, y: 520, w: 215, h: 90 }
const CLOSE = { x: 495, y: 67, w: 88, h: 89 }
const MONSTERS = [
  ['绿甲虫', '四处游荡，靠近后追击'],
  ['火角怪', '会绕过障碍追赶你'],
  ['紫蝙蝠', '交替转向，走之字形'],
  ['冰狼', '直冲四格，横移躲开红线'],
  ['金蜂', '沿直线巡逻，遇阻才转向'],
  ['影怪', '预判下一步，蓄力后突袭'],
]
const PROPS = ['炸弹清场', '樱桃补箱', '爱心回血', '靴子加速']

class SettingScene {
  constructor(rm, audio, onNavigate) {
    this.rm = rm
    this.audio = audio
    this.onNavigate = onNavigate
  }
  show(params = {}) {
    this.guide = !!params.guide
    this.fromGame = !!params.fromGame
    this.level = params.level || 1
    this.daily = params.daily || 0
    this.elapsed = 0
  }
  hide() {}
  onTouchStart() {}
  onTouchEnd(x, y) {
    const goBack = this.guide ? CLOSE : BACK
    if (contains(goBack, x, y)) {
      this.audio.playSound('hit')
      if (this.fromGame) this.onNavigate('game', { level: this.level, resume: true })
      else this.onNavigate('main')
    } else if (!this.guide) {
      if (contains(MUSIC, x, y)) {
        if (this.audio.toggleMusic()) this.audio.playBGM(this.fromGame ? 0.16 : 0.4)
      } else if (contains(SOUND, x, y)) {
        this.audio.toggleSound()
        this.audio.playSound('box')
      } else if (this.fromGame && contains(RESTART, x, y))
        this.onNavigate('game', this.daily ? { daily: this.daily } : { level: this.level })
      else if (this.fromGame && contains(EXIT, x, y)) this.onNavigate('main')
    }
  }
  update(dt) {
    this.elapsed += dt
  }
  render(ctx, v, data) {
    ctx.fillStyle = 'rgba(10,14,39,.68)'
    ctx.fillRect(v.x, v.y, v.w, v.h)
    if (this.guide) {
      this.drawGuide(ctx)
      return
    }
    panel(ctx, 45, 95, 550, 738)
    label(ctx, this.fromGame ? '休息一下' : '冒险设置', 320, 163, 48, INK)
    button(ctx, BACK, this.fromGame ? '继续游戏' : '返回首页')
    for (const [r, enabled, name] of [
      [MUSIC, this.audio.musicEnabled, '音乐'],
      [SOUND, this.audio.soundEnabled, '音效'],
    ]) {
      button(ctx, r, name + (enabled ? '  开' : '  关'), enabled ? 'teal' : 'cream', 30)
    }
    if (this.fromGame) {
      button(ctx, RESTART, '重玩本关', 'cream', 30)
      button(ctx, EXIT, '回首页', 'cream', 30)
    } else {
      const d = data || {}
      const stars = Object.entries(d.levelStars || {}).reduce((n, [k, v]) => n + (k <= CAMPAIGN_LENGTH ? v : 0), 0)
      star(ctx, 137, 531, 23)
      label(ctx, '主线星星   ' + stars + ' / ' + CAMPAIGN_LENGTH * 3, 352, 533, 29, INK)
      label(ctx, '最高分 ' + (d.bestScore || 0) + '    最高连击 ' + (d.bestCombo || 0), 320, 594, 26, INK)
    }
    label(ctx, '点地面走位，点身旁的箱子推出', 320, 683, 25, INK)
    label(ctx, '也可沿推送方向滑动木箱', 320, 729, 25, INK)
  }
  drawGuide(ctx) {
    panel(ctx, 33, 39, 574, 894)
    label(ctx, '怪物图鉴', 318, 111, 47, INK)
    button(ctx, CLOSE, null, 'cream')
    icon(ctx, 'close', 539, 107, 20)
    const atlas = this.rm.images.actors
    MONSTERS.forEach(([name, hint], i) => {
      const y = 168 + 83 * i
      box(ctx, 71, y, 498, 77, 22, i % 2 ? '#f6d59d' : '#fff3ce')
      drawActor(ctx, atlas, 'monster_' + (6 + i), 117, y + 73, 79, this.elapsed, true)
      label(ctx, name, 207, y + 40, 26, INK)
      label(ctx, hint, 402, y + 41, 22, '#764134')
    })
    PROPS.forEach((name, i) => {
      const x = 133 + i * 124
      drawActor(ctx, atlas, 'prop_' + (i + 1), x, 747, 71)
      label(ctx, name, x, 771, 22, INK)
    })
    box(ctx, 74, 811, 492, 70, 29, INK)
    label(ctx, '无伤过关，或只受伤一次并打出三连击可得三星', 320, 848, 20, CREAM)
  }
}
module.exports = { SettingScene }
