// Scene manager - handles scene transitions
const { MainScene } = require('./main-scene')
const { LevelScene } = require('./level-scene')
const { GameScene } = require('./game-scene')
const { SettingScene } = require('./setting-scene')
const { THEMES, themeForLevel } = require('./themes')

class SceneManager {
  constructor(canvas, ctx, rm, audio, storage) {
    this.canvas = canvas
    this.ctx = ctx
    this.rm = rm
    this.audio = audio
    this.storage = storage

    this.scenes = {}
    this.currentScene = null
    this.currentSceneName = ''

    this.resize()

    // Create scenes
    const onNavigate = (scene, params) => this.showScene(scene, params)
    this.scenes = {
      main: new MainScene(rm, audio, onNavigate),
      level: new LevelScene(rm, audio, storage, onNavigate),
      game: new GameScene(rm, audio, storage, onNavigate),
      setting: new SettingScene(rm, audio, onNavigate),
    }
  }

  showScene(name, params) {
    if (!this.scenes[name]) return
    const pausing = name === 'setting' && params && params.fromGame && this.currentSceneName === 'game'
    if (this.currentScene && !pausing) {
      this.currentScene.hide()
    }
    this.currentSceneName = name
    this.currentScene = this.scenes[name]
    if (this.currentScene) {
      this.currentScene.show(params || {})
    }
  }

  update(dt) {
    if (this.currentScene) {
      this.currentScene.update(dt)
    }
  }

  render() {
    if (!this.currentScene) return

    const ctx = this.ctx
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    const theme = this.currentSceneName === 'game' ? this.currentScene.theme
      : this.currentSceneName === 'setting' && this.currentScene.fromGame ? themeForLevel(this.currentScene.level) : THEMES.normal
    ctx.fillStyle = theme?.letterbox || (theme || THEMES.normal).panel
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    ctx.save()
    ctx.scale(this.dpr, this.dpr)
    ctx.translate(this.offsetX, this.offsetY)
    ctx.scale(this.scale, this.scale)
    ctx.imageSmoothingEnabled = false
    ctx.beginPath()
    ctx.rect(0, 0, 640, 960)
    ctx.clip()

    this.currentScene.render(ctx)

    ctx.restore()
  }

  // Convert screen touch to design coordinates and forward to scene
  handleTouch(type, screenX, screenY) {
    if (!this.currentScene) return
    if (type === 'cancel') {
      if (this.currentScene.onTouchCancel) this.currentScene.onTouchCancel()
      return
    }

    const designX = (screenX - this.offsetX) / this.scale
    const designY = (screenY - this.offsetY) / this.scale

    if (designX < 0 || designX > 640 || designY < 0 || designY > 960) return

    if (type === 'start') {
      this.currentScene.onTouchStart(designX, designY)
    } else {
      this.currentScene.onTouchEnd(designX, designY)
    }
  }

  resize() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    this.screenW = info.windowWidth
    this.screenH = info.windowHeight
    this.dpr = Math.max(1, Math.min(info.pixelRatio || 1, 3))
    this.canvas.width = Math.round(this.screenW * this.dpr)
    this.canvas.height = Math.round(this.screenH * this.dpr)
    let top = info.safeArea ? info.safeArea.top : 0
    const bottom = info.safeArea ? info.safeArea.bottom : this.screenH
    try {
      const capsule = wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect()
      if (capsule && capsule.bottom > 0) top = Math.max(top, capsule.bottom + 8)
    } catch (_) {}
    this.scale = Math.min(this.screenW / 640, Math.max(1, bottom - top) / 960)
    this.offsetX = (this.screenW - 640 * this.scale) / 2
    this.offsetY = top + (bottom - top - 960 * this.scale) / 2
  }

  suspend() {
    if (this.currentSceneName === 'game' && this.currentScene.state === 'playing') {
      this.showScene('setting', { fromGame: true, level: this.currentScene.levelNum })
    }
  }
}

module.exports = { SceneManager }
