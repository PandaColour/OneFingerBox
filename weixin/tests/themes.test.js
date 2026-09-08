const { test } = require('node:test')
const assert = require('node:assert/strict')
const { ResourceManager } = require('../js/resource-manager')
const { THEME_IMAGE_FILES, THEMES } = require('../js/themes')
const { SceneManager } = require('../js/scene-manager')

test('letterboxing matches current game or paused theme and resets on menus', () => {
  const fills = [], ctx = new Proxy({ fillRect() { fills.push(this.fillStyle) } }, { get: (target, key) => key in target ? target[key] : () => {} })
  const manager = Object.create(SceneManager.prototype)
  Object.assign(manager, { ctx, canvas: { width: 750, height: 1334 }, dpr: 2, offsetX: 0, offsetY: 60, scale: 1 })
  for (const [name, scene, expected] of [
    ['game', { theme: THEMES.ice }, '#e3f5ff'],
    ['setting', { fromGame: true, level: 7 }, THEMES.hell.letterbox],
    ['game', { theme: THEMES.garden }, THEMES.garden.letterbox],
    ['main', {}, THEMES.normal.panel],
    ['level', {}, THEMES.normal.panel],
  ]) {
    manager.currentSceneName = name; manager.currentScene = { ...scene, render() {} }
    manager.render(); assert.equal(fills.at(-1), expected)
  }
})

test('theme loading copies original actors and UI, clearing only four obstacle cells', async () => {
  const canvases = [], progress = []
  global.wx = {
    createImage: () => ({ width: 8, height: 8, set src(value) { this.path = value; queueMicrotask(() => this.onload()) } }),
    createCanvas() {
      const calls = [], clears = [], ctx = {
        clearRect(...args) { clears.push(args) },
        drawImage(...args) { calls.push(args) },
        getImageData() { const data = new Uint8ClampedArray(256); for (let i = 0; i < data.length; i += 4) data.set([255,0,255,255], i); for (const [x,y] of [[1,1],[5,1],[1,5],[5,5]]) data.set([0,0,0,255], (y*8+x)*4); return { width: 8, height: 8, data } },
        putImageData() {},
      }
      const canvas = { calls, clears, getContext: () => ctx }; canvases.push(canvas); return canvas
    },
  }
  const rm = new ResourceManager()
  await rm.loadAll(n => progress.push(n))
  assert.equal(Object.keys(THEME_IMAGE_FILES).length, 6)
  assert.equal(canvases.length, 9)
  assert.equal(progress.at(-1), 100)
  assert.equal(rm.loaded, true)
  for (const theme of ['garden', 'ice', 'hell']) for (const sheet of ['sheet0', 'sheet1']) {
    rm.theme = theme
    const img = rm.getImage(sheet)
    assert.equal(img.width, 1024)
    assert.equal(img.height, sheet === 'sheet0' ? 1024 : 512)
    assert.deepEqual(img.calls[0], [rm.images[sheet], 0, 0], 'start from original RGBA including UI shadows')
    if (sheet === 'sheet1') {
      assert.deepEqual(img.clears, [[341,316,80,96],[422,316,129,125],[552,316,41,100]])
    } else {
      assert.deepEqual(img.clears, [[831,0,80,95]])
    }
    assert.equal(img.calls.length, 1 + img.clears.length)
    for (let i = 1; i < img.calls.length; i++) assert.deepEqual(img.calls[i].slice(5), img.clears[i - 1], 'only write cleared obstacle regions')
  }
  rm.theme = 'normal'
  assert.equal(rm.getImage('sheet0'), rm.images.sheet0)
  rm.theme = 'ice'
  assert.equal(rm.getImage('game_bg'), rm.images.ice_game_bg)
  assert.equal(rm.getImage('main_bg'), rm.images.main_bg)
})
