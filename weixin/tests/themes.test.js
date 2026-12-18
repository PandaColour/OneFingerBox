const { test } = require('node:test')
const assert = require('node:assert/strict')
const { IMAGE_FILES } = require('../js/config')
const { CAMPAIGN_LENGTH } = require('../js/campaign')
const { ResourceManager } = require('../js/resource-manager')
const { THEMES, themeForLevel } = require('../js/themes')
const { SceneManager } = require('../js/scene-manager')

test('two-level theme cycle keeps its atlas row and vista through the campaign and endless', () => {
  const ids = ['normal', 'garden', 'ice', 'hell']
  for (let n = 1; n <= CAMPAIGN_LENGTH + 16; ++n) {
    const row = Math.floor((n - 1) / 2) % 4
    const theme = themeForLevel(n)
    assert.equal(theme, THEMES[ids[row]], 'level ' + n)
    assert.equal(theme.row, row)
    assert.equal(IMAGE_FILES[theme.id], 'assets/vista-' + row + '.jpg')
  }
  for (const bad of [undefined, NaN, Infinity, 0, -1]) assert.equal(themeForLevel(bad), THEMES.normal)
  assert.equal(themeForLevel(4.9), THEMES.garden)
})

test('pause keeps the same scenery behind the panel and the main menu restores the valley', () => {
  const images = { ice: {}, valley: {} }
  const calls = []
  const ctx = new Proxy({ drawImage(img) { calls.push(img) } }, {
    get: (target, key) => key in target ? target[key] : () => {},
  })
  const scenes = {
    game: { theme: THEMES.ice, render() {} },
    main: { render() {} },
    setting: { render() {} },
  }
  const manager = Object.assign(Object.create(SceneManager.prototype), {
    ctx, scenes, rm: { images }, screenW: 390, screenH: 844, top: 86, bottom: 810, dpr: 3,
  })
  for (const [name, paused, image] of [
    ['game', false, images.ice], ['setting', true, images.ice],
    ['main', false, images.valley], ['setting', false, images.valley],
  ]) {
    calls.length = 0
    manager.currentSceneName = name
    manager.currentScene = scenes[name]
    scenes.setting.fromGame = paused
    manager.layout()
    manager.render()
    assert.ok(calls.length && calls.every(img => img === image))
    assert.equal(ctx.globalAlpha, 1, 'atmosphere leaves the UI fully opaque')
  }
})

// Control completion order explicitly, including callbacks from abandoned loads.
function loader(t) {
  const old = global.wx
  const pending = []
  global.wx = { createImage() {
    const image = {}
    pending.push(image)
    return image
  } }
  t.after(() => { if (old === undefined) delete global.wx; else global.wx = old })
  return { rm: new ResourceManager(), pending }
}

test('images are published together and stale loads cannot replace newer artwork', async t => {
  const { rm, pending } = loader(t)
  const progress = []
  const first = rm.loadAll(() => assert.fail('stale progress'))
  const stale = pending.splice(0)
  const second = rm.loadAll(value => progress.push(value))
  assert.deepEqual(pending.map(img => img.src).sort(), Object.values(IMAGE_FILES).sort())
  for (const img of pending.slice(1).reverse()) img.onload()
  assert.equal(rm.loaded, false)
  assert.deepEqual(rm.images, {})
  pending[0].onload()
  await second
  assert.equal(rm.loaded, true)
  assert.deepEqual(progress, pending.map((_, i) => Math.round((i + 1) * 100 / pending.length)))
  for (const img of stale) img.onload()
  await first
  for (const [key, file] of Object.entries(IMAGE_FILES)) {
    assert.equal(rm.images[key], pending.find(img => img.src === file), file)
  }
})

test('a failed theme identifies the missing file and can be retried', async t => {
  const { rm, pending } = loader(t)
  const load = rm.loadAll()
  for (const img of pending.splice(0)) {
    if (img.src === IMAGE_FILES.hell) img.onerror()
    else img.onload()
  }
  await assert.rejects(load, error => error.message.includes(IMAGE_FILES.hell))
  assert.equal(rm.loaded, false)
  assert.deepEqual(rm.images, {})
  const retry = rm.loadAll()
  for (const img of pending) img.onload()
  await retry
  assert.equal(rm.loaded, true)
  assert.equal(rm.images.hell.src, IMAGE_FILES.hell)
})
