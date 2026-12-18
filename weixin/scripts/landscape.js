// Original 2.5D scenery. Regenerate with Node and sharp (build-time only).
// Each theme has eight ground variants and eight solid / decorative sprites.
const path = require('node:path')
const sharp = require('sharp')
const output = path.join(__dirname, '../assets')
const grad = (id, ...stops) =>
  '<linearGradient id="' +
  id +
  '" x2="0" y2="1">' +
  stops.map((c, i) => '<stop offset="' + i / (stops.length - 1) + '" stop-color="#' + c + '"/>').join('') +
  '</linearGradient>'
const color = (c) => (c === '-' ? 'none' : c.startsWith('@') ? 'url(#' + c.slice(1) + ')' : '#' + c)
function shape(type, params, fill, outline = '-', width = 1, opacity = 1) {
  return (
    '<' +
    type +
    ' ' +
    params +
    ' fill="' +
    color(fill) +
    '" stroke="' +
    color(outline) +
    '" stroke-width="' +
    width +
    '" opacity="' +
    opacity +
    '"/>'
  )
}
const p = (d, ...style) => shape('path', 'd="' + d + '"', ...style)
const oval = (x, y, rx, ry, ...style) =>
  shape('ellipse', 'cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"', ...style)
const dot = (x, y, r, ...style) => oval(x, y, r, r, ...style)
const rect = (x, y, w, h, r, ...style) =>
  shape('rect', 'x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"', ...style)
const g = (trans, content) => '<g transform="' + trans + '">' + content + '</g>'
const put = (x, y, s, content) => g('translate(' + x + ' ' + y + ') scale(' + s + ')', content)
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const sparkle = (x, y, s) => put(x, y, s, p('M0 -9 Q1 0 6 0 Q0 1 0 9 Q-1 0 -6 0 Q0 -1 0 -9', 'fff'))
const flower = (x, y, s, c = 'fff9df') =>
  put(
    x,
    y,
    s,
    repeat(5, (i) => g('rotate(' + i * 72 + ')', oval(0, -4, 2.9, 4, c, 'b76068', 0.5))) +
      dot(0, 0, 3, 'ffbd2e', 'a76132', 1) +
      dot(-1, -1, 1, 'fff')
  )
let defs =
  grad('wood', 'ffed8b', 'ffb63d', 'dc641e') +
  grad('staves', 'b4541d', 'f29530', 'b54d18') +
  grad('top', 'ffef99', 'ffba43') +
  grad('iron', 'fff4d8', 'e09930', 'b4541d') +
  grad('stone', '9cbac3', '7493ab', '486584') +
  grad('leaf', 'cbef57', '69bf38', '248755') +
  grad('petal', 'fff3cd', 'ff9ba2', 'dc447f') +
  grad('snow', 'fff', 'caf7ff', '7bb4ed') +
  grad('ice', 'efffff', '43eaff', '4662cd') +
  grad('rock', '876581', '483552', '2b203a') +
  grad('lava', 'fffce3', 'ffce30', 'fe4b08', 'c3132f')
const floor = [
  ['6a9a50', 'd6f58c', 'afda69', 'a1ce5e', '8fc353', '679845'],
  ['c58872', 'fff6cc', 'ffe2ae', 'ffdfab', 'fac899', 'd88879'],
  ['4895ca', 'f3ffff', 'b1f0ff', 'a5e2ff', '7bcbf4', '61b4ef'],
  ['321d34', '92607a', '614863', '594362', '473350', '352139'],
]
function tile(t, k) {
  const [edge, lit, a, b, dark, shade] = floor[t]
  const key = 'tile' + t + k
  defs += grad(key, k % 2 ? a : b, k % 2 ? b : dark)
  let art =
    rect(0, 0, 90, 90, 0, edge) +
    rect(0, 1, 89, 89, 7, shade) +
    rect(0.5, 0.5, 89, 86, 6, lit) +
    rect(1, 3, 88, 83, 6, '@' + key)
  let seed = 52871 + k * 227
  const rnd = (n) => {
    seed = (seed * 48271) % 2147483647
    return (seed / 2147483647) * n
  }
  art += repeat(8, (i) =>
    oval(8 + rnd(74), 10 + rnd(70), 1 + rnd(3), 0.5 + rnd(1.4), i % 3 ? lit : shade, '-', 0, 0.29)
  )
  if (t === 0) {
    art += repeat(k % 3, () =>
      put(
        11 + rnd(64),
        20 + rnd(54),
        0.76 + rnd(0.46),
        p('M-8 1 L-13 -6 Q-6 -5 -3 -2 L-1 -11 L2 -2 Q6 -7 10 -7 L7 1Z', '80b850') +
          p('M-10 -6 L-5 -4 M-1 -10 L-2 -5 M7 -6 L4 -3', '-', 'f0fcad', 2)
      )
    )
    if (k > 5) art += dot(62, 62, 2, 'fff8d1') + dot(66, 58, 2, 'f9ffb0') + dot(19, 16, 1.9, 'fff')
  } else if (t === 1) {
    art += p('M6 33 L6 7 30 7 M81 55 L81 81 56 81', '-', 'fff7ca', 1.6, 0.53)
    if (k % 3)
      art += repeat((k % 3) + 1, () =>
        g(
          'translate(' + (12 + rnd(65)) + ' ' + (18 + rnd(54)) + ') rotate(' + rnd(360) + ')',
          p('M0 0 Q-7 -2 -5 -10 L-2 -9 L0 -12 Q5 -8 0 0Z', 'ff9f9b', 'ea8a85', 0.7, 0.79)
        )
      )
  } else if (t === 2) {
    art += p(
      k % 3 === 0
        ? 'M3 48 L44 4 H79 L7 79Z M37 84 L85 33 V41 L48 84Z'
        : 'M4 36 L34 4 H45 L5 46Z M52 84 L85 50 V80 L81 84Z',
      'fff',
      '-',
      1,
      0.28
    )
    art += p(
      k % 2 ? 'M82 5 L61 34 49 32 33 54 48 30 61 30Z' : 'M4 82 L9 42 30 39 56 8 32 42 12 46Z',
      'fff',
      '-',
      1,
      0.32
    )
    if (k % 3 === 0) art += sparkle(26, 24, 0.79) + sparkle(35, 32, 0.48)
  } else {
    art += p('M1 28 L12 7 36 3 12 22 6 44Z M67 84 L84 53 87 74 76 85Z', 'bb828b', '-', 0, 0.22)
    const d = ['M3 16 L18 29 10 39 13 52 6 39 14 30 3 22Z', 'M86 83 L73 70 73 59 51 46 77 57 78 70 86 76Z'][k % 2]
    if (k >= 4)
      art +=
        p(d, 'ff5124', 'd43837', 6, 0.45) +
        p(d, 'ffa22e', 'f5401a', 1) +
        p(k % 2 ? 'M88 80 L75 70 75 58' : 'M1 19 L16 29 8 39', '-', 'ffeb62', 1.6)
    if (k > 5) art += dot(21, 71, 1.8, 'ff8e47') + dot(28, 68, 1, 'ffdc68')
  }
  return art
}
function crate(t) {
  const ink = '652e21'
  let art = p('M6 27 L13 10 Q14 7 18 7 H72 Q76 7 77 10 L84 27 V80 Q84 85 79 85 H11 Q6 85 6 80Z', '@wood', ink, 4)
  art += p('M8 27 L15 11 Q16 9 19 9 H72 L82 27Z', '@top', 'ffeb8a', 2)
  art += p('M15 24 L20 13 H70 L75 24Z', 'dc721b', 'a74b1c', 1.6)
  art += p('M20 16 H70 M18 21 H72', '-', 'ffb73f', 2.8) + rect(7, 27, 76, 56, 4, '@wood', ink, 2.6)
  art += rect(15, 34, 60, 41, 2, '@staves', '954119', 3)
  for (const x of [29, 45, 61])
    art += p('M' + x + ' 37v37', '-', 'a54c19', 2) + p('M' + (x + 2) + ' 42v30', '-', 'ffbf48', 1.3)
  art += p('M9 30 H80 M9 34 V72 M17 78 H72', '-', 'fff1a0', 2)
  for (const [d, l] of [
    ['M17 34L73 75', 'M21 33 L74 71'],
    ['M17 75L73 34', 'M15 72 L69 32'],
  ]) {
    art += p(d, '-', '793419', 14) + p(d, '-', 'e48225', 10) + p(d, '-', 'ffc651', 7) + p(l, '-', 'fff4a5', 2)
  }
  for (const x of [13, 77])
    for (const y of [33, 77]) {
      art +=
        rect(x - 5.5, y - 5.5, 11, 11, 2, ['@iron', '@iron', '@snow', '@rock'][t], ink, 1.6) +
        dot(x, y, 2.3, ink) +
        dot(x - 0.7, y - 1, 1.2, 'fff7c2')
    }
  if (t === 0)
    art +=
      p('M15 15 Q4 15 6 6 Q17 5 16 13 Q18 4 29 5 Q27 16 15 15Z', '@leaf', '516834', 2) +
      p('M12 10 L16 14 22 10', '-', 'f0ff9d', 1.7)
  if (t === 1)
    art +=
      p('M10 17 Q8 5 27 6 Q26 20 10 17Z', '@leaf', '346747', 2) +
      flower(17, 13, 1.18, 'ffb7d5') +
      flower(29, 19, 0.73)
  if (t === 2)
    art +=
      p(
        'M6 25 Q5 19 11 16 Q10 7 22 7 Q30 1 42 7 Q49 4 56 7 Q78 3 79 17 Q88 24 81 28 Q77 32 73 28 Q72 45 66 35 V29 Q59 32 53 26 Q49 22 37 27 Q33 30 26 28 Q23 39 19 32 L19 28 Q7 33 6 25',
        '@snow',
        '4261a4',
        2.4
      ) + p('M14 17 Q24 12 33 15 M48 11 Q57 13 64 10', '-', 'fff', 4)
  if (t === 3)
    art +=
      p('M13 23 L16 9 H73 L78 23Z', '@rock', '442033', 2) +
      p('M16 20 L23 16 37 19 52 13 60 18 74 16', '-', 'f45921', 5) +
      p('M16 20 L23 16 37 19 52 13 60 18 74 16', '-', 'ffec56', 1.8)
  return art
}
function crystal(x, y, scale, angle, hot = false) {
  const ink = hot ? '44172e' : '3456a0',
    light = hot ? 'ff965d' : 'fff'
  return put(
    x,
    y,
    scale,
    g(
      'rotate(' + angle + ')',
      p('M0 0 L-14 -7 -15 -48 0 -70 15 -48 13 -7Z', hot ? '@lava' : '@ice', ink, 3) +
        p('M0 -68 L-13 -48 -5 -38 7 -49Z', light) +
        p('M-13 -48 L-5 -38 -5 -8 -13 -12Z', hot ? 'fd6723' : '70d9ff') +
        p('M7 -49 L14 -47 12 -9 6 -5Z', hot ? 'e33723' : '4b8ada') +
        p('M-6 -38 L7 -49 6 -36 -6 -19Z', light, '-', 0, 0.58) +
        p('M-6 -37 L-6 -13', '-', light, 2)
    )
  )
}
function rock(t) {
  const ink = ['374867', '864954', '2d5992', '2c1630'][t],
    glow = ['bdced3', 'ffc59b', 'dfffff', 'd78878'][t]
  let art = p(
    'M5 60 L13 35 27 22 55 17 73 30 85 64 78 75 51 83 18 79 5 72Z',
    t === 3 ? '@rock' : t === 2 ? '@ice' : '@stone',
    ink,
    3.5
  )
  art += p('M7 61 L16 35 29 24 54 19 71 31 57 45 25 48 16 62Z', glow, '-', 1, 0.85)
  art +=
    p('M16 62 L24 48 34 70 56 68 72 56 72 32 83 64 77 73 52 81 19 77Z', ink, '-', 0, 0.51) +
    p('M24 48 L37 52 46 48 56 47 71 33 M55 48 L52 60', '-', ink, 2.8)
  if (t === 2)
    art +=
      crystal(50, 53, 0.65, 18) +
      crystal(33, 49, 0.52, -18) +
      p('M8 48 Q11 28 19 31 Q31 18 49 31 Q69 24 75 40 Q71 49 57 45 Q47 55 32 46 Q9 54 8 48', '@snow', ink, 2.5) +
      sparkle(62, 22, 0.94)
  else if (t === 3) {
    const d = 'M15 32 L30 45 48 42 55 55 48 64 49 79 M54 55 L65 51 75 34'
    art +=
      p(d, '-', 'bb2039', 9) +
      p(d, '-', 'ff5924', 5) +
      p(d, '-', 'ffde54', 2.6) +
      p('M29 26 L45 22 56 25', '-', 'ff9d61', 3)
  } else {
    art +=
      p(
        'M10 43 Q13 24 24 26 Q30 12 47 19 Q65 13 73 28 Q80 40 64 39 Q55 49 46 40 Q42 55 33 43 Q25 45 22 40 Q15 49 10 43Z',
        '@leaf',
        '3c6749',
        2.7
      ) + p('M20 31 Q26 25 32 29 Q34 21 42 24 M49 22 Q53 20 58 22', '-', 'ecff97', 3.8)
    if (t === 1) art += flower(25, 29, 1.15, 'ffb0c1') + flower(51, 24, 1.55, 'ffced0') + flower(62, 36, 0.87)
  }
  return art
}
function pine(t) {
  const snow = t === 2,
    ink = snow ? '325785' : '235449'
  if (t === 3)
    return (
      crystal(48, 78, 1, -6, true) +
      crystal(37, 80, 0.67, -32, true) +
      crystal(57, 84, 0.72, 30, true) +
      sparkle(64, 38, 1.15)
    )
  let art = rect(36, 50, 19, 33, 5, '894429', '53303a', 3.5) + p('M41 68 V79', '-', 'dc8346', 4)
  for (let i = 0; i < 3; i++) {
    art += put(
      45,
      55 - i * 20,
      1 - i * 0.18,
      p(
        'M-38 3 Q-22 -9 -12 -36 Q0 -58 11 -36 Q23 -10 37 3 Q35 13 22 12 Q16 21 4 15 Q-6 22 -18 14 Q-34 16 -38 3Z',
        snow ? '437eb0' : '@leaf',
        ink,
        3.7
      ) +
        p(
          'M-34 1 Q-17 -16 -8 -38 Q0 -51 8 -38 Q21 -10 34 1 Q22 6 17 1 Q10 11 2 5 Q-7 11 -13 5 Q-28 10 -34 1',
          snow ? '@snow' : '@leaf'
        ) +
        p('M-23 -6 L-10 -22 M-9 -6 L-5 -13', '-', snow ? 'fff' : 'dfff91', 4.5)
    )
  }
  return art + (t === 1 ? flower(36, 22, 1.09) + flower(56, 48, 1.3, 'ff92ab') : snow ? sparkle(69, 34, 0.96) : '')
}
function bush(t, variant = 0) {
  if (t === 2)
    return (
      crystal(39, 79, 0.83, -28) +
      crystal(51, 77, 1.01, 4) +
      crystal(53, 83, 0.69, 36) +
      crystal(32, 82, 0.48, -10) +
      sparkle(27, 36, 0.88) +
      sparkle(63, 22, 1.22)
    )
  if (t === 3)
    return put(-2, 3, 0.92, rock(t)) + crystal(53, 72, 0.53, 14, true) + crystal(40, 75, 0.41, -24, true)
  const pink = t === 1,
    ink = pink ? '78314a' : '245444'
  return (
    rect(36, 48, 19, 36, 6, '9e4d2e', '623138', 3) +
    p('M40 60 V78', '-', 'e99645', 4) +
    p(
      'M12 63 Q0 52 10 37 Q6 18 26 18 Q34 0 50 10 Q67 4 72 24 Q88 24 82 44 Q92 59 70 67 Q58 84 40 74 Q20 81 12 63Z',
      pink ? '@petal' : '@leaf',
      ink,
      3.2
    ) +
    repeat(6, (i) =>
      put(
        [27, 52, 23, 68, 44, 43][i],
        [36, 41, 53, 48, 57, 24][i],
        i % 2 ? 0.82 : 1,
        p('M-15 4 Q-20 -9 -6 -11 Q5 -25 15 -11 Q25 -7 17 5 Q11 9 6 4 Q-4 14 -15 4', pink ? '@petal' : '@leaf') +
          p('M-8 -5 Q-3 -12 4 -10', '-', pink ? 'fff2d1' : 'd8fb80', 4)
      )
    ) +
    (variant ? flower(31, 43, 1.6) + flower(57, 53, 1.3, pink ? 'ffda84' : 'ffb1b1') + flower(54, 25, 1.22) : '')
  )
}
function mushrooms(t) {
  if (t > 1) return bush(t)
  return (
    put(
      2,
      12,
      0.96,
      p(
        'M9 64 Q14 36 26 53 Q25 31 45 55 Q59 36 62 54 Q82 37 83 62 Q66 80 40 73 Q15 78 9 64Z',
        '@leaf',
        '296042',
        3
      )
    ) +
    [
      [35, 70, 1.1],
      [59, 76, 0.67],
      [16, 77, 0.4],
    ]
      .map(([x, y, s]) =>
        put(
          x,
          y,
          s,
          rect(-11, -29, 22, 30, 9, 'fff4c6', '793a39', 3) +
            p('M-24 -26 C-24 -62 25 -66 25 -26 Q19 -11 -20 -19Z', t ? '@petal' : 'ed5042', '8d3433', 3) +
            oval(-9, -40, 6, 5, 'fff5da') +
            oval(11, -32, 5, 5, 'fff5da')
        )
      )
      .join('')
  )
}
function atlas(t) {
  const rows = [
    Array.from({ length: 8 }, (_, k) => tile(t, k)),
    [
      crate(t),
      rock(t),
      put(9, 17, 0.81, pine(t)),
      mushrooms(t),
      bush(t, 1),
      bush(t),
      put(12, 20, 0.75, pine(t)),
      put(4, 8, 0.84, rock(t)),
    ],
  ]
  return rows.map((row, r) => row.map((obj, i) => put(i * 92, (t * 2 + r) * 92, 1, obj)).join('')).join('')
}
function svg(w, h, content, scale = 2) {
  return Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w * scale +
      '" height="' +
      h * scale +
      '" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" stroke-linecap="round" stroke-linejoin="round"><defs>' +
      defs +
      '</defs>' +
      content +
      '</svg>'
  )
}
async function build() {
  const objects = repeat(4, atlas)
  await sharp(svg(736, 736, objects))
    .png({ palette: true, quality: 100, dither: 0, effort: 8 })
    .toFile(path.join(output, 'landscape.png'))
}
if (require.main === module)
  build().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
module.exports = {
  grad,
  p,
  oval,
  dot,
  rect,
  g,
  put,
  repeat,
  sparkle,
  flower,
  crystal,
  pine,
  bush,
  rock,
  crate,
  mushrooms,
  svg,
  output,
  define: (v) => {
    defs += v
  },
}
