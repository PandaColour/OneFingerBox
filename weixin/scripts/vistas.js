// Panoramic environments. Pre-baked gradients and silhouettes are inexpensive
// on a phone, and each horizon can be framed independently of the playfield.
const sharp = require('sharp')
const path = require('node:path')
const {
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
  bush,
  pine,
  mushrooms,
  svg,
  output,
  define,
} = require('./landscape')
let seed = 7311
function r(max = 1) {
  seed = (seed * 48271) % 2147483647
  return (seed / 2147483647) * max
}
const skies = [
  ['0384df', '51d6ff', 'fffebd'],
  ['7c82ea', 'fdacc7', 'ffeabb'],
  ['15165d', '2f52bd', '54f9fb'],
  ['28133b', '932643', 'ff7530', 'ffcc37'],
]
skies.forEach((c, i) => define(grad('sky' + i, ...c)))
define(grad('aurora', '43caff', '76ffc7', 'ccffb5') +
  grad('field', 'c9f36c', '72c548', '16835c') +
  grad('horizon', '2ea9d5', '6dd7e6', 'b2eee1') +
  grad('garden', 'bcaFFF', 'ffccd3', 'fff9d7') +
  grad('fire', 'cc2d31', 'ff5e1e', 'ffce39') +
  grad('deep', '1f989a', '0c6376', '123354') +
  grad('magma', 'df2d25', 'fa8521', 'ffeb66') +
  grad('mount', '76fbfd', '448ee0', '4851c0'))
function cloud(x, y, s, color = 'fffdf3', shadow = 'd7f7fe') {
  return put(
    x,
    y,
    s,
    p(
      'M-130 0 Q-129 -12 -97 -11 Q-89 -44 -52 -35 C-43 -115 66 -106 63 -49 Q92 -55 105 -22 Q144 -20 145 1 Q-20 10 -130 0',
      shadow
    ) +
      p(
        'M-98 -11 Q-89 -48 -52 -35 C-43 -117 68 -106 63 -49 Q92 -55 104 -22 Q72 -39 54 -13 Q29 -49 -9 -28 Q-43 -27 -51 -15 Q-72 -29 -98 -11',
        color
      ) +
      oval(-67, 16, 38, 4, shadow) +
      oval(100, 12, 19, 3, shadow)
  )
}
function ridges(t, h, c) {
  return p(
    'M-40 ' +
      (h + 210) +
      'V' +
      h +
      ' ' +
      repeat(16, (i) => ' l23 -' + (r(60) + 8) + ' L' + (i * 50 + 10) + ' ' + (h + r(55))) +
      ' V' +
      (h + 210) +
      'Z',
    c
  )
}
function icePeak(x, y, s) {
  return put(
    x,
    y,
    s,
    p('M-140 160 L-79 64 -57 58 -12 4 2 0 24 32 36 36 118 160Z', '@mount') +
      p('M-119 134 L-71 67 -55 65 2 0 -17 64 -28 62 -62 110 -44 61 -66 81Z', 'c9fcff') +
      p('M2 0 L24 32 36 36 118 160 5 123 14 89 -9 98 8 47 -5 55Z', '473bb0', '-', 0, 0.69) +
      p('M-49 54 L-12 4 2 0 24 32 36 36 61 76 24 44 31 65 9 32 4 46 0 18 -22 49 -20 30Z', 'fff')
  )
}
function tower(x, y, s, ice = false) {
  const c = ice ? '7df5fd' : 'ffebae',
    edge = ice ? '2554ba' : '915160',
    side = ice ? '705bda' : 'e9a070'
  return put(
    x,
    y,
    s,
    rect(-22, -79, 44, 86, 1, c, edge, 3) +
      rect(3, -76, 17, 81, 0, side) +
      rect(-26, -84, 52, 19, 2, c, edge, 3) +
      repeat(3, (i) => rect(-19 + i * 15, -52, 8, 19, 4, 'ffdc3e', edge, 3)) +
      p('M-32 -87 Q-12 -110 0 -159 Q13 -112 31 -87Z', ice ? '@ice' : 'db4638', edge, 3.5) +
      p('M0 -155 L2 -96 27 -89Z', ice ? '4775f0' : 'a02938') +
      p('M-23 -89 L-10 -115 0 -156', '-', ice ? 'fff' : 'ff9471', 4) +
      rect(-33, -90, 66, 7, 3, c, edge, 3) +
      p('M0 -157 V-185 L38 -172 0 -167Z', ice ? 'fff7a0' : 'ff564a', edge, 2)
  )
}
function castle(x, y, s, ice = false) {
  return put(
    x,
    y,
    s,
    tower(-52, -14, 0.72, ice) +
      tower(49, -26, 0.76, ice) +
      tower(0, -38, 1, ice) +
      rect(-54, -49, 108, 59, 4, ice ? 'b4faff' : 'ffe2a3', ice ? '2850b4' : '994e40', 4) +
      p('M-22 9V-6 A22 22 0 0 1 22 -6 V9Z', ice ? '5558bc' : '79435b') +
      tower(-67, 0, 0.62, ice) +
      tower(67, 0, 0.62, ice) +
      sparkle(-13, -151, 1.5)
  )
}
function volcano(x, y, s) {
  return put(
    x,
    y,
    s,
    repeat(24, (i) => dot(r(114) - 57, r(50) - 60, 10 + r(23), i % 2 ? '5d1f42' : '722140', '-', 0, 0.64)) +
      p('M-28 0 L-45 -39 -14 -14 -29 -60 -3 -23 6 -80 15 -15 39 -52 22 -4 51 -19 27 4Z', 'ff6727') +
      p('M-16 0 L-15 -41 -4 -7 9 -59 14 -9 27 -35 19 4Z', 'fff986') +
      p('M-179 156 L-110 86 -89 80 -64 42 -34 0 H32 L57 40 74 52 89 78 108 85 160 156Z', '401f40', 'aa2938', 3) +
      p('M-164 150 L-99 89 -65 66 -80 107 -51 83 -62 151 M37 22 L69 55 83 79 64 70 92 136 64 111Z', '753149') +
      p(
        'M-34 0 Q0 -9 34 0 L52 34 24 17 36 48 19 66 54 124 17 96 -3 61 12 32 -1 19 -31 56 -26 30 -62 76 -44 41 -79 56Z',
        '@magma',
        'ef3c1a',
        4
      ) +
      p('M-33 0 L10 1 32 0 M10 3 L22 35 6 62 25 96 M-19 5 L-43 35', '-', 'fffc8a', 5)
  )
}
function arch() {
  return (
    p('M-66 60V-33 L-35 -33V63 M34 61V-33H66V66', 'bd3a41', '572c54', 5) +
    p('M-78 6H78 M-94 -32Q0 -25 94 -32', '-', '5c2447', 20) +
    p('M-78 6H78 M-94 -32Q0 -25 94 -32', '-', 'f45835', 13) +
    p('M-115 -60 Q0 -38 115 -60 L101 -40 Q0 -28 -102 -40Z', '292949', '452346', 3) +
    p('M-107 -56 Q0 -38 107 -56', '-', 'ffbd56', 5) +
    rect(-12, -28, 24, 32, 0, '703236', 'ffb242', 4)
  )
}
function stars() {
  return (
    repeat(95, () => dot(r(640), r(225), 0.6 + r(1.5), 'fff', '-', 0, 0.3 + r(0.7))) +
    repeat(12, () => sparkle(r(640), r(210), 0.42 + r(0.8)))
  )
}
function aurora() {
  return repeat(2, (i) =>
    g(
      'translate(' + (-165 + i * 320) + ' ' + (i * 32 - 55) + ') rotate(-15)',
      repeat(145, (k) => {
        const h = 140 + 40 * Math.cos(k * 0.044)
        return p(
          'M' + k * 3 + ' ' + (h + 31 * Math.cos(k * 0.04)) + 'l28 -' + (55 + r(50)),
          '-',
          '@aurora',
          4.6,
          0.03 + 0.22 * (1 + Math.sin(k * 0.063))
        )
      })
    )
  )
}
function fir(x, y, s, c) {
  return put(
    x,
    y,
    s,
    p('M0 -118 L25 -66 15 -69 34 -33 22 -37 38 -6 5 -9 4 3 -5 3 -5 -9 -36 -4 -22 -33 -33 -30 -15 -69 -23 -66Z', c)
  )
}
function bluff(x, y, s, c) {
  return put(x, y, s, p('M-30 30 L-35 -30 -22 -35 -21 -95 -10 -87 3 -128 12 -120 18 -60 27 -83 39 -65 30 30Z', c))
}
function vista(t) {
  let art = rect(0, 0, 640, 320, 0, '@sky' + t)
  if (t === 0 || t === 1) {
    art += dot(432, 83, 58, 'fff6ca', 'fff', 13, 0.38) + dot(432, 83, 49, 'ffffdb')
    art +=
      repeat(6, (i) => cloud(r(640), 80 + r(84), 0.23 + r(0.3), 'ffffff', t ? 'ffd9e1' : 'd9fafe')) +
      cloud(15, 146, 1.28, 'fffdf3', t ? 'ffc7dd' : 'd9fafe') +
      cloud(616, 135, 1.14, 'fffdf3', t ? 'ffc7dd' : 'd9fafe')
    art += ridges(t, 141, t ? 'c795d4' : '73cfe5') + ridges(t, 178, t ? '827ac1' : '469bb7')
    if (t === 0) art += castle(320, 200, 0.73)
    else
      art += put(320, 140, 1.15, arch()) + repeat(7, (i) => put(i * 78 + 66, 184 + r(36), 0.8 + r(0.81), bush(1)))
  }
  if (t === 2) {
    art += aurora() + stars() + dot(480, 74, 40, '9bdfff', 'b2faff', 12, 0.39) + dot(480, 74, 31, 'efffff')
    art += ridges(2, 158, '547fe1') + repeat(6, (i) => icePeak(35 + i * 106, 56 + r(93), 0.94))
    art += castle(326, 195, 0.82, true) + icePeak(88, 112, 1.1) + icePeak(554, 104, 1.07)
  }
  if (t === 3) {
    art +=
      ridges(t, 136, 'af3838') +
      ridges(t, 150, '752041') +
      volcano(325, 91, 1.27) +
      repeat(16, (i) => bluff(r(640), 226 + r(26), 0.31 + r(0.71), '371a38'))
    art += repeat(95, () => oval(r(640), r(222), r(2) + 0.4, 2 + r(3), 'ffcc4b', '-', 0, 0.6 + r(0.4)))
  }
  art += repeat(34, (i) =>
    (t === 3 ? bluff : fir)(i * 20, 248 + r(24), 0.34 + r(0.6), ['297989', '804e8b', '2c419e', '211935'][t])
  )
  art += rect(0, 243, 640, 80, 0, ['206673', '7d4273', '2953ae', '211935'][t])
  for (const side of [0, 1])
    art += g(
      side ? 'translate(640 0) scale(-1 1)' : 'translate(0 0)',
      repeat(5, (i) =>
        put(
          -71 + i * 46,
          67 + i * 28 + r(26),
          1.81 - i * 0.17,
          t === 2 ? pine(t) : t === 3 ? rockSpire() : bush(t, i % 2)
        )
      )
    )
  return art
}
function rockSpire() {
  return bluff(35, 94, 0.82, '21132f') + crystal(48, 78, 0.85, -6, true) + crystal(61, 81, 0.46, 25, true)
}
function basin(t) {
  const foam = ['67ffed', 'ffd9e2', '93e9ff', 'ffbf23'][t],
    edge = ['124449', '3e2552', '1e2061', '1b122d'][t]
  let out =
    rect(0, 0, 640, 400, 0, ['@deep', '@deep', '@mount', '@fire'][t]) +
    repeat(100, () => {
      const x = r(640),
        y = r(400)
      return rect(x, y, 10 + r(68), 1 + r(4), 2, foam, '-', 0, 0.33 * r())
    })
  if (t === 2)
    out += p(
      'M0 28 L185 120 283 96 232 119 348 195 491 123 373 189 617 313 409 228 366 247 395 220 226 126 182 128Z',
      'c9faff',
      '-',
      0,
      0.36
    )
  if (t === 3) out += repeat(65, () => oval(r(640), r(374), 2 + r(14), r(6), 'fff14a', '-', 0, 0.43))
  if (t === 1)
    out += repeat(18, () => {
      const x = r(636),
        y = r(350)
      return put(x, y, 0.34 + r(1.2), oval(0, 0, 24, 12, '4dbc8b', '0c635a', 2) + flower(4, -6, 1.3, 'ffc2cb'))
    })
  out += p(
    'M0 0 L24 44 32 138 82 141 124 278 254 306 330 259 365 310 420 277 532 296 568 110 627 60 640 0 V400H0Z',
    edge
  )
  for (const side of [0, 1])
    out += g(
      side ? 'translate(640 0) scale(-1 1)' : 'translate(0 0)',
      repeat(8, (i) =>
        put(
          i < 3 ? -91 + r(30) : i * 66 - 288,
          i < 3 ? i * 104 + 12 : 220 + r(80),
          1 + r(0.93),
          i % 3 === 0 ? mushrooms(t) : bush(t, true)
        )
      )
    )
  out += repeat(18, () => put(r(673) - 45, 282 + r(65), 0.53 + r(0.82), bush(t, r() > 0.5)))
  return out + repeat(25, () => sparkle(r(630), r(397), 0.26 + r(0.7)))
}
function island(x, y, s, hut) {
  return put(
    x,
    y,
    s,
    p(
      'M-141 -4 L-122 55 -89 76 -67 121 -16 128 -3 144 25 123 30 100 80 89 107 48 121 44 141 -4Z',
      '916050',
      '593345',
      5
    ) +
      p('M-128 19 L-93 45 -64 101 -17 120 -35 72 1 33 11 90 24 103 49 68 115 36 133 12Z', '6d393b') +
      p('M-45 -3 Q-31 27 -45 86 T-49 259 H-17 Q-38 133 -21 86 T-18 0Z', '@horizon') +
      p('M-31 12 Q-21 50 -34 102 M-35 117V177', '-', 'f3ffff', 4) +
      oval(0, 0, 145, 35, '@field', '28633b', 4) +
      repeat(7, (i) => put(-155 + i * 39, -49 + r(17), 0.6, bush(0))) +
      put(58, -85, 1.02, pine(0)) +
      put(-114, -53, 0.79, pine(0)) +
      (hut ? castle(-19, -22, 0.69) : '')
  )
}
function cover() {
  let art = rect(0, 0, 640, 1440, 0, '@sky0') + dot(94, 285, 249, 'fff', '-', 0, 0.14)
  art +=
    repeat(9, (i) => cloud(r(640), 120 + i * 73, 0.22 + r(0.55))) +
    cloud(0, 418, 1.6) +
    cloud(706, 401, 1.97) +
    cloud(371, 677, 1.4) +
    cloud(640, 626, 1.76) +
    ridges(0, 754, '9bdce6') +
    ridges(0, 791, '469cb7') +
    rect(0, 867, 640, 577, 0, '@deep')
  art += island(79, 558, 0.6, true) + island(592, 519, 0.55, false)
  art += repeat(14, (i) => fir(i * 55, 901 + r(156), 1 + r(1.9), '237577'))
  art += repeat(14, (i) => put(i * 61 - 133, 772 + r(128), 1.4 + r(1.45), pine(0)))
  art += oval(310, 943, 545, 175, '@field', '298453', 10) + oval(311, 899, 347, 110, '@field')
  art += repeat(240, () => {
    const x = r(640),
      y = 848 + r(274)
    return oval(x, y, 2 + r(13), 1 + r(3), r() < 0.5 ? 'eefc7e' : '218350', '-', 0, 0.56)
  })
  art += oval(347, 885, 243, 31, '226749', '-', 0, 0.45)
  for (const side of [0, 1])
    art += g(
      side ? 'translate(640 0) scale(-1 1)' : 'translate(0 0)',
      put(-118, 684, 2.58, bush(0, true)) +
        put(-16, 815, 1.2, mushrooms(0)) +
        put(-50, 886, 1.44, bush(0, true)) +
        put(-94, 1004, 2.05, bush(0)) +
        put(-51, 1001, 1.14, mushrooms(0)) +
        p('M-26 155 Q187 334 339 262', '-', '6b4652', 6) +
        repeat(5, (i) =>
          g(
            'translate(' + (21 + i * 44) + ' ' + [191, 217, 236, 255, 265][i] + ') rotate(' + (33 - i * 6) + ')',
            p('M-16 0H15 L1 44Z', ['ff794d', 'fff9a9', '39ddc0'][i % 3], '86443f', 2.6)
          )
        ) +
        repeat(4, (i) => put(-88 + i * 44, -40 - i * 19, 2.26 - i * 0.2, bush(0, i % 2))) +
        put(-109, 45, 2.13, bush(0, true))
    )
  art += p('M0 1035 Q320 1159 640 1035V1440H0Z', '@deep')
  art +=
    repeat(13, (i) => put(i * 69 - 115, 1023 + r(107), 1 + r(1.1), bush(0, i % 3 === 0))) +
    '' +
    repeat(10, (i) => put(i * 84 - 126, 1278 + r(100), 1.8 + r(0.67), bush(0, i % 2)))
  return art + repeat(42, () => sparkle(r(640), r(1100), 0.42 + r(1.12)))
}
async function render(name, w, h, img, directory = output) {
  await sharp(svg(w, h, img))
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(path.join(directory, name + '.jpg'))
}
async function build() {
  // The four panoramas depend on the random sequence consumed by the old cover.
  await render('valley', 640, 1440, cover(), path.resolve(__dirname, '../../docs/art/journey'))
  for (let t = 0; t < 4; t++) {
    if (!t) define('<clipPath id="skyTrim"><rect x="0" y="0" width="640" height="260"/></clipPath>')
    await render(
      'vista-' + t,
      640,
      660,
      '<g clip-path="url(#skyTrim)">' + vista(t) + '</g>' + put(0, 260, 1, basin(t))
    )
  }
}
build().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
