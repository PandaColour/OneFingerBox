// Audio manager - handles music and sound effects
const { AUDIO_FILES } = require('./config')

class AudioManager {
  constructor() {
    this.musicEnabled = true
    this.soundEnabled = true
    this.bgm = null
    this.sounds = new Set()
    this.suspended = false
  }

  init() {
    // Load settings from storage
    try {
      const data = wx.getStorageSync('ofb_settings')
      if (data) {
        const settings = JSON.parse(data)
        this.musicEnabled = settings.musicEnabled !== false
        this.soundEnabled = settings.soundEnabled !== false
      }
    } catch (e) {
      // ignore
    }
  }

  saveSettings() {
    try {
      wx.setStorageSync('ofb_settings', JSON.stringify({
        musicEnabled: this.musicEnabled,
        soundEnabled: this.soundEnabled,
      }))
    } catch (e) {
      // ignore
    }
  }

  playBGM(volume = 0.4) {
    if (!this.musicEnabled) return
    if (this.bgm) {
      this.bgm.volume = volume
      if (!this.suspended) this.bgm.play()
      return
    }
    this.stopBGM()
    this.bgm = wx.createInnerAudioContext()
    this.bgm.src = AUDIO_FILES.backmusic
    this.bgm.loop = true
    this.bgm.volume = volume
    this.bgm.onError(() => {})
    if (!this.suspended) { try { this.bgm.play() } catch(e) {} }
  }

  stopBGM() {
    if (this.bgm) {
      this.bgm.stop()
      this.bgm.destroy()
      this.bgm = null
    }
  }

  playSound(name) {
    if (!this.soundEnabled || this.suspended) return
    const src = AUDIO_FILES[name]
    if (!src) return

    if (this.sounds.size >= 8) this.disposeSound(this.sounds.values().next().value)
    const audio = wx.createInnerAudioContext()
    this.sounds.add(audio)
    audio.src = src
    audio.volume = 0.8
    audio.onEnded(() => this.disposeSound(audio))
    audio.onError(() => this.disposeSound(audio))
    try { audio.play() } catch(e) { this.disposeSound(audio) }
  }

  disposeSound(audio) {
    if (!this.sounds.delete(audio)) return
    audio.stop()
    audio.destroy()
  }

  suspend() {
    this.suspended = true
    if (this.bgm) this.bgm.pause()
    for (const audio of this.sounds) this.disposeSound(audio)
  }

  resume() {
    this.suspended = false
    if (this.bgm && this.musicEnabled) this.bgm.play()
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled
    if (!this.musicEnabled) {
      this.stopBGM()
    }
    this.saveSettings()
    return this.musicEnabled
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled
    if (!this.soundEnabled) for (const audio of this.sounds) this.disposeSound(audio)
    this.saveSettings()
    return this.soundEnabled
  }
}

module.exports = { AudioManager }
