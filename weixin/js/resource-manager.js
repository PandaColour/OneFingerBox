const { IMAGE_FILES } = require('./config')

class ResourceManager {
  constructor() {
    this.images = {}
    this.loaded = false
    this.attempt = 0
  }

  async loadAll(onProgress = () => {}) {
    const attempt = ++this.attempt
    this.loaded = false
    const entries = Object.entries(IMAGE_FILES)
    let count = 0
    const images = {}
    await Promise.all(
      entries.map(
        ([key, src]) =>
          new Promise((resolve, reject) => {
            const img = wx.createImage()
            const finish = image => {
              if (image) images[key] = image
              if (attempt === this.attempt) onProgress(Math.round((++count / entries.length) * 100), key, image)
              resolve()
            }
            img.onload = () => finish(img)
            // The cosmetic portrait must never prevent a player from opening a save.
            img.onerror = () => key === 'avatar' ? finish(null) : reject(new Error('资源加载失败 ' + src))
            img.src = src
          })
      )
    )
    if (attempt === this.attempt) {
      this.images = images
      this.loaded = true
    }
  }
}

module.exports = { ResourceManager }
