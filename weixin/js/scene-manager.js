// Scene manager - handles scene transitions
const { MainScene } = require('./main-scene')
const { LevelScene } = require('./level-scene')
const { GameScene } = require('./game-scene')
const { SettingScene } = require('./setting-scene')
const { THEMES, themeForLevel } = require('./themes')
const { MODE_SWITCH, inRect, inCircle, layoutControls, joystickDirection, drawVirtualControls } = require('./virtual-controls')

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
    this.touches = new Map()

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
    this.cancelInput()
    const pausing = name === 'setting' && params && params.fromGame && this.currentSceneName === 'game'
    if (this.currentScene && !pausing) {
      this.currentScene.hide()
    }
    this.currentSceneName = name
    this.currentScene = this.scenes[name]
    if (this.currentScene) {
      this.currentScene.show(params || {})
    }
    this.resize()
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

    if (this.controlLayout) {
      const game = this.scenes.game
      const enabled = this.currentSceneName === 'game' && game.state === 'playing' && game.controlMode === 'gamepad'
      ctx.save(); ctx.scale(this.dpr, this.dpr)
      drawVirtualControls(ctx, this.controlLayout, theme, enabled, game.manualDirection,
        [...this.touches.values()].some(t => t.kind === 'strike'))
      ctx.restore()
    }
  }

  cancelInput() {
    this.touches.clear()
    if (this.currentScene?.onTouchCancel) this.currentScene.onTouchCancel()
  }

  touchRegion(screenX, screenY) {
    const scene = this.currentScene
    const x = (screenX - this.offsetX) / this.scale, y = (screenY - this.offsetY) / this.scale
    if (this.currentSceneName === 'game' && scene.state === 'playing') {
      if (inRect(MODE_SWITCH, x, y)) return 'switch'
      if (inRect({ x: 270, y: 0, w: 100, h: 100 }, x, y)) return 'pause'
      if (this.controlLayout) {
        if (inCircle(this.controlLayout.joystick, screenX, screenY)) return scene.controlMode === 'gamepad' ? 'joystick' : 'ignore'
        if (inCircle(this.controlLayout.strike, screenX, screenY)) return scene.controlMode === 'gamepad' ? 'strike' : 'ignore'
      }
      if (scene.controlMode === 'gamepad') return 'ignore'
      return x >= 0 && x <= 640 && y >= 100 && y <= 960 ? 'board' : 'ignore'
    }
    return x >= 0 && x <= 640 && y >= 0 && y <= 960 ? 'scene' : 'ignore'
  }

  // Ownership is chosen at touch-start and kept even when a finger leaves the canvas.
  handleTouch(type, screenX, screenY, identifier) {
    if (!this.currentScene) return
    if (type === 'cancel' && identifier === undefined) { this.cancelInput(); return }
    const id = identifier === undefined ? 0 : identifier
    const scene = this.currentScene
    const designX = (screenX - this.offsetX) / this.scale
    const designY = (screenY - this.offsetY) / this.scale
    if (type === 'start') {
      if (this.touches.has(id)) return
      const kind = this.touchRegion(screenX, screenY)
      if (kind === 'ignore' || [...this.touches.values()].some(t => t.kind === kind)) return
      const touch = { kind, scene, state: scene.state, mode: scene.controlMode }
      this.touches.set(id, touch)
      if (kind === 'joystick') scene.setManualDirection(joystickDirection(this.controlLayout.joystick, screenX, screenY))
      else if (kind === 'strike') scene.manualStrike()
      else scene.onTouchStart(designX, designY)
      return
    }
    const touch = this.touches.get(id)
    if (!touch) return
    if (touch.scene !== scene || touch.state !== scene.state || touch.mode !== scene.controlMode) {
      this.touches.delete(id); return
    }
    if (type === 'move') {
      if (touch.kind === 'joystick') {
        // The circle gates acquisition only; a captured thumb can roam outside it.
        scene.setManualDirection(joystickDirection(this.controlLayout.joystick, screenX, screenY))
      }
      else if (touch.kind === 'strike' && !inCircle(this.controlLayout.strike, screenX, screenY)) {
        scene.pendingStrike = false; this.touches.delete(id)
      }
      return
    }
    if (type !== 'end' && type !== 'cancel') return
    this.touches.delete(id)
    if (touch.kind === 'joystick') {
      if (type === 'end') scene.releaseManual()
      else scene.setManualDirection(null)
      return
    }
    if (touch.kind === 'strike') { if (type === 'cancel') scene.pendingStrike = false; return }
    if (type === 'cancel' || this.touchRegion(screenX, screenY) !== touch.kind) return
    const mode = scene.controlMode
    scene.onTouchEnd(designX, designY)
    if (scene.controlMode !== mode) this.cancelInput()
  }

  resize() {
    this.cancelInput()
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
    if (this.currentSceneName === 'game' || (this.currentSceneName === 'setting' && this.currentScene.fromGame)) {
      this.controlLayout = layoutControls(this.screenW, top, bottom)
      this.scale = this.controlLayout.scale
      this.offsetX = this.controlLayout.offsetX
      this.offsetY = this.controlLayout.offsetY
    } else {
      this.controlLayout = null
      this.scale = Math.min(this.screenW / 640, Math.max(1, bottom - top) / 960)
      this.offsetX = (this.screenW - 640 * this.scale) / 2
      this.offsetY = top + (bottom - top - 960 * this.scale) / 2
    }
  }

  suspend() {
    if (this.currentSceneName === 'game' && this.currentScene.state === 'playing') {
      this.showScene('setting', { fromGame: true, level: this.currentScene.levelNum })
    }
  }
}

module.exports = { SceneManager }
