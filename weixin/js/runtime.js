const { ResourceManager } = require('./resource-manager')
const { AudioManager } = require('./audio-manager')
const { SceneManager } = require('./scene-manager')
const storage = require('./storage')
const { SHARE_TITLE } = require('./branding')

function startGame() {
  const canvas = wx.createCanvas()
  const ctx = canvas.getContext('2d')
  const rm = new ResourceManager()
  const audio = new AudioManager()
  audio.init()
  const scenes = new SceneManager(canvas, ctx, rm, audio, storage)
  let ready = false, loading = false, failed = false, hidden = false
  let progress = 0, lastTime = Date.now()
  const activeTouches = new Set()

  const touchId = touch => touch.identifier === undefined ? 0 : touch.identifier
  const changedOrActiveTouches = event => event.changedTouches === undefined ? (event.touches || []) : event.changedTouches

  function cancelAllTouches() {
    if (!activeTouches.size) return
    activeTouches.clear()
    scenes.handleTouch('cancel')
  }

  // Only decoded opening art is needed before the full image set is ready.
  const cover = {}
  let loadingChanged = true

  async function load() {
    if (loading || ready) return
    loading = true; failed = false; progress = 0; loadingChanged = true
    try {
      await rm.loadAll((value, key, image) => {
        if (failed || ready) return
        if (key === 'depot' || key === 'wordmark' || key === 'avatar') cover[key] = image
        progress = value
        loadingChanged = true
      })
      ready = true
      scenes.showScene('main')
    } catch (error) {
      failed = true
      console.error(error.message)
      loadingChanged = true
    } finally { loading = false }
  }

  function frame() {
    const now = Date.now()
    const dt = Math.max(0, Math.min(now - lastTime, 50))
    lastTime = now
    if (ready && !hidden) {
      // Short steps keep collision checks reliable even on a slow frame.
      for (let rest = dt; rest > 0; rest -= 16) scenes.update(Math.min(rest, 16))
      scenes.render()
    } else if (!hidden && loadingChanged) {
      // Coalesce image completions. A cached start can land directly on the menu.
      scenes.renderLoading(progress, failed, cover)
      loadingChanged = false
    }
    requestAnimationFrame(frame)
  }
  wx.onTouchStart(event => {
    if (hidden) return
    for (const touch of changedOrActiveTouches(event)) {
      const identifier = touchId(touch)
      if (activeTouches.has(identifier)) continue
      activeTouches.add(identifier)
      if (ready) scenes.handleTouch('start', touch.clientX, touch.clientY, identifier)
    }
  })
  if (wx.onTouchMove) wx.onTouchMove(event => {
    if (hidden || !ready) return
    for (const touch of changedOrActiveTouches(event)) {
      const identifier = touchId(touch)
      if (activeTouches.has(identifier)) scenes.handleTouch('move', touch.clientX, touch.clientY, identifier)
    }
  })
  wx.onTouchEnd(event => {
    if (hidden) return
    for (const touch of event.changedTouches || []) {
      const identifier = touchId(touch)
      if (!activeTouches.delete(identifier)) continue
      if (failed) { load(); continue }
      if (ready) scenes.handleTouch('end', touch.clientX, touch.clientY, identifier)
    }
  })
  if (wx.onTouchCancel) wx.onTouchCancel(event => {
    const changedTouches = event && event.changedTouches
    if (!changedTouches || !changedTouches.length) {
      activeTouches.clear()
      scenes.handleTouch('cancel')
      return
    }
    if (hidden) return
    for (const touch of changedTouches) {
      const identifier = touchId(touch)
      if (!activeTouches.delete(identifier)) continue
      if (ready) scenes.handleTouch('cancel', touch.clientX, touch.clientY, identifier)
    }
  })
  if (wx.onHide) wx.onHide(() => {
    hidden = true; cancelAllTouches(); scenes.suspend(); audio.suspend()
  })
  if (wx.onShow) wx.onShow(() => {
    hidden = false; lastTime = Date.now(); audio.resume(); scenes.resize()
    loadingChanged = true
  })
  if (wx.onWindowResize) wx.onWindowResize(() => { cancelAllTouches(); scenes.resize(); loadingChanged = true })
  if (wx.showShareMenu) wx.showShareMenu({ menus: ['shareAppMessage'] })
  if (wx.onShareAppMessage) wx.onShareAppMessage(() => ({ title: SHARE_TITLE }))
  load()
  requestAnimationFrame(frame)
  return { canvas, scenes, audio, get ready() { return ready } }
}

module.exports = { startGame }
