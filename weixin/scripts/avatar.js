// An original close-up of the courier, drawn for the round WeChat mask.
// The full square remains opaque so the same art works on unmasked surfaces.
const path = require('node:path')
const sharp = require('sharp')
const { g, move, rotate, p, oval, glint, line } = require('./actors/ink')
const ink = '#461d26'
const goldInk = '#8a3913'
const fill = name => 'url(#' + name + ')'
const reflected = svg => svg + g('translate(512 0) scale(-1 1)', svg)

function gradient(id, colors, focus) {
  const kind = focus ? 'radialGradient' : 'linearGradient'
  const stops = colors.split(' ').map((color, i, list) =>
    '<stop offset="' + i / (list.length - 1) + '" stop-color="#' + color + '"/>')
  return '<' + kind + ' id="' + id + '" ' + (focus || 'x2="0" y2="100%"') + '>' +
    stops.join('') + '</' + kind + '>'
}
const defs = [
  gradient('sky', 'ffe688 53ede3 04b7cf 005284', 'cx="52%" cy="55%" r="73%"'),
  gradient('fur', 'fffef3 fff7da ffd397 f28d62', 'cx="51%" cy="42%" r="61%"'),
  gradient('ear', 'ffb88b ff766d c63646', 'cx="56%" cy="76%" r="76%"'),
  gradient('gold', 'fff9ae ffd335 ffa000 e65a0c ac3612', 'cx="43%" cy="12%" r="83%"'),
  gradient('brim', 'fff6a0 ffdf37 ffac05 f67908'),
  gradient('rim', 'fffcd9 ffd955 e7670e a63811'),
  gradient('aqua', 'e0fff3 2ff4ef 02babb 02749a 0a4269', 'cx="35%" cy="28%" r="72%"'),
  gradient('wing', 'ffffff fff1be ffa73a'),
  gradient('iris', '180e24 46172b 9f4112 ff9910 ffdd52'),
  gradient('mouth', '421128 911232 e63744'),
  gradient('tongue', 'ffaaa0 ff596d'),
  gradient('nose', 'ff988b ff4b52 b50e37'),
  gradient('blush', 'ff7267 ff9e7c ffd8a1', 'cx="50%" cy="50%" r="50%"'),
  gradient('paw', 'ffffff fff6d7 ffca83 d77036', 'cx="51%" cy="31%" r="70%"'),
  gradient('silk', 'ff9a39 ff4821 db0924 8c1032'),
  gradient('plank', 'ffd76a ff9228 d9560b 903117'),
  gradient('brace', 'ffe89a ffa32a dc4e19'),
].join('')

function sky() {
  return '<rect width="512" height="512" fill="url(#sky)"/>' +
    '<g opacity=".13">' + Array.from({length: 13}, (_, i) =>
      rotate(i * 360 / 13, 256, 268, p('M256 268L175 -150H237Z', '#a8ffef'))).join('') + '</g>' +
    glint(52, 104, 29, '#fff8aa') + glint(28, 147, 10) + glint(474, 145, 21) +
    glint(454, 112, 8, '#fff682') + glint(63, 39, 8, '#b6fffe')
}

function ears() {
  return reflected(
    p('M77 181C77 125 99 62 124 29Q131 20 144 24Q190 45 211 99L172 162Z', fill('fur'), ink, 10) +
    p('M96 124Q109 62 140 29Q124 24 92 119Z', '#ffffec') +
    p('M112 135Q116 85 139 46Q179 62 187 123Z', fill('ear'), '#ae4834', 5) +
    p('M107 148L109 107L123 122L124 102L146 128L146 117L166 130Z', '#ffe2a8')
  )
}

function helmet() {
  return p('M32 241C20 151 117 54 253 54C397 52 484 143 480 242L457 312H65Z', fill('gold'), ink, 10) +
    p('M43 210C66 77 260 25 398 114Q193 28 43 210', '#fff097') +
    reflected(line('M212 62Q147 96 153 159', '#d9680b', 6) +
      line('M221 61Q156 95 162 158', '#ffed64', 5)) +
    rotate(-33, 120, 121, oval(120, 121, 33, 10, '#fffdd7')) +
    oval(80, 158, 7, 8, '#fffddb') +
    reflected(
      oval(65, 266, 49, 69, fill('rim'), ink, 9) +
      oval(62, 267, 34, 53, fill('brim'), '#b75112', 6) +
      line('M40 248Q47 223 64 222', '#fff7be', 7)) +
    p('M51 237C64 94 446 94 461 237Q371 135 51 237', fill('brim'), goldInk, 7)
}

function badge() {
  const wing = reflected(
    p('M235 122L166 120Q158 150 220 154Z', fill('wing'), goldInk, 6) +
    p('M219 107L140 93Q144 138 221 135Z', fill('wing'), goldInk, 6) +
    p('M227 90Q190 93 126 69Q126 116 218 117Z', fill('wing'), goldInk, 6) +
    p('M139 79Q159 95 203 96L181 97Q157 97 139 79', '#fff')
  )
  return wing + oval(256, 114, 57, 54, '#bd490a', goldInk, 6) +
    oval(256, 107, 57, 54, fill('brim'), goldInk, 6) +
    oval(256, 106, 43, 41, fill('aqua'), '#803218', 6) +
    p('M217 109Q223 61 269 71Q309 95 217 109', '#5afff2') +
    oval(242, 88, 13, 11, '#fff') +
    line('M262 140Q281 137 289 120', '#27e7d7', 5) + glint(300, 82, 23) + glint(183, 127, 9)
}

function face() {
  const fur = 'M69 252Q78 145 248 158Q414 142 441 245L449 242L445 268L452 267' +
    'C456 344 366 389 256 393C134 393 64 334 48 282L69 284L57 247Z'
  const cheeks = reflected(
    oval(124, 308, 45, 22, fill('blush')) +
    line('M104 306L98 315M121 306L115 315', '#ed7050', 5) +
    p('M99 299Q58 270 8 263Q53 282 93 307Z', ink) +
    p('M94 315Q51 309 14 323Q52 320 95 324Z', ink))
  return p(fur, fill('fur'), ink, 9) +
    p('M74 253Q97 174 197 183L180 189L237 194L230 185Q263 188 290 182L279 193' +
      'Q375 168 433 237Q402 144 248 162Q97 148 74 253Z', '#f7ae64') +
    p('M125 192Q159 175 205 174L195 181Q229 179 250 180Q188 185 125 192Z', '#fff5bb') +
    p('M171 300Q228 264 256 290Q314 267 345 311Q312 374 246 370Q183 362 171 300', '#fffbee') +
    cheeks
}

function expression() {
  const eye = oval(165, 248, 51, 57, '#ffc479') +
    oval(165, 244, 47, 54, fill('iris'), ink, 8) +
    oval(168, 235, 35, 42, '#241325') +
    p('M126 262Q146 228 194 225Q169 188 142 204Q120 218 126 262', '#552339') +
    oval(149, 219, 19, 20, '#fff') + oval(183, 262, 9, 9, '#fff7c6') +
    oval(187, 215, 5, 5, '#ffd684') +
    line('M137 275Q149 287 166 286', '#fff7a8', 4)
  const wink = p('M301 265C321 223 368 218 389 252Q393 263 382 259Q342 241 313 273Q298 280 301 265Z', ink) +
    p('M314 206Q335 183 362 204Q336 196 314 206', '#a54e30') +
    p('M139 179Q153 158 176 177Q159 172 139 179', '#aa4a2c')
  const smile = p('M210 308Q234 310 256 295Q274 309 305 305C299 385 218 384 210 308Z', fill('mouth'), ink, 8) +
    p('M225 339Q251 316 290 338C270 369 244 369 225 339Z', fill('tongue')) +
    line('M239 338Q249 332 258 334', '#ffe0bf', 4) +
    line('M207 297Q222 325 256 294Q290 322 318 291', ink, 9) +
    p('M221 312Q227 328 236 312Z', '#fff9df') +
    p('M238 281C231 265 282 265 275 281Q256 308 238 281Z', fill('nose'), '#8c3030', 6) +
    oval(251, 277, 6, 3, '#ffedcc')
  return move(-6, -1, eye) + wink + smile
}

function scarf() {
  return p('M202 367C89 373 76 352 -26 358L-8 393L-26 432Q60 447 175 406Z', fill('silk'), ink, 9) +
    p('M2 365Q69 359 147 386Q107 382 37 389Z', '#ff6732') +
    oval(256, 380, 171, 54, fill('silk'), ink, 9) +
    p('M121 367Q264 428 399 370Q334 435 121 367', '#ff7a2b')
}

function crate() {
  const lid = p('M50 539V439H462V539', fill('plank'), ink, 10) +
    reflected(line('M112 452L140 524M180 451L203 537', '#ac430f', 6) +
      p('M99 425L152 421L271 526H214Z', fill('brace'), '#a13d12', 6)) +
    p('M38 482V412Q38 399 53 399H459Q474 399 474 412V482Z', fill('plank'), ink, 9) +
    line('M67 410H447', '#ffe49a', 6) +
    reflected(
      p('M35 481V410Q35 397 47 397H101V481Z', fill('brim'), '#702d16', 7) +
      oval(64, 455, 10, 10, fill('gold'), goldInk, 4))
  const letter = p('M210 419H302Q309 419 309 426V477Q309 484 302 484H210Q203 484 203 477V426Q203 419 210 419Z',
    fill('wing'), '#8c340f', 6) +
    line('M207 425L256 459L305 425', '#d36c22', 5) +
    p('M256 467C214 443 245 429 256 444C267 429 298 443 256 467', fill('silk'), '#ae291c', 3)
  return lid + letter
}

function paws() {
  return reflected(
    oval(125, 437, 59, 14, '#b94811') +
    p('M72 419C58 367 104 340 144 354C183 366 193 434 160 434Q147 449 125 439Q104 447 92 435Q75 435 72 419Z',
      fill('paw'), '#672a20', 8) +
    line('M92 434Q84 417 93 403M125 437Q115 419 124 402', '#b65c36', 6) +
    p('M82 398Q98 345 147 368Q106 364 82 398', '#fff'))
}

const head = g('translate(256 246) rotate(-5) scale(.94) translate(-256 -240)',
  ears() + helmet() + face() + move(0, 4, badge()) + expression())
const art = sky() + scarf() + head + rotate(2, 256, 445, crate() + paws()) +
  glint(458, 357, 29, '#ffef89') + glint(481, 336, 10) + glint(45, 394, 17)
const source = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" ' +
  'viewBox="0 0 512 512" stroke-linecap="round" stroke-linejoin="round"><defs>' + defs + '</defs>' + art + '</svg>')

async function build() {
  const base = sharp(source).removeAlpha()
  await base.clone().resize(512).png({ compressionLevel: 9 }).toFile(path.resolve(__dirname, '../../docs/art/journey/avatar.png'))
  await base.clone().resize(384).jpeg({ quality: 94, chromaSubsampling: '4:4:4', mozjpeg: true })
    .toFile(path.resolve(__dirname, '../assets/avatar.jpg'))
}

build().catch(error => { console.error(error); process.exitCode = 1 })
