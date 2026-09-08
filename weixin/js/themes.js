const THEMES = {
  normal: { id: 'normal', name: '正常', title: '翠野森林', accent: '#c5e57a', ink: '#edf6d6', panel: '#203e2d', border: '#6b9148', floor: '#e8dca4' },
  garden: { id: 'garden', name: '花园', title: '繁花庭园', accent: '#e2f394', ink: '#fbffdd', panel: '#355d29', border: '#92be4f', floor: '#d7ec9a', letterbox: '#e8f3c5', resultOverlay: 'rgba(236,247,205,0.82)', resultInk: '#355d29' },
  ice: { id: 'ice', name: '冰雪', title: '霜雪之境', accent: '#a6edff', ink: '#effbff', panel: '#465d95', border: '#91cfe2', floor: '#edf9ff', letterbox: '#e3f5ff', resultOverlay: 'rgba(231,245,255,0.82)', resultInk: '#465d95' },
  hell: { id: 'hell', name: '地狱', title: '熔火深域', accent: '#ffb454', ink: '#fff0dd', panel: '#493339', border: '#ec7048', floor: '#493c42', letterbox: '#30272f', resultOverlay: 'rgba(35,23,32,0.78)', resultInk: '#fff0dd' },
}

function themeForLevel(level) {
  const n = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1
  return THEMES[['normal', 'garden', 'ice', 'hell'][Math.floor((n - 1) / 2) % 4]]
}

// Only backgrounds and isolated obstacles are generated; UI/actors stay original.
const THEME_IMAGE_FILES = {}
for (const theme of ['garden', 'ice', 'hell']) {
  for (const key of ['objects', 'game_bg']) THEME_IMAGE_FILES[theme + '_' + key] = `assets/themes/${theme}-${key}.png`
}

module.exports = { THEMES, themeForLevel, THEME_IMAGE_FILES }
