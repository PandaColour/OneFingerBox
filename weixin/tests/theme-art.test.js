const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { inflateSync } = require('node:zlib')
const { GRID_COLS, GRID_ROWS, TILE_W, TILE_H, IMAGE_FILES } = require('../js/config')
const { GameScene } = require('../js/game-scene')
const { THEMES } = require('../js/themes')
const { board, sprite, backdrop } = require('../js/scenery')

function recorder() {
  const calls = []
  return new Proxy({ calls, drawImage(...args) { calls.push(args) } }, {
    get: (target, key) => key in target ? target[key] : () => {},
  })
}

// The generated landscape uses indexed 8-bit PNG with unfiltered scanlines.
// Inspect actual alpha coverage with Node alone, without the artist's build tools.
function readLandscape() {
  const png = fs.readFileSync(path.resolve(__dirname, '..', IMAGE_FILES.landscape))
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20)
  assert.deepEqual([width, height], [8 * 184, 8 * 184])
  assert.deepEqual([...png.subarray(24, 29)], [8, 3, 0, 0, 0])
  const chunks = []
  let alpha
  for (let pos = 8; pos < png.length;) {
    const len = png.readUInt32BE(pos), name = png.toString('ascii', pos + 4, pos + 8)
    const bytes = png.subarray(pos + 8, pos + 8 + len)
    if (name === 'IDAT') chunks.push(bytes)
    if (name === 'tRNS') alpha = bytes
    pos += len + 12
  }
  assert.ok(alpha)
  const pixels = inflateSync(Buffer.concat(chunks))
  assert.equal(pixels.length, (width + 1) * height)
  for (let i = 0; i < pixels.length; i += width + 1) assert.equal(pixels[i], 0)
  return (x, y) => alpha[pixels[y * (width + 1) + 1 + x]] ?? 255
}

test('all 64 landscape source cells are populated and obstacle gutters stay transparent', () => {
  const alpha = readLandscape()
  for (let row = 0; row < 8; ++row) for (let col = 0; col < 8; ++col) {
    const ctx = recorder()
    sprite(ctx, {}, Math.floor(row / 2), col, 0, 0, 90, 90, row % 2 === 0)
    const [, sx, sy, w, h] = ctx.calls[0]
    assert.deepEqual([sx, sy, w, h], [184 * col, 184 * row, 180, 180])
    let ink = 0, gutter = 0
    for (let y = 0; y < 184; ++y) for (let x = 0; x < 184; ++x) {
      if (!alpha(sx + x, sy + y)) continue
      if (x < w && y < h) ink++
      else gutter++
    }
    if (row % 2 === 0) assert.equal(ink, w * h, 'gap in ground ' + [col, row])
    else {
      assert.ok(ink > 0 && ink < w * h, 'missing obstacle silhouette ' + [col, row])
      assert.equal(gutter, 0, 'bleed at ' + [col, row])
    }
  }
})

test('ground covers the tap grid, stays fixed on replay and changes on the next floor', () => {
  const landscape = {}
  for (const theme of Object.values(THEMES)) {
    function tiles(floorIndex) {
      const ctx = recorder()
      board(ctx, { theme, rm: { images: { landscape } }, levelNum: 2 * theme.row + 1, floorIndex })
      return ctx.calls
    }
    const calls = tiles(0)
    assert.equal(calls.length, GRID_COLS * GRID_ROWS)
    assert.deepEqual(calls, tiles(0))
    assert.notDeepEqual(calls, tiles(1))
    for (const [i, [atlas, sx, sy, sw, sh, x, y, w, h]] of calls.entries()) {
      const col = i % GRID_COLS, row = Math.floor(i / GRID_COLS)
      assert.equal(atlas, landscape)
      assert.deepEqual({ x, y }, GameScene.prototype.gridToScreen(col, row))
      assert.ok(w >= TILE_W && w < TILE_W + 1 && h >= TILE_H && h < TILE_H + 1)
      assert.deepEqual([sy, sw, sh], [theme.row * 2 * 184, 180, 180])
      assert.ok(sx % 184 === 0 && sx >= 0 && sx < 8 * 184)
      if (theme === THEMES.hell && col > 0 && col < 7 && row > 0 && row < 9) {
        assert.ok(sx < 4 * 184, 'bright lava must stay outside warning lanes')
      }
    }
  }
})

test('menu and themed scenery cover phone and tablet margins without sampling outside the images', () => {
  const images = Object.fromEntries(Object.keys(IMAGE_FILES).map(key => [key, { key }]))
  for (const theme of [null, ...Object.values(THEMES)]) {
    for (const view of [{ x: 0, y: -162, w: 640, h: 1400 }, { x: -110, y: -50, w: 860, h: 1150 }]) {
      const ctx = recorder()
      backdrop(ctx, images, view, theme)
      const segments = []
      for (const [img, sx, sy, sw, sh, x, y, w, h] of ctx.calls) {
        assert.equal(img, images[theme?.id || 'valley'])
        assert.ok(sx >= 0 && sy >= 0 && sw > 0 && sh > 0 && sx + sw <= 1280 && sy + sh <= (theme ? 1320 : 2880))
        assert.deepEqual([x, w], [view.x, view.w])
        assert.ok(h > 0)
        segments.push([y, y + h])
      }
      // With no side margins the full-width board covers the middle of the phone.
      if (theme && view.x === 0) segments.push([119, 847])
      let edge = view.y
      for (const [start, end] of segments.sort((a, b) => a[0] - b[0])) {
        assert.ok(start <= edge, 'unpainted gap above ' + start)
        edge = Math.max(edge, end)
      }
      assert.equal(edge, view.y + view.h)
    }
  }
})
