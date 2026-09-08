const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { LevelScene } = require('../js/level-scene')
const { SettingScene } = require('../js/setting-scene')
const { normalizeData } = require('../js/storage')

function fixture() {
  const text = [], frames = [], nav = []
  const ctx = new Proxy({ fillText: s => text.push(String(s)), strokeText: s => text.push(String(s)) }, { get: (o, k) => k in o ? o[k] : () => {} })
  const rm = { images: {}, drawImage() {}, drawPanel() {}, drawFrame0: (ctx, name, ...rect) => frames.push({ name, rect }), drawFrame1: (ctx, name, ...rect) => frames.push({ name, rect }) }
  const audio = { playBGM() {}, stopBGM() {}, playSound() {}, toggleMusic() {}, toggleSound() {} }
  const storage = { loadGameData: () => normalizeData({ unlockedLevel: 31, currentLevel: 1 }), saveGameData() {} }
  return { ctx, rm, audio, storage, text, frames, nav, navigate: (...args) => nav.push(args) }
}

test('HUD and tutorial render only numeric text; original LV and score sprites remain', () => {
  const f = fixture(), s = new GameScene(f.rm, f.audio, f.storage, f.navigate)
  for (const level of [1, 3, 5, 7]) {
    s.show({ level }); s.drawHUD(f.ctx)
  }
  assert.ok(f.text.every(s => /^[\d -]+$/.test(s)), f.text.join('|'))
  assert.equal(f.frames.filter(x => x.name === 'LV').length, 4)
})

test('result overlays match garden, ice and volcanic palettes while normal stays original', () => {
  const f = fixture(), s = new GameScene(f.rm, f.audio, f.storage, f.navigate)
  const fills = []
  f.ctx.fillRect = () => fills.push(f.ctx.fillStyle)
  for (const [level, overlay] of [[1, 'rgba(0,0,0,0.8)'], [3, 'rgba(236,247,205,0.82)'], [5, 'rgba(231,245,255,0.82)'], [7, 'rgba(35,23,32,0.78)']]) {
    s.show({ level }); s.state = 'win'; s.drawResult(f.ctx)
    assert.equal(fills.at(-1), overlay)
    if (level === 3 || level === 5) assert.notEqual(f.ctx.fillStyle, '#fff', 'score needs dark ink on a light veil')
    if (level === 7) assert.equal(f.ctx.fillStyle, '#fff0dd', 'score needs light ink on volcanic veil')
  }
})

test('result uses C++ button sizes and positions; no extra prose or large panel', () => {
  const f = fixture(), s = new GameScene(f.rm, f.audio, f.storage, f.navigate)
  s.show({ level: 3 }); s.state = 'win'; s.drawResult(f.ctx)
  assert.ok(f.text.every(s => /^[\d -]+$/.test(s)), f.text.join('|'))
  assert.deepEqual(f.frames.find(x => x.name === 'menu_normal').rect, [247, 670.5, 146, 79])
  s.state = 'lose'; f.frames.length = 0; f.text.length = 0; s.drawResult(f.ctx)
  assert.ok(f.text.every(s => /^[\d -]+$/.test(s)), f.text.join('|'))
  assert.deepEqual(f.frames.find(x => x.name === 'restart_normal').rect, [442.5, 668, 155, 84])
  s.handleResultTouch(320, 780); assert.equal(f.nav.length, 0)
  s.handleResultTouch(120, 710); assert.deepEqual(f.nav.pop(), ['level'])
  s.handleResultTouch(520, 710); assert.deepEqual(f.nav.pop(), ['game', { level: 3 }])
})

test('level UI has only numbered slots, arrows and settings; removed footer is inactive', () => {
  const f = fixture(), s = new LevelScene(f.rm, f.audio, f.storage, f.navigate)
  s.show(); s.render(f.ctx)
  assert.ok(f.text.every(s => /^\d+$/.test(s)), f.text.join('|'))
  assert.equal(f.frames.filter(x => x.name === 'level_arrow_normal').length, 2)
  s.onTouchStart(95, 915); s.onTouchEnd(95, 915); assert.equal(f.nav.length, 0)
  s.onTouchStart(580, 160); s.onTouchEnd(580, 160); assert.equal(s.page, 2)
  s.onTouchStart(600, 830); s.onTouchEnd(600, 830)
  assert.deepEqual(f.nav.pop(), ['setting', { fromScene: 'level' }])
  s.show({ resume: true }); assert.equal(s.page, 2)
})

test('settings icons resume game or previous menu and omit added retry/text buttons', () => {
  const f = fixture(), s = new SettingScene(f.rm, f.audio, f.navigate)
  s.show({ fromGame: true, level: 5 }); s.render(f.ctx)
  assert.deepEqual(f.text, [])
  s.onTouchEnd(320, 755); assert.equal(f.nav.length, 0)
  s.onTouchEnd(320, 240); assert.deepEqual(f.nav.pop(), ['game', { level: 5, resume: true }])
  s.show({ fromScene: 'level' }); s.onTouchEnd(320, 240)
  assert.deepEqual(f.nav.pop(), ['level', { resume: true }])
})
