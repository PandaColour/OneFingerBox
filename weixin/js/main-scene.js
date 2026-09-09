// Main menu scene
const { DESIGN_W, DESIGN_H } = require('./config')
const { drawGameTitle } = require('./branding')

class MainScene {
  constructor(rm, audio, onNavigate) {
    this.rm = rm
    this.audio = audio
    this.onNavigate = onNavigate
    this.touchStart = null
  }

  show() {
    this.audio.playBGM()
  }

  hide() {}

  onTouchStart(x, y) {
    this.touchStart = { x, y }
  }

  onTouchEnd(x, y) {
    // Start button area
    const btnX = DESIGN_W / 2 - 121
    const btnY = 510
    const btnW = 243
    const btnH = 133

    if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
      this.audio.playSound('hit')
      this.onNavigate('level')
      return
    }

    // Settings button (top-right area)
    if (x >= DESIGN_W - 100 && x <= DESIGN_W && y >= 780 && y <= 880) {
      this.audio.playSound('hit')
      this.onNavigate('setting')
      return
    }
  }

  update(dt) {}

  render(ctx) {
    this.rm.theme = 'normal'
    // Background
    const bg = this.rm.images.main_bg
    if (bg && bg.width) {
      ctx.drawImage(bg, 0, 0, DESIGN_W, DESIGN_H)
    } else {
      ctx.fillStyle = '#4a8c3f'
      ctx.fillRect(0, 0, DESIGN_W, DESIGN_H)
    }

    // Public title replaces the old English atlas logo; use actual game actors.
    drawGameTitle(ctx, DESIGN_W / 2, 205)
    this.rm.drawFrame0(ctx, 'hero_down', 244, 270, 129, 118)
    this.rm.drawFrame0(ctx, 'box', 365, 293, 80, 95)

    // Start button
    this.rm.drawFrame0(ctx, 'main_startnormal', DESIGN_W / 2 - 121, 510, 243, 133)

    // Settings button
    this.rm.drawFrame1(ctx, 'setting_normal', DESIGN_W - 100, 780, 100, 100)
  }
}

module.exports = { MainScene }
