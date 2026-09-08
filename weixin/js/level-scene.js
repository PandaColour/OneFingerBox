const { DESIGN_W, DESIGN_H } = require('./config')
const { themeForLevel } = require('./themes')
const { LEVEL_CONTROLS: BUTTONS, contains, drawControl } = require('./ui-controls')
class LevelScene {
  constructor(rm, audio, storage, onNavigate) {
    this.rm = rm; this.audio = audio; this.storage = storage; this.onNavigate = onNavigate
    this.page = 1; this.perPage = 20; this.totalPages = 2; this.swipeThreshold = 50
  }
  show(params = {}) {
    this.data = this.storage.loadGameData()
    if (!params.resume) this.page = this.data.currentLevel > 20 ? 2 : 1
    this.audio.playBGM()
  }
  hide() {}
  buttonPosition(i) {
    if (this.page === 2 && i === 10) return { x: 260, y: 470 }
    return { x: 40 + (i % 5) * 110, y: 230 + Math.floor(i / 5) * 120 }
  }
  onTouchStart(x, y) { this._touchStartX = x; this._touchStartY = y }
  onTouchEnd(x, y) {
    const dx = x - this._touchStartX, dy = y - this._touchStartY
    if (Math.abs(dx) > this.swipeThreshold && Math.abs(dx) > Math.abs(dy)) {
      this.page = dx < 0 ? Math.min(2, this.page + 1) : Math.max(1, this.page - 1)
      this.audio.playSound('box'); return
    }
    if (contains(BUTTONS.left, x, y) || contains(BUTTONS.right, x, y)) {
      this.page = this.page === 1 ? 2 : 1
      this.audio.playSound('box'); return
    }
    if (contains(BUTTONS.setting, x, y)) {
      this.audio.playSound('hit'); this.onNavigate('setting', { fromScene: 'level' }); return
    }
    for (let i = 0; i < this.perPage; i++) {
      const n = (this.page - 1) * this.perPage + i + 1
      if (n > 31) break
      const { x: bx, y: by } = this.buttonPosition(i)
      if (x >= bx && x <= bx + 100 && y >= by && y <= by + 100) {
        if (n <= this.data.unlockedLevel) {
          this.audio.playSound('hit')
          this.onNavigate('game', { level: n === 31 ? this.data.endlessLevel || 31 : n })
        }
        return
      }
    }
  }
  update() {}
  render(ctx) {
    this.rm.theme = 'normal'
    this.rm.drawImage(ctx, 'main_bg', 0, 0, DESIGN_W, DESIGN_H)
    this.rm.drawPanel(ctx, 10, 130, 620, 600)
    drawControl(this.rm, ctx, BUTTONS.left); drawControl(this.rm, ctx, BUTTONS.right)
    ctx.fillStyle = '#fff'; ctx.font = '60px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(String(this.page), 320, 160)
    for (let i = 0; i < this.perPage; i++) {
      const n = (this.page - 1) * this.perPage + i + 1
      if (n > 31) break
      const level = n === 31 ? this.data.endlessLevel || 31 : n
      const { x, y } = this.buttonPosition(i)
      this.rm.theme = themeForLevel(level).id
      if (n <= this.data.unlockedLevel) {
        this.rm.drawFrame0(ctx, 'level_normal', x, y, 100, 100)
        ctx.fillStyle = '#fff'; ctx.font = '38px Arial'
        ctx.fillText(String(level), x + 50, y + 50)
        const stars = (n === 31 ? this.data.endlessStars : this.data.levelStars[n]) || 0
        const offsets = [[], [0], [-15, 15], [-20, 0, 20]][Math.min(3, stars)]
        for (const offset of offsets) this.rm.drawFrame0(ctx, 'level_star', x + 34 + offset, y + 74, 32, 32)
      } else this.rm.drawFrame0(ctx, 'level_lock', x, y, 100, 100)
    }
    this.rm.theme = 'normal'
    drawControl(this.rm, ctx, BUTTONS.setting)
  }
}
module.exports = { LevelScene }
