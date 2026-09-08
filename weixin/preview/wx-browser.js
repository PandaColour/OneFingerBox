// Development only; never part of the uploaded game package.
const listeners = {}
const emit = (name, data) => (listeners[name] || []).forEach(fn => fn(data))
const on = name => callback => { (listeners[name] ||= []).push(callback) }
const audioElements = new Set()
let screenCanvas
window.wx = {
  createCanvas() {
    const canvas = document.createElement('canvas')
    if (screenCanvas) return canvas // Match WeChat: subsequent canvases are offscreen.
    screenCanvas = canvas; document.body.append(canvas)
    const touch = event => ({ identifier: event.pointerId, clientX: event.clientX, clientY: event.clientY })
    canvas.onpointerdown = event => { canvas.setPointerCapture(event.pointerId); emit('touchStart', { touches: [touch(event)] }) }
    canvas.onpointerup = event => emit('touchEnd', { changedTouches: [touch(event)] })
    canvas.onpointercancel = event => emit('touchCancel', { changedTouches: [touch(event)] })
    return canvas
  },
  createImage: () => new Image(),
  getWindowInfo: () => ({ windowWidth: innerWidth, windowHeight: innerHeight, pixelRatio: devicePixelRatio, safeArea: { top: 0, bottom: innerHeight } }),
  getStorageSync: key => localStorage.getItem('ofb-preview:' + key),
  setStorageSync: (key, value) => localStorage.setItem('ofb-preview:' + key, value),
  onTouchStart: on('touchStart'), onTouchEnd: on('touchEnd'), onTouchCancel: on('touchCancel'),
  onHide: on('hide'), onShow: on('show'), onWindowResize: on('resize'),
  showShareMenu() {}, onShareAppMessage() {}, showToast: options => console.warn(options.title),
  createInnerAudioContext() {
    const element = new Audio(); audioElements.add(element)
    return {
      set src(value) { element.src = '/' + value },
      set loop(value) { element.loop = value }, set volume(value) { element.volume = value },
      play() { element.play().catch(() => {}) }, pause() { element.pause() },
      stop() { element.pause(); element.currentTime = 0 },
      destroy() { element.pause(); element.removeAttribute('src'); element.load(); audioElements.delete(element) },
      onEnded(fn) { element.addEventListener('ended', fn) }, onError(fn) { element.addEventListener('error', fn) },
    }
  }
}
// Resources use package-relative URLs in WeChat, absolute paths in preview.
const originalCreateImage = wx.createImage
wx.createImage = () => {
  const img = originalCreateImage()
  const setter = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src').set
  Object.defineProperty(img, 'src', { set(value) { setter.call(img, '/' + value) }, get() { return img.getAttribute('src') } })
  return img
}
window.addEventListener('resize', () => emit('resize'))
document.addEventListener('visibilitychange', () => emit(document.hidden ? 'hide' : 'show'))
document.addEventListener('pointerdown', () => { for (const audio of audioElements) if (audio.loop) audio.play().catch(() => {}) }, { once: true })
