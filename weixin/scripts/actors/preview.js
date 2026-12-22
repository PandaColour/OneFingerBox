// Optional contact sheet combining the archived courier and the runtime atlas.
const path = require('node:path')
const sharp = require('sharp')
const { ACTOR_SIZE: size } = require('../../js/actors')
const { GAME_NAME } = require('../../js/branding')
const { glint } = require('./ink')
const source = file => path.resolve(__dirname, '../../assets', file)
const archive = file => path.resolve(__dirname, '../../../docs/art/journey', file)
const width = 1480, height = 1390

function text(value, x, y, pt, color, anchor = 'middle', extra = '') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="bold" font-size="${pt}"
    font-family="PingFang SC,Microsoft YaHei,sans-serif" fill="${color}" ${extra}>${value}</text>`
}

function heading(value, x, y) {
  return `<circle cx="${x + 10}" cy="${y - 12}" r="9" fill="#f89329"/>` +
    text(value, x + 35, y, 34, '#1d5f58', 'start', 'letter-spacing="4"')
}

function header() {
  return `<defs>
    <linearGradient id="green" x1="0" x2="1" y1="1" y2="0">
      <stop offset="0" stop-color="#0d6964"/><stop offset="1" stop-color="#123e48"/>
    </linearGradient></defs>
    <rect width="1480" height="440" fill="url(#green)"/>
    <circle cx="254" cy="200" r="247" fill="#16736a"/>
    <circle cx="254" cy="200" r="210" fill="#259581"/>
    <path fill="none" stroke="#55aea0" stroke-width="3" stroke-dasharray="10 14"
      d="M-5 43 C125 267 328 291 500 153 S813 18 1016 61 S1368 342 1439 191 C1478 100 1330 110 1352 203 Q1370 272 1500 190"/>
    <path d="M0 362 Q310 437 793 390 T1480 344 V1390 H0Z" fill="#fff8df"/>` +
    text(GAME_NAME, 914, 235, 140, '#002c38', 'middle', 'stroke="#022f39" stroke-width="22" letter-spacing="15"') +
    text(GAME_NAME, 914, 222, 140, '#ffdb6c', 'middle', 'stroke="#fff3dd" stroke-width="14" letter-spacing="15"') +
    text(GAME_NAME, 914, 222, 140, '#ffce44', 'middle', 'letter-spacing="15"') +
    text('角色与道具图鉴', 913, 313, 43, '#fff5d9', 'middle', 'letter-spacing="13"') +
    [[74, 64, 26], [44, 127, 12], [460, 312, 22], [501, 265, 9], [532, 95, 26], [1270, 113, 36], [1305, 65, 11]]
      .map(([x, y, r]) => glint(x, y, r, '#ffe680')).join('')
}

async function build() {
  let art = header() +
    heading('小猫信使', 61, 490) + heading('怪物', 827, 490) + heading('道具', 61, 1135) +
    '<path d="M789 467 V1329 M60 1074 H729" stroke="#d9c897" stroke-width="3" stroke-dasharray="7 9"/>'
  const layers = [{ input: await sharp(archive('courier.png')).resize(438).png().toBuffer(), left: 55, top: 2 }]
  async function add(i, x, y, diameter) {
    art += `<ellipse cx="${x}" cy="${y + diameter * 0.45}" rx="${diameter * 0.36}" ry="7" fill="#e8d6b0"/>`
    const input = await sharp(source('actors.png')).extract({
      left: i % 8 * size, top: Math.floor(i / 8) * size, width: size, height: size,
    }).resize(diameter).png().toBuffer()
    layers.push({ input, left: x - diameter / 2, top: y - diameter / 2 })
  }
  const cols = ['待机', '起步', '换步', '推箱', '休息']
  for (const [col, value] of cols.entries()) art += text(value, 188 + 121 * col, 551, 23, '#995e35')
  for (const [row, value] of ['正面', '背面', '向右', '向左'].entries()) {
    const y = 622 + row * 122
    art += text(value, 85, y + 9, 23, '#795732')
    for (let col = 0; col < 5; ++col) await add(col < 4 ? row * 4 + col : 40 + row, 188 + 121 * col, y, 104)
  }
  for (const [i, value] of ['炸弹', '樱桃', '红心', '飞鞋'].entries()) {
    const x = 132 + i * 174
    await add(44 + i, x, 1235, 128)
    art += text(value, x, 1340, 25, '#795732')
  }
  for (const [row, value] of ['绿甲虫', '火角怪', '紫蝙蝠', '冰狼', '金蜂', '影怪'].entries()) {
    const y = 590 + row * 139
    art += text(value, 865, y + 8, 24, '#795732')
    for (let col = 0; col < 4; ++col) await add(16 + row * 4 + col, 984 + 124 * col, y, 110)
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" stroke-linejoin="round">${art}</svg>`
  await sharp(Buffer.from(svg)).composite(layers).png({ compressionLevel: 9 })
    .toFile(archive('actors.png'))
}

build().catch(error => { console.error(error); process.exitCode = 1 })
