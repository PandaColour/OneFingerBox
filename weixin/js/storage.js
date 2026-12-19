const { CAMPAIGN_LENGTH } = require('./campaign')
const { HERO_INIT_BLOOD, HERO_MAX_BLOOD } = require('./config')
const FIRST_ENDLESS = CAMPAIGN_LENGTH + 1
const STORAGE_KEY = 'ofb_game_data'
const integer = (value, fallback, min, max) => Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : fallback
const counter = n => integer(n, 0, 0, Number.MAX_SAFE_INTEGER)

function normalizeData(raw = {}) {
  if (!raw || typeof raw !== 'object') raw = {}
  const levelStars = {}
  if (raw.levelStars && typeof raw.levelStars === 'object') {
    for (const [level, stars] of Object.entries(raw.levelStars)) {
      if (/^[1-9]\d*$/.test(level) && Number(level) <= 10000) levelStars[level] = integer(stars, 0, 0, 3)
    }
  }
  // A legacy endless run at 35 resumes at stage 35 of the new route. Playing
  // an earlier stage in the old picker never costs a player their furthest save.
  const unlockedLevel = Math.max(integer(raw.unlockedLevel, 1, 1, 10000),
    raw.endlessLevel > 31 && !raw.version ? integer(raw.endlessLevel, 1, 1, 10000) : 1)
  return {
    version: 2,
    daily: { day:counter(raw.daily?.day), best:counter(raw.daily?.best), streak:counter(raw.daily?.streak) },
    controlMode: raw.controlMode === 'gamepad' ? 'gamepad' : 'finger',
    currentLevel: unlockedLevel, unlockedLevel,
    blood: Number.isInteger(raw.blood) && raw.blood >= 1 && raw.blood <= HERO_MAX_BLOOD ? raw.blood : HERO_INIT_BLOOD,
    boxProp: integer(raw.boxProp, 0, 0, 999), levelStars,
    bestCombo: counter(raw.bestCombo), bestScore: counter(raw.bestScore), totalKills: counter(raw.totalKills),
    endlessLevel: Math.max(FIRST_ENDLESS, unlockedLevel),
    endlessStars: integer(raw.endlessStars, 0, 0, 3),
  }
}
function loadGameData() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEY)
    return normalizeData(typeof raw === 'string' && raw ? JSON.parse(raw) : raw)
  } catch (_) { return normalizeData() }
}

function saveGameData(data) {
  try {
    wx.setStorageSync(STORAGE_KEY, JSON.stringify(normalizeData(data)))
    return true
  } catch (error) {
    console.warn('无法保存游戏进度', error)
    if (wx.showToast) wx.showToast({ title: '进度保存失败，请检查存储空间', icon: 'none' })
    return false
  }
}

function resetGameData() {
  const data = normalizeData()
  saveGameData(data)
  return data
}

module.exports = { loadGameData, saveGameData, resetGameData, normalizeData }
