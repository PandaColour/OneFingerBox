const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { normalizeData } = require('../js/storage')
const { drawHUD } = require('../js/playfield')
const { drawPlate, dropHeight, drawDeviceEffects } = require('../js/device-art')
const { ACTOR_SIZE } = require('../js/actors')

// Record the game's actual drawing commands without a DOM or a native canvas.
function render(draw) {
  const log = { labels: [], strokes: [], fills: [], images: [], moves: [] }
  const stack = []
  const ctx = new Proxy(
    { globalAlpha: 1 },
    {
      get(target, key) {
        if (key in target) return target[key]
        return (...args) => {
          for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n), key + ' received ' + n)
          if (key === 'save') stack.push({ ...target })
          if (key === 'restore') Object.assign(target, stack.pop())
          if (key === 'fillText') log.labels.push(args[0])
          if (key === 'fill') log.fills.push(target.fillStyle)
          if (key === 'stroke') log.strokes.push(target.strokeStyle)
          if (key === 'translate') log.moves.push(args)
          if (key === 'drawImage') log.images.push({ alpha: target.globalAlpha, args })
        }
      },
    }
  )
  draw(ctx)
  assert.equal(stack.length, 0)
  assert.equal(ctx.globalAlpha, 1)
  return log
}

function scene(level) {
  const storage = { loadGameData: () => normalizeData({ unlockedLevel: level }), saveGameData() {} }
  const s = new GameScene({ images: { actors: {} } }, { playSound() {} }, storage, () => {})
  s.show({ level })
  return s
}

test('five heart slots reflect carried life, with the correct next-stage and retry messages', () => {
  const s = scene(5)
  s.blood = 4
  const hud = render((ctx) => drawHUD(s, ctx))
  const hearts = hud.images.filter(({ args }) => args[1] === ACTOR_SIZE * 6 && args[2] === ACTOR_SIZE * 5)
  assert.deepEqual(
    hearts.map((h) => h.alpha),
    [1, 1, 1, 1, 0.23]
  )
  s.finishLevel(true)
  assert.ok(render((ctx) => s.render(ctx)).labels.includes('下一关带入 4 颗心'))
  const loss = scene(7)
  loss.finishLevel(false)
  assert.ok(render((ctx) => loss.render(ctx)).labels.includes('重新挑战恢复 3 颗心'))
})

test('floor reveal follows travel direction and distinguishes a shortcut from clearing a floor', () => {
  const s = scene(16)
  assert.ok(render((ctx) => s.render(ctx)).labels.includes('2'))
  s.changeFloor(1, true)
  s.update(330)
  const up = render((ctx) => s.render(ctx))
  assert.ok(up.labels.includes('穿过地洞') && up.labels.includes('前往第 2 层'))
  assert.ok(up.moves[0][1] > 0)
  s.update(330)
  s.changeFloor(0, true)
  s.update(330)
  const down = render((ctx) => s.render(ctx))
  assert.ok(down.labels.includes('前往第 1 层'))
  assert.ok(down.moves[0][1] < 0)
  s.update(330)
  s.monsters = []
  s.monsterSpawnIndex = s.monsterQueue.length
  s.checkWinCondition()
  assert.ok(render((ctx) => s.render(ctx)).labels.includes('第 1 层已清空'))
})

test('risk, single use, expiration and both timer phases have readable markers', () => {
  const plate = { elements: ['fire', 'vortex', 'bolt'], once: true, risky: true, expiresAt: 8500 }
  const read = (d) => render((ctx) => drawPlate(ctx, 50, 50, { ...plate, ...d }, 1500)).labels
  assert.deepEqual(read({}), ['!', '1', '7'])
  assert.ok(read({ firesAt: 16500 }).includes('15'))
  assert.ok(read({ readyAt: 12500 }).includes('11'))
  const s = scene(10)
  s.monsters.forEach((m) => {
    m.static = true
  })
  s.hero.col = s.devices[0].col
  s.hero.row = s.devices[0].row
  s.updateHeroAnim()
  s.update(40)
  assert.ok(render((ctx) => s.render(ctx)).labels.includes('雷电 · 15 秒后发动'))
  s.update(1050)
  assert.ok(render((ctx) => s.render(ctx)).labels.includes('雷电 · 14 秒后发动'))
})

test('fire draws one continuous jet per open lane, clipped to the original cast', () => {
  const s = scene(3)
  const d = s.devices[0]
  s.hero.col = d.col
  s.hero.row = d.row
  s.updateHeroAnim()
  s.update(20)
  const fire = s.deviceEffects.filter((e) => e.kind === 'fire')
  assert.ok(fire.length > 1)
  const directions = new Set(fire.filter((e) => e.dc || e.dr).map((e) => e.dc + ',' + e.dr))
  const { fills } = render((ctx) => drawDeviceEffects(s, ctx))
  assert.equal(fills.filter((color) => color === '#ff8019').length, directions.size)
})

test('equipment falls, bounces and lands while combined spell effects expire separately', () => {
  const item = { bornAt: 500 }
  const offsets = [500, 830, 890, 1000].map((elapsed) => dropHeight({ elapsed }, item))
  assert.ok(offsets[0] > 60 && offsets[1] === 0 && offsets[2] > 0 && offsets[3] === 0)
  const s = scene(16)
  s.deviceEffects = ['fire', 'vortex', 'bolt'].map((kind, col) => ({
    kind,
    col,
    row: 0,
    dc: 0,
    dr: -1,
    start: 0,
    duration: kind === 'bolt' ? 550 : 1200,
  }))
  const frame = (time) => {
    s.elapsed = time
    return render((ctx) => drawDeviceEffects(s, ctx))
  }
  const early = frame(150)
  assert.ok(early.fills.includes('#ff8019') && early.strokes.includes('#1d60ad'))
  assert.ok(early.strokes.includes('#935af4'))
  const late = frame(660)
  assert.ok(!late.strokes.includes('#935af4') && late.fills.includes('#ff8019'))
  assert.equal(frame(1200).moves.length, 0)
})

test('hostile push warning extends beyond the crate up to a wall and stun overrides the prompt', () => {
  const s = scene(3)
  s.grid[5].fill(0)
  s.barriers = s.barriers.filter((b) => b.row !== 5)
  s.placeBox({ col: 1, row: 5 })
  s.placeBox({ col: 5, row: 5 })
  const intent = { push: true, box: s.getBarrierAt(1, 5), dc: 1, dr: 0, steps: 7 }
  s.monsters = [{ col: 0, row: 5, type: 7, intent, warnTime: 600 }]
  const log = render((ctx) => s.render(ctx))
  assert.equal(log.fills.filter((color) => color === '#ff334d').length, 3)
  assert.ok(log.labels.includes('怪物推箱，躲开红线！'))
  s.stunTime = 650
  assert.ok(render((ctx) => s.render(ctx)).labels.includes('撞晕了！'))
})
