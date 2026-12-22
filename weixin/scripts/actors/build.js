// From weixin/, use a standalone artist dependency, never included in the mini game.
// npm install --prefix /tmp/box-art sharp@0.35.5
// NODE_PATH=/tmp/box-art/node_modules node scripts/actors/build.js
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const { ACTOR_KEYS, ACTOR_SIZE } = require('../../js/actors')
const { defs, move } = require('./ink')
const { courier, title } = require('./courier')
const { monsters } = require('./monsters')
const { props } = require('./props')

function render(frames, size) {
  const width = size * frames.length
  const art = frames.map((sprite, i) => move(i * 120, 0, sprite)).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${size * 2}"
    viewBox="0 0 ${frames.length * 120} 120" stroke-linecap="round" stroke-linejoin="round">
    ${defs}${art}</svg>`
  return sharp(Buffer.from(svg)).resize(width, size)
}

async function save(name, image, size, directory = '../../assets') {
  const data = await image.png({ compressionLevel: 9 }).toBuffer()
  const { data: pixels, info } = await sharp(data).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < info.width * info.height; ++i) {
    const x = i % info.width
    const y = Math.floor(i / info.width)
    // Require a clear outer pixel to prevent bleed into adjoining frames.
    if (x % size && x % size < size - 1 && y % size && y % size < size - 1) continue
    if (pixels[4 * i + 3]) throw Error(`${name}: ink at cell edge, pixel ${x},${y}`)
  }
  fs.writeFileSync(path.resolve(__dirname, directory, name), data)
  console.log(name, info.width * info.height / size ** 2, 'frames,', data.length, 'bytes')
}

// A single PNG palette for all 48 poses creates bands across the large gradients.
// Quantize each strip separately, then pack the strips into one RGBA texture.
async function strip(frames, i) {
  const input = await render(frames, ACTOR_SIZE)
    .png({ palette: true, colours: 256, dither: 0.36, effort: 9 }).toBuffer()
  return { input, top: Math.floor(i / 2) * ACTOR_SIZE, left: i % 2 * 4 * ACTOR_SIZE }
}

async function build() {
  await save('courier.png', render([title()], 576), 576, '../../../docs/art/journey')
  const heroes = ACTOR_KEYS.slice(0, 4).map(key => pose => courier(key.slice(5), pose))
  const strips = [...heroes, ...monsters].map(draw => [0, 1, 2, 3].map(draw))
  strips.push(heroes.map(draw => draw(4)), props.map(draw => draw()))
  const image = sharp({ create: {
    width: 8 * ACTOR_SIZE, height: 6 * ACTOR_SIZE, channels: 4, background: '#00000000',
  } }).composite(await Promise.all(strips.map(strip)))
  await save('actors.png', image, ACTOR_SIZE)
}

build().catch(error => { console.error(error); process.exitCode = 1 })
