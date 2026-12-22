const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { SceneManager } = require('../js/scene-manager')
const { START, GUIDE, SETTINGS } = require('../js/main-scene')
const { SettingScene } = require('../js/setting-scene')
const { IMAGE_FILES } = require('../js/config')
const { standalone } = require('../scripts/standalone')

test('the portrait is clipped only inside its own badge on both settings panels', () => {
  const avatar = {}
  const calls = []
  const ctx = new Proxy({
    clip() { calls.push('clip') },
    drawImage(img, x, y, w, h) {
      assert.equal(img, avatar)
      assert.equal(w, h)
      assert.ok(y >= 0 && y + h < 140)
      calls.push('image')
    },
    restore() { calls.push('restore') },
  }, { get: (o, k) => k in o ? o[k] : () => {} })
  const scene = new SettingScene({ images: { avatar } }, {})
  for (const fromGame of [false, true]) {
    scene.show({ fromGame })
    scene.render(ctx, { x: 0, y: 0, w: 640, h: 960 })
    assert.deepEqual(calls.splice(0), ['clip', 'image', 'restore'])
  }
})

test('the preview tab and heading use the same bundled avatar offline', () => {
  for (const page of ['index.html', 'game.html']) {
    const html = fs.readFileSync(path.resolve(__dirname, '../preview', page), 'utf8')
    assert.ok(html.includes('rel="icon" type="image/jpeg" href="/' + IMAGE_FILES.avatar + '"'))
  }
  const html = standalone()
  assert.ok(html.includes('data-avatar="src"') && html.includes('data-avatar="href"'))
  assert.ok(html.includes('"' + IMAGE_FILES.avatar + '":"data:image/jpeg;base64,'))
  assert.doesNotMatch(html, /(?:href|src)="\/assets\/avatar\.jpg"/)
})

test('the loading screen and first menu share undistorted artwork clear of the capsule and controls', t => {
  const old = global.wx
  t.after(() => { global.wx = old })
  const art = { depot: { id: 'depot' }, wordmark: { id: 'wordmark' }, actors: {}, landscape: {} }
  for (const [w, h, top, inset] of [
    [320, 568, 56, 0], [390, 844, 90, 34], [430, 932, 94, 34],
    [360, 820, 0, 0], [768, 1024, 66, 20], [375, 667, 75, 0],
  ]) {
    global.wx = {
      getWindowInfo: () => ({ windowWidth: w, windowHeight: h, safeArea: { bottom: h - inset }, pixelRatio: 3 }),
      getMenuButtonBoundingClientRect: () => ({ bottom: top }),
    }
    const calls = [], texts = []
    const ctx = new Proxy(
      { drawImage: (...args) => calls.push(args), fillText: text => texts.push(text) },
      { get: (o, k) => (k in o ? o[k] : () => {}) }
    )
    const sm = new SceneManager({}, ctx, { images: art }, { playBGM() {} }, { loadGameData: () => ({ unlockedLevel: 1 }) })
    sm.renderLoading(65, false, art)
    const loading = calls.splice(0)
    assert.ok(texts.includes('65%'))
    texts.length = 0
    sm.showScene('main')
    sm.render()
    assert.deepEqual(calls, loading)
    assert.deepEqual(calls.map(call => call[0]), [art.depot, art.wordmark])
    assert.deepEqual(texts, ['开始冒险', '图鉴', '设置'])
    const [, x, y, width, height] = calls[0]
    const [, lx, ly, lw, lh] = calls[1]
    assert.ok(Math.abs(width / height - 941 / 1672) < 1e-6)
    assert.ok(Math.abs(lw / lh - 1300 / 510) < 1e-6)
    assert.ok(x >= sm.view.x && x + width <= sm.view.x + sm.view.w + 1e-6)
    assert.ok(lx >= x && lx + lw <= x + width)
    assert.ok(sm.offsetY + ly * sm.scale >= (top ? top + 8 : 0))
    assert.ok(ly + lh < y + 503 / 1672 * height, 'title clears ears')
    assert.ok(y + 1130 / 1672 * height < START.y, 'boots clear button')
    for (const rect of [START, GUIDE, SETTINGS])
      assert.ok(sm.offsetY + (rect.y + rect.h) * sm.scale <= h - inset)
  }
})

test('project and preview pages consistently use the public game name', () => {
  assert.equal(require('../project.config.json').projectname, '冒险仓库')
  for (const file of ['preview/index.html', 'preview/game.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
    assert.match(html, /<title>冒险仓库/)
    assert.doesNotMatch(html, /OneFingerBox|一指推箱|ONE FINGER/)
  }
})
