const { ResourceManager } = require('./resource-manager')
const { AudioManager } = require('./audio-manager')
const { SceneManager } = require('./scene-manager')
const storage = require('./storage')

function startGame() {
  const canvas = wx.createCanvas()
  const ctx = canvas.getContext('2d')
  const rm = new ResourceManager()
  const audio = new AudioManager()
  audio.init()
  const scenes = new SceneManager(canvas, ctx, rm, audio, storage)
  let ready = false, loading = false, failed = false, hidden = false
  let progress = 0, lastTime = Date.now(), activeTouch = null

  function drawLoading() {
    ctx.save()
    ctx.fillStyle = '#204f36'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.scale(scenes.dpr, scenes.dpr)
    const x = scenes.screenW / 2, y = scenes.screenH / 2
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'
    ctx.font = failed ? '52px sans-serif' : '26px sans-serif'
    ctx.fillText(failed ? '↻' : progress + '%', x, y)
    ctx.fillStyle = '#90c34a'; ctx.fillRect(x - 100, y + 25, 200 * progress / 100, 6)
    ctx.restore()
  }

  async function load() {
    if (loading || ready) return
    loading = true; failed = false; progress = 0; drawLoading()
    try {
      await rm.loadAll(value => { progress = value; drawLoading() })
      ready = true
      scenes.showScene('main')
    } catch (error) {
      failed = true
      console.error(error.message)
      drawLoading()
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
    }
    requestAnimationFrame(frame)
  }
  wx.onTouchStart(event => {
    if (hidden || activeTouch !== null || !event.touches.length) return
    const touch = event.touches[0]
    activeTouch = touch.identifier === undefined ? 0 : touch.identifier
    if (ready) scenes.handleTouch('start', touch.clientX, touch.clientY)
  })
  wx.onTouchEnd(event => {
    if (activeTouch === null || hidden) return
    const touch = event.changedTouches.find(t => (t.identifier === undefined ? 0 : t.identifier) === activeTouch)
    if (!touch) return
    activeTouch = null
    if (failed) { load(); return }
    if (ready) scenes.handleTouch('end', touch.clientX, touch.clientY)
  })
  if (wx.onTouchCancel) wx.onTouchCancel(() => { activeTouch = null; scenes.handleTouch('cancel') })
  if (wx.onHide) wx.onHide(() => {
    hidden = true; activeTouch = null; scenes.suspend(); audio.suspend()
  })
  if (wx.onShow) wx.onShow(() => {
    hidden = false; lastTime = Date.now(); audio.resume(); scenes.resize()
    if (!ready) drawLoading()
  })
  if (wx.onWindowResize) wx.onWindowResize(() => { scenes.resize(); if (!ready) drawLoading() })
  if (wx.showShareMenu) wx.showShareMenu({ menus: ['shareAppMessage'] })
  if (wx.onShareAppMessage) wx.onShareAppMessage(() => ({ title: '一指推箱：用箱子击退怪物！' }))
  load()
  requestAnimationFrame(frame)
  return { canvas, scenes, audio, get ready() { return ready } }
}

module.exports = { startGame }
