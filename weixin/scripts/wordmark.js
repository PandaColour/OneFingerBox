// Original outlines for 冒 险 仓 库. Bake the bevels once so the mark has
// the same weight on iOS, Android and devices without a bold Chinese font.
const sharp = require('sharp')
const path = require('node:path')

const letters = [
  [81, 118, -9, 'M12 32V4H88V32M13 21H87M16 97V42H84V97M19 60H81M19 78H81M18 96H82'],
  [198, 105, -3, 'M4 96V7H29L20 39Q42 74 16 74M38 32Q55 20 65 4Q76 20 97 31M48 39H84M42 60L47 74M63 57L67 70M92 56L81 85M34 93H95'],
  [320, 105, 4, 'M4 41Q33 28 50 4Q69 24 96 36M27 42H76L73 59Q72 68 53 65M28 44V81Q28 92 43 92H75Q88 92 89 76'],
  [439, 118, 10, 'M54 4L59 13M6 91Q16 75 16 51V17H93M30 36H87M50 28L35 57H89M65 47V97M25 76H96'],
]

const gradients = {
  depth: ['#164664', '#08344e', '#0f4261'],
  trim: ['#ffffca', '#ffb031', '#e98509', '#ffd45d'],
  body: ['#883419', '#a44313', '#782716'],
  face: ['#fff', '#fffef1', '#fff9bb', '#ffde56', '#ffad17'],
  wing: ['#fff', '#fff7c9', '#ffc352'],
  stone: ['#befefa', '#23e7eb', '#04a6c4', '#08788b'],
}
function gradient([id, colors]) {
  return `<linearGradient id="${id}" x2="0%" y2="100%">${colors.map(
    (color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`
  ).join('')}</linearGradient>`
}

function layer(color, width, dy) {
  const paint = color[0] === '#' ? color : 'url(#' + color + ')'
  return letters.map(([x, y, angle, d], i) => {
    const w = width + (width <= 16 ? [-3, -1, 3, -1][i] : [0, 2, 6, 1][i])
    return `<path d="${d}" transform="translate(${x} ${y + dy}) rotate(${angle}) translate(-50 -50)" stroke="${paint}" stroke-width="${w}"/>`
  }).join('')
}

function wing(side) {
  return `<g transform="scale(${side} 1)" stroke="#8c4119" stroke-width="2" fill="url(#wing)">
    <path d="M12 2L49 5Q43 28 10 12Z"/>
    <path d="M15 -7L62 -8Q57 13 14 6Z"/>
    <path d="M12 -15Q41 -18 77 -24Q74 -1 21 -3L12 -2Z"/>
    <path fill="#fff" stroke="none" d="M23 -14L74 -22Q73 -19 69 -17Z"/>
  </g>`
}
function glint(x, y, r) {
  return `<path fill="white" transform="translate(${x} ${y}) scale(${r / 10})" d="M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13"/>`
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1560" height="612" viewBox="0 0 520 204">
  <defs>${Object.entries(gradients).map(gradient).join('')}</defs>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    ${layer('depth', 39, 9)}
    ${layer('depth', 39, 0)}
    ${layer('trim', 32, 5)}
    ${layer('body', 28, 4)}
    ${layer('body', 27, 0)}
    ${layer('#dc6916', 16, 3)}
    ${layer('#fffce4', 13, -1.5)}
    ${layer('face', 14, 0)}
  </g>
  <g transform="translate(260 33)">
    ${wing(1)}${wing(-1)}
    <circle r="26" fill="url(#trim)" stroke="#894414" stroke-width="3"/>
    <circle r="20" fill="url(#stone)" stroke="#914616" stroke-width="2"/>
    <path fill="#fff" opacity=".27" d="M-17 -6Q-8 -25 10 -14Q5 -5 -17 -6"/>
    <circle cx="-7" cy="-9" r="5" fill="white"/>
    ${glint(16, -9, 9)}
  </g>
  ${glint(22, 84, 16)}${glint(40, 66, 6)}${glint(476, 171, 12)}
</svg>`
sharp(Buffer.from(svg))
  .resize(1300)
  .png({ palette: true, dither: 0, effort: 9 })
  .toFile(path.resolve(__dirname, '../assets/wordmark.png'))
