const STORAGE_KEY = 'ofb_game_data'
const integer = (value, fallback, min, max) => Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : fallback

function normalizeData(raw = {}) {
  if (!raw || typeof raw !== 'object') raw = {}
  const levelStars = {}
  if (raw.levelStars && typeof raw.levelStars === 'object') {
    for (const [level, stars] of Object.entries(raw.levelStars)) {
      if (/^[1-9]\d*$/.test(level) && Number(level) <= 10000) levelStars[level] = integer(stars, 0, 0, 3)
    }
  }
  const unlockedLevel = integer(raw.unlockedLevel, 1, 1, 10000)
  return {
    controlMode: raw.controlMode === 'gamepad' ? 'gamepad' : 'finger',
    currentLevel: integer(raw.currentLevel, 1, 1, unlockedLevel),
    unlockedLevel, blood: integer(raw.blood, 3, 1, 3),
    boxProp: integer(raw.boxProp, 0, 0, 999), levelStars,
    endlessLevel: integer(raw.endlessLevel, Math.max(31, unlockedLevel), 31, 10000),
    endlessStars: integer(raw.endlessStars, levelStars[Math.max(31, unlockedLevel - 1)] || 0, 0, 3),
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
