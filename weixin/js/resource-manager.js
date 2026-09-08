// Resource manager - loads images and provides sprite frame drawing
const { FRAMES_0, FRAMES_1, IMAGE_FILES } = require('./config')
const { THEME_IMAGE_FILES } = require('./themes')
const { extractThemeObjects } = require('./theme-art')

class ResourceManager {
  constructor() {
    this.images = {}
    this.loaded = false
    this.loadCount = 0
    this.theme = 'normal'
    this.totalCount = Object.keys(IMAGE_FILES).length + Object.keys(THEME_IMAGE_FILES).length
  }

  loadAll(onProgress = () => {}) {
    this.loadCount = 0
    this.loaded = false
    return Promise.all(Object.entries({ ...IMAGE_FILES, ...THEME_IMAGE_FILES }).map(([key, src]) => {
      return new Promise((resolve, reject) => {
        const img = wx.createImage()
        img.onload = () => {
          this.loadCount++
          onProgress(Math.round(this.loadCount / this.totalCount * 100))
          this.images[key] = img
          resolve()
        }
        img.onerror = () => reject(new Error('资源加载失败：' + src))
        img.src = src
      })
    })).then(() => {
      // Normalize isolated art once. Never sample UI/actors from generated art:
      // an old-alpha mask cannot remove a checkerboard painted into RGB.
      for (const theme of ['garden', 'ice', 'hell']) {
        const source = this.images[theme + '_objects'], cutout = wx.createCanvas()
        cutout.width = source.width; cutout.height = source.height
        const cutoutCtx = cutout.getContext('2d')
        cutoutCtx.drawImage(source, 0, 0)
        const pixels = cutoutCtx.getImageData(0, 0, source.width, source.height)
        const rects = extractThemeObjects(pixels)
        cutoutCtx.putImageData(pixels, 0, 0)
        this.images[theme + '_objects'] = cutout
        for (const sheet of ['sheet0', 'sheet1']) {
          const canvas = wx.createCanvas()
          canvas.width = 1024; canvas.height = sheet === 'sheet0' ? 1024 : 512
          const ctx = canvas.getContext('2d')
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(this.images[sheet], 0, 0)
          const frames = sheet === 'sheet0' ? FRAMES_0 : FRAMES_1
          for (const [name, bounds] of Object.entries(rects)) {
            const f = frames[name]
            if (!f) continue
            ctx.clearRect(f.x, f.y, f.w, f.h)
            ctx.drawImage(cutout, ...bounds, f.x, f.y, f.w, f.h)
          }
          this.images[theme + '_' + sheet] = canvas
        }
      }
      this.loaded = true
    })
  }

  getImage(key) { return this.images[this.theme + '_' + key] || this.images[key] }

  // Draw a sprite frame from sheet0
  drawFrame0(ctx, name, dx, dy, dw, dh) {
    const frame = FRAMES_0[name]
    const img = this.getImage('sheet0')
    if (!frame || !img) return
    ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, dx, dy, dw || frame.w, dh || frame.h)
  }

  // Draw a sprite frame from sheet1
  drawFrame1(ctx, name, dx, dy, dw, dh) {
    const frame = FRAMES_1[name]
    const img = this.getImage('sheet1')
    if (!frame || !img) return
    ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, dx, dy, dw || frame.w, dh || frame.h)
  }

  // Draw image directly (for backgrounds)
  drawPanel(ctx, x, y, width, height) {
    const f = FRAMES_0.level_container, img = this.getImage('sheet0')
    if (!img) return
    const srcX = [f.x, f.x + 25, f.x + 175], srcY = [f.y, f.y + 25, f.y + 175]
    const srcSize = [25, 150, 25]
    const dstX = [x, x + 25, x + width - 25], dstY = [y, y + 25, y + height - 25]
    const dstW = [25, width - 50, 25], dstH = [25, height - 50, 25]
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      ctx.drawImage(img, srcX[col], srcY[row], srcSize[col], srcSize[row], dstX[col], dstY[row], dstW[col], dstH[row])
    }
  }

  drawImage(ctx, key, dx, dy, dw, dh) {
    const img = this.getImage(key)
    if (!img) return
    if (dw !== undefined) {
      ctx.drawImage(img, dx, dy, dw, dh)
    } else {
      ctx.drawImage(img, dx, dy)
    }
  }
}

module.exports = { ResourceManager }
