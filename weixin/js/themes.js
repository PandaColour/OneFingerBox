// Palette, atlas row and scenery key travel together through pause and results.
const THEMES = {
  normal: {
    id: 'normal',
    row: 0,
    title: '翠风森林',
    panel: '#164d49',
    edge: '#753b23',
    trim: '#ffc65f',
    accent: '#bcf976',
  },
  garden: {
    id: 'garden',
    row: 1,
    title: '樱花庭院',
    panel: '#652f59',
    edge: '#872a48',
    trim: '#ffa999',
    accent: '#ffd3da',
  },
  ice: {
    id: 'ice',
    row: 2,
    title: '极光雪境',
    panel: '#1d3373',
    edge: '#27479c',
    trim: '#70e9ff',
    accent: '#98fbff',
  },
  hell: {
    id: 'hell',
    row: 3,
    title: '熔火地狱',
    panel: '#4a1e37',
    edge: '#561528',
    trim: '#ff672c',
    accent: '#ffbc56',
  },
}
const sequence = Object.values(THEMES)
function themeForLevel(level) {
  const n = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1
  return sequence[Math.floor((n - 1) / 2) % sequence.length]
}
module.exports = { THEMES, themeForLevel }
