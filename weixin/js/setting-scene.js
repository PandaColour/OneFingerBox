const { drawActor } = require('./actors')
const { drawAvatar } = require('./branding')
const { drawPortal, drawPlate } = require('./device-art')
const { CAMPAIGN_LENGTH } = require('./campaign')
const { INK, contains, box, label, icon, panel, button, star } = require('./ui-controls')

const BACK = { x: 132, y: 221, w: 376, h: 100 }
const MUSIC = { x: 99, y: 365, w: 207, h: 85 }
const SOUND = { x: 333, y: 365, w: 207, h: 85 }
const RESTART = { x: 98, y: 520, w: 215, h: 90 }
const EXIT = { x: 331, y: 520, w: 215, h: 90 }
const CLOSE = { x: 495, y: 67, w: 88, h: 89 }
const BOOK = { x: 133, y: 655, w: 374, h: 92 }
const PAGE = { x: 134, y: 817, w: 372, h: 78 }
const MONSTERS = [
  ['绿甲虫', '四处游荡，靠近后追击'],
  ['火角怪', '绕到箱后推箱，横移躲开'],
  ['紫蝙蝠', '交替转向，走之字形'],
  ['冰狼', '直冲四格，横移躲开红线'],
  ['金蜂', '沿直线巡逻，遇阻才转向'],
  ['影怪', '预判走位，突袭或推箱'],
]
const PROPS = ['炸弹清场', '樱桃补箱', '爱心回血', '靴子加速']
const DEVICES = [
  [null, '地洞', '点洞穿层，数字指向目标层'],
  [{ elements: ['fire'] }, '喷火', '沿十字喷射，遇到障碍停止'],
  [{ elements: ['vortex'] }, '龙卷', '卷走目标周围的怪物'],
  [{ elements: ['bolt'], risky: true }, '雷电', '随机落雷，红色叹号会误伤'],
  [{ elements: ['supply'], expiresAt: 10000 }, '补给', '随机掉装备，红色计时到期消失'],
  [{ elements: ['bolt', 'vortex'], delay: 15000 }, '延时', '带时钟的机关踩下后等 15 秒'],
  [{ elements: ['fire', 'vortex', 'bolt'], once: true }, '组合', '多种效果齐发，标 1 只用一次'],
]

class SettingScene {
  constructor(rm, audio, onNavigate) {
    this.rm = rm
    this.audio = audio
    this.onNavigate = onNavigate
  }
  show(params = {}) {
    this.guide = !!params.guide
    this.devicesPage = false
    this.fromGame = !!params.fromGame
    this.level = params.level || 1
    this.daily = params.daily || 0
    this.elapsed = 0
  }
  hide() {}
  onTouchStart() {}
  onTouchEnd(x, y) {
    if (this.guide && contains(PAGE, x, y)) {
      this.devicesPage = !this.devicesPage
      this.audio.playSound('box')
      return
    }
    if (!this.guide && this.fromGame && contains(BOOK, x, y)) {
      this.guide = this.devicesPage = true
      this.audio.playSound('box')
      return
    }
    const goBack = this.guide ? CLOSE : BACK
    if (contains(goBack, x, y)) {
      this.audio.playSound('hit')
      if (this.fromGame && this.guide) this.guide = false
      else if (this.fromGame) this.onNavigate('game', { level: this.level, resume: true })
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
    drawAvatar(ctx, this.rm.images?.avatar, 320, 78, 48)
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
      button(ctx, BOOK, '机关与怪物图鉴', 'teal', 31)
      return
    } else {
      const d = data || {}
      const stars = Object.entries(d.levelStars || {}).reduce((n, [k, v]) => n + (k <= CAMPAIGN_LENGTH ? v : 0), 0)
      star(ctx, 137, 531, 23)
      label(ctx, '主线星星   ' + stars + ' / ' + CAMPAIGN_LENGTH * 3, 352, 533, 29, INK)
      label(ctx, '最高分 ' + (d.bestScore || 0) + '    最高连击 ' + (d.bestCombo || 0), 320, 594, 26, INK)
    }
    label(ctx, '点地面走位，点或滑动木箱推出', 320, 683, 25, INK)
    label(ctx, '无伤过关，或只受伤一次并打出三连击可得三星', 320, 729, 21, INK)
  }
  drawGuide(ctx) {
    panel(ctx, 33, 39, 574, 894)
    label(ctx, this.devicesPage ? '机关图鉴' : '怪物图鉴', 318, 111, 47, INK)
    button(ctx, CLOSE, null, 'cream')
    icon(ctx, 'close', 539, 107, 20)
    button(ctx, PAGE, this.devicesPage ? '查看怪物与道具' : '查看地洞与机关', 'teal', 30)
    if (this.devicesPage) {
      DEVICES.forEach(([device, name, hint], i) => {
        const y = 168 + 79 * i
        box(ctx, 64, y, 512, 74, 21, i % 2 ? '#f6d59d' : '#fff3ce')
        if (device) drawPlate(ctx, 112, y + 37, device)
        else drawPortal(ctx, 112, y + 37, 2, true, false, this.elapsed)
        label(ctx, name, 191, y + 39, 24, INK)
        label(ctx, hint, 398, y + 39, 21, '#764134')
      })
      label(ctx, '踩下触发，重复机关冷却 15 秒后可再次踩下', 320, 757, 22, INK)
      label(ctx, '击退怪物或打碎木箱，也可能掉落新机关', 320, 789, 21, '#764134')
      return
    }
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
    label(ctx, '生命带入下一关，最多 5 颗心，阵亡重试有 3 颗', 320, 796, 20, INK)
  }
}
module.exports = { SettingScene }
