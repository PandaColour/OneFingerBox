const { DESIGN_W, DESIGN_H } = require('./config')
const { themeForLevel } = require('./themes')
const { SETTING_CONTROLS: BUTTONS, contains, drawControl } = require('./ui-controls')
class SettingScene {
  constructor(rm, audio, onNavigate) {
    this.rm = rm; this.audio = audio; this.onNavigate = onNavigate
    this.fromGame = false; this.level = 1
  }
  show(params = {}) {
    this.fromGame = !!params.fromGame
    this.level = params.level || 1
    this.fromScene = params.fromScene === 'level' ? 'level' : 'main'
  }
  hide() {}
  onTouchStart() {}
  onTouchEnd(x, y) {
    if (contains(BUTTONS.music, x, y)) {
      if (this.audio.toggleMusic()) this.audio.playBGM()
    } else if (contains(BUTTONS.sound, x, y)) {
      this.audio.toggleSound(); this.audio.playSound('box')
    } else if (contains(BUTTONS.back, x, y)) {
      this.audio.playSound('hit')
      // CSettingScene::OnRestart pops settings; it does not replay the level.
      if (this.fromGame) {
        this.audio.stopBGM()
        this.onNavigate('game', { level: this.level, resume: true })
      } else this.onNavigate(this.fromScene, { resume: true })
    } else if (contains(BUTTONS.menu, x, y)) {
      this.audio.playSound('hit')
      this.onNavigate('level', { resume: this.fromScene === 'level' && !this.fromGame })
    }
  }
  update() {}
  render(ctx) {
    this.rm.theme = themeForLevel(this.fromGame ? this.level : 1).id
    this.rm.drawImage(ctx, this.fromGame ? 'game_bg' : 'main_bg', 0, 0, DESIGN_W, DESIGN_H)
    this.rm.drawPanel(ctx, 10, 130, 620, 600)
    drawControl(this.rm, ctx, BUTTONS.back)
    drawControl(this.rm, ctx, BUTTONS.menu)
    drawControl(this.rm, ctx, BUTTONS.music, this.audio.musicEnabled ? 'music_open' : 'music_close')
    drawControl(this.rm, ctx, BUTTONS.sound, this.audio.soundEnabled ? 'sound_open' : 'sound_close')
    // Desktop process-exit and contact text omitted; WeChat owns app exit.
  }
}
module.exports = { SettingScene }
