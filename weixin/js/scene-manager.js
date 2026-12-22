const { drawProgress } = require('./opening')
const { MainScene } = require('./main-scene')
const { GameScene } = require('./game-scene')
const { SettingScene } = require('./setting-scene')
const { contains, PAUSE } = require('./ui-controls')
const { inCircle, layoutControls, joystickDirection, drawVirtualControls } = require('./virtual-controls')
const { BARRIER, GAME_MODE } = require('./config')
const { backdrop, atmosphere } = require('./scenery')

class SceneManager {
  constructor(canvas, ctx, rm, audio, storage) {
    this.canvas = canvas
    this.ctx = ctx
    this.rm = rm
    this.touches = new Map()
    this.currentSceneName = ''
    this.resize()
    const navigate = (scene, params) => this.showScene(scene, params)
    this.scenes = {
      main: new MainScene(rm, audio, navigate, storage),
      game: new GameScene(rm, audio, storage, navigate),
      setting: new SettingScene(rm, audio, navigate),
    }
  }

  showScene(name, params = {}) {
    if (!this.scenes[name]) return
    this.cancelInput()
    if (this.currentScene && !(name === 'setting' && params.fromGame)) this.currentScene.hide()
    this.currentSceneName = name
    this.currentScene = this.scenes[name]
    this.currentScene.show(params)
    this.layout()
  }

  update(dt) {
    const s = this.currentScene
    if (!s) return
    const { state, floorIndex } = s
    s.update(dt)
    if (s.state !== state || s.floorIndex !== floorIndex) this.touches.clear()
    else if (s.stunTime > 0) {
      for (const [id, touch] of this.touches) if (touch.kind !== 'pause') this.touches.delete(id)
    }
  }

  beginFrame() {
    const { ctx } = this
    ctx.save()
    ctx.scale(this.dpr, this.dpr)
    ctx.translate(this.offsetX, this.offsetY)
    ctx.scale(this.scale, this.scale)
    ctx.imageSmoothingEnabled = true
  }

  renderLoading(progress, failed, art) {
    this.beginFrame()
    backdrop(this.ctx, art, this.view)
    drawProgress(this.ctx, progress, failed)
    this.ctx.restore()
  }

  render() {
    if (!this.currentScene) return
    const { ctx, view, currentScene: scene, controlLayout: pads } = this
    const { game } = this.scenes
    this.beginFrame()
    const content = pads ? game : this.scenes.main
    backdrop(ctx, this.rm.images, view, pads && game.theme)
    atmosphere(ctx, view, pads && game.theme, content.elapsed || 0)
    if (pads) {
      game.render(ctx, view)
      const playing = game.state === 'playing' || game.state === 'theme-preview'
      if (playing && scene === game) {
        ctx.save()
        ctx.scale(1 / this.scale, 1 / this.scale)
        ctx.translate(-this.offsetX, -this.offsetY)
        drawVirtualControls(ctx, pads, game.manualDirection, this.held('strike'))
        ctx.restore()
      }
    } else this.scenes.main.render(ctx)
    if (scene === this.scenes.setting) scene.render(ctx, view, this.scenes.main.data)
    ctx.restore()
  }

  held(kind) {
    for (const touch of this.touches.values()) if (touch.kind === kind) return true
    return false
  }

  cancelInput() {
    this.touches.clear()
    this.currentScene?.onTouchCancel?.()
  }

  touchRegion(x, y, sx, sy) {
    if (this.currentSceneName === 'game' && this.currentScene.state === 'playing') {
      if (contains(PAUSE, x, y)) return 'pause'
      if (this.currentScene.stunTime > 0) return 'ignore'
      for (const kind of ['joystick', 'strike']) if (inCircle(this.controlLayout[kind], sx, sy)) return kind
      return x >= 0 && x <= 640 && y >= 110 && y <= 830 ? 'board' : 'ignore'
    }
    return x >= 0 && x <= 640 && y >= 0 && y <= 960 ? 'scene' : 'ignore'
  }

  // Keep touch ownership through a drag. Acquiring a thumb pad cancels a pending
  // board gesture. A fresh tap can reclaim motion once both thumbs are up.
  handleTouch(type, sx, sy, id) {
    const s = this.currentScene
    if (!s) return
    if (type === 'cancel' && id === undefined) {
      this.cancelInput()
      return
    }
    id = id ?? 0
    const x = (sx - this.offsetX) / this.scale,
      y = (sy - this.offsetY) / this.scale
    const j = this.controlLayout?.joystick
    if (type === 'start') {
      const kind = this.touchRegion(x, y, sx, sy)
      if (this.touches.has(id) || kind === 'ignore' || this.held(kind)) return
      if (kind === 'board' && (this.held('joystick') || this.held('strike'))) return
      const touch = { kind, state: s.state, x, y, floor: s.floorIndex }
      this.touches.set(id, touch)
      if (kind === 'joystick' || kind === 'strike') {
        for (const [key, t] of this.touches) if (t.kind === 'board') this.touches.delete(key)
        s.setControlMode('gamepad', false)
        s.aim = null
        if (kind === 'joystick') s.setManualDirection(joystickDirection(j, sx, sy))
        else s.manualStrike()
      } else {
        if (kind === 'board' && s.gameMode === GAME_MODE.NORMAL) {
          const cell = s.pickCell(x, y)
          const b = s.getBarrierAt(cell.col, cell.row)
          if (b?.type === BARRIER.BOX && !b.moving) touch.box = b
        }
        s.onTouchStart(x, y)
      }
      return
    }
    const t = this.touches.get(id)
    if (!t) return
    if (t.state !== s.state || t.floor !== s.floorIndex) {
      this.touches.delete(id)
      return
    }
    if (type === 'move') {
      if (t.kind === 'joystick') s.setManualDirection(joystickDirection(j, sx, sy, s.manualDirection))
      else if (t.box) s.aim = aim(t, x, y)
      return
    }
    this.touches.delete(id)
    if (t.kind === 'joystick') {
      if (type === 'end') s.releaseManual()
      else s.setManualDirection(null)
      return
    }
    if (t.kind === 'strike') return
    if (t.kind === 'board') s.aim = null
    if (type === 'cancel') {
      if (t.kind === 'scene') s.onTouchCancel?.()
      return
    }
    if (t.box) {
      const shot = aim(t, x, y)
      if (shot) {
        s.setControlMode('finger', false)
        s.swipeBox(t.box, shot.dx, shot.dy)
        return
      }
    }
    if (this.touchRegion(x, y, sx, sy) !== t.kind) {
      if (t.kind === 'scene') s.onTouchCancel?.()
      return
    }
    if (t.kind === 'board') s.setControlMode('finger', false)
    s.onTouchEnd(x, y)
  }

  resize() {
    this.cancelInput()
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    this.screenW = info.windowWidth
    this.screenH = info.windowHeight
    this.dpr = Math.max(1, Math.min(info.pixelRatio || 1, 3))
    const w = Math.round(this.screenW * this.dpr),
      h = Math.round(this.screenH * this.dpr)
    if (this.canvas.width !== w) this.canvas.width = w
    if (this.canvas.height !== h) this.canvas.height = h
    this.top = info.safeArea?.top || 0
    this.bottom = info.safeArea?.bottom || this.screenH
    try {
      const capsule = wx.getMenuButtonBoundingClientRect?.()
      if (capsule?.bottom > 0) this.top = Math.max(this.top, capsule.bottom + 8)
    } catch (_) {}
    this.layout()
  }

  layout() {
    const { top, bottom, screenW: w, screenH: h } = this
    if (this.currentSceneName === 'game' || this.currentScene?.fromGame) {
      const pads = (this.controlLayout = layoutControls(w, top, bottom))
      this.scale = pads.scale
      this.offsetX = pads.offsetX
      this.offsetY = pads.offsetY
      const scene = this.scenes.game
      if (this.rm.loaded && wx.createCanvas) {
        if (!scene.groundCache) {
          const canvas = wx.createCanvas()
          const pen = canvas?.getContext('2d')
          if (pen) scene.groundCache = { canvas, pen }
        }
        const cache = scene.groundCache
        if (cache) {
          const width = Math.min(1536, Math.round(640 * this.scale * this.dpr))
          if (cache.canvas.width !== width || cache.canvas.height !== Math.round((width * 740) / 640)) {
            cache.canvas.width = width
            cache.canvas.height = Math.round((width * 740) / 640)
            cache.id = null
          }
        }
      }
    } else {
      this.controlLayout = null
      this.scale = Math.min(w / 640, Math.max(1, bottom - top) / 960)
      this.offsetX = (w - 640 * this.scale) / 2
      this.offsetY = top + (bottom - top - 960 * this.scale) * 0.68
    }
    this.view = {
      x: -this.offsetX / this.scale,
      y: -this.offsetY / this.scale,
      w: w / this.scale,
      h: h / this.scale,
      safeTop: (top - this.offsetY) / this.scale,
    }
  }

  suspend() {
    if (this.currentSceneName === 'game' && ['playing', 'climbing'].includes(this.currentScene.state)) {
      this.showScene('setting', {
        fromGame: true,
        level: this.currentScene.levelNum,
        daily: this.currentScene.daily,
      })
    }
  }
}

function aim(t, x, y) {
  const dx = x - t.x,
    dy = y - t.y
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return null
  return {
    box: t.box,
    dx: Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0,
    dy: Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy),
  }
}
module.exports = { SceneManager }
