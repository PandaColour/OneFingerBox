const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { BARRIER, PROP, MONSTER, GAME_MODE, LEVELS } = require('../js/config')

function game(level = 1) {
  const data = { currentLevel: 1, unlockedLevel: 1, blood: 3, boxProp: 0, levelStars: {} }
  const audio = { stopBGM() {}, playSound() {} }
  const storage = { loadGameData: () => structuredClone(data), saveGameData: value => Object.assign(data, structuredClone(value)) }
  const scene = new GameScene({ images: {} }, audio, storage, () => {})
  scene.show({ level })
  return scene
}
function tick(scene, ms) {
  for (let t = 0; t < ms; t += 20) scene.update(Math.min(20, ms - t))
}
function tap(scene, col, row) {
  const pos = scene.gridToScreen(col, row)
  scene.onTouchEnd(pos.x + 38, pos.y + 35)
}
function emptyGame() {
  const scene = game(2)
  scene.grid = Array.from({ length: 10 }, () => Array(8).fill(0))
  scene.barriers = []; scene.monsters = []; scene.monsterQueue = []
  scene.hero.col = 2; scene.hero.row = 5; scene.updateHeroAnim()
  return scene
}
function box(scene, col, row, type = BARRIER.BOX) {
  const p = scene.gridToScreen(col, row)
  const b = { col, row, type, animX: p.x, animY: p.y }
  scene.barriers.push(b); scene.grid[row][col] = type
  return b
}

test('C++ row zero is top; grid follows the original 77px floor tiles', () => {
  const s = game()
  assert.equal(s.gridToScreen(1, 0).x - s.gridToScreen(0, 0).x, 77)
  assert.equal(s.gridToScreen(0, 1).y - s.gridToScreen(0, 0).y, 70)
  for (let row = 0; row < 10; row++) for (let col = 0; col < 8; col++) {
    const p = s.gridToScreen(col, row)
    assert.deepEqual(s.screenToGrid(p.x + 38, p.y + 35), { col, row })
  }
})

test('pushing and shattering a box keeps hero in place as in C++', () => {
  const s = emptyGame()
  const b = box(s, 2, 4)
  box(s, 2, 1, BARRIER.STONE)
  s.pushBox(b)
  assert.deepEqual([s.hero.col, s.hero.row], [2, 5])
  tick(s, 1000)
  assert.deepEqual([b.col, b.row], [2, 2])
  s.hero.row = 3; s.updateHeroAnim(); s.pushBox(b)
  assert.equal(s.barriers.includes(b), false)
  assert.equal(s.hero.row, 3)
})

test('sliding box collides with a monster that enters after the push begins', () => {
  const s = emptyGame(); const b = box(s, 2, 4)
  s.pushBox(b)
  const p = s.gridToScreen(2, 2)
  s.monsters.push({ col: 2, row: 2, animX: p.x, animY: p.y, type: MONSTER.BUG, static: true })
  tick(s, 1500)
  assert.equal(s.monsters.length, 0)
  assert.equal(s.score, 100)
})

test('removing a moving box cancels its animation without leaving phantom grid cells', () => {
  const s = emptyGame(); const b = box(s, 2, 4)
  s.pushBox(b); s.destroyBox(b); tick(s, 1800)
  assert.equal(s.anims.length, 0)
  assert.equal(s.grid.flat().filter(v => v === BARRIER.BOX).length, 0)
})

test('hero base speed is 1.1x; shoes double it without stacking and damage resets it', () => {
  const s = emptyGame()
  const stepDuration = () => { s.heroPath = [{ col: 3, row: 5 }]; s.moveHeroStep(); return s.heroAnim.duration }
  const base = 300 / 1.1
  assert.equal(stepDuration(), base)
  s.collectProp({ type: PROP.SHOES, col: 2, row: 5 }); assert.equal(stepDuration(), base / 2)
  s.collectProp({ type: PROP.SHOES, col: 2, row: 5 }); assert.equal(stepDuration(), base / 2)
  s.collectProp({ type: PROP.SHOES, col: 2, row: 5 }); assert.equal(stepDuration(), base / 2)
  s.heroHurt(); assert.equal(stepDuration(), base)
  s.collectProp({ type: PROP.REDHEART, col: 2, row: 5 })
  s.collectProp({ type: PROP.REDHEART, col: 2, row: 5 })
  assert.equal(s.blood, 3)
})

test('themes alternate every two levels without changing maps or hero geometry', () => {
  const expected = ['normal', 'normal', 'garden', 'garden', 'ice', 'ice', 'hell', 'hell']
  for (let level = 1; level <= 36; level++) {
    const s = game(level)
    assert.equal(s.theme?.id, expected[(level - 1) % 8])
    assert.deepEqual([s.hero.col, s.hero.row], [4, 5])
    if (level <= 30) assert.deepEqual(s.grid, LEVELS[level - 1].map)
    const theme = s.theme, grid = s.grid
    s.show({ resume: true })
    assert.equal(s.theme, theme)
    assert.equal(s.grid, grid)
  }
})

test('real hero displacement doubles after physically collecting shoes', () => {
  const normal = emptyGame(), boosted = emptyGame()
  const shoePosition = boosted.gridToScreen(2, 5)
  boosted.props.push({ type: PROP.SHOES, col: 2, row: 5, animX: shoePosition.x, animY: shoePosition.y })
  boosted.checkPropCollect()
  assert.equal(boosted.props.length, 0)
  const startX = normal.hero.animX
  assert.equal(normal.moveHeroTo(3, 5), true)
  assert.equal(boosted.moveHeroTo(3, 5), true)
  tick(normal, 100); tick(boosted, 100)
  const normalDistance = normal.hero.animX - startX
  assert.ok(Math.abs(normalDistance - 77 * 100 / (300 / 1.1)) < 1e-8)
  assert.ok(Math.abs(boosted.hero.animX - startX - normalDistance * 2) < 1e-8)
  tick(boosted, 37)
  assert.equal(boosted.hero.col, 3)
  assert.equal(boosted.heroMoving, false)
  assert.equal(normal.hero.col, 2)
  tick(normal, 173)
  assert.equal(normal.hero.col, 3)
  assert.equal(normal.heroMoving, false)
})

test('damage protection uses game time, not wall-clock timers', () => {
  const s = emptyGame(); s.heroHurt()
  assert.equal(s.stopHeroCheck, true)
  tick(s, 1520)
  assert.equal(s.stopHeroCheck, false)
})

test('tutorial automatically adds cherry boxes and wins without a supplement-button tap', () => {
  const s = game()
  for (const [c, r] of [[2,8],[2,7],[2,3],[2,2],[2,4],[3,5]]) { tap(s, c, r); tick(s, 4000) }
  assert.equal(s.boxProp, 0)
  assert.ok(s.getBarrierAt(4, 3))
  assert.deepEqual([s.handCol, s.handRow], [4, 4])
  tap(s, 4, 4); tick(s, 3000)
  assert.equal(s.state, 'playing')
  tap(s, 4, 3); tick(s, 3000)
  assert.equal(s.state, 'win')
  assert.equal(s.monsters.length, 0)
  assert.equal(s.data.unlockedLevel, 2)
  assert.equal(s.data.boxProp, 0)
  s.initLevel(); tick(s, 100)
  assert.equal(s.state, 'playing', 'replaying tutorial clears old completion state')
})

test('collecting a cherry automatically generates three boxes exactly once', () => {
  const s = emptyGame(), p = s.gridToScreen(3, 5)
  s.props.push({ col: 3, row: 5, type: PROP.CHERRY, animX: p.x, animY: p.y })
  s.moveHeroTo(3, 5); s.update(32)
  assert.equal(s.barriers.length, 3)
  assert.equal(s.boxProp, 0)
  assert.equal(s.score, 1000)
  assert.equal(s.grid[5][2], 0)
  assert.equal(s.grid[5][3], 0)
  tick(s, 500)
  assert.equal(s.barriers.length, 3)
})

test('a cherry with no space waits and automatically supplements when space opens', () => {
  const s = emptyGame()
  for (const row of s.grid) row.fill(BARRIER.STONE)
  s.grid[5][2] = 0
  s.collectProp({ type: PROP.CHERRY, col: 2, row: 5 })
  assert.equal(s.boxProp, 1)
  assert.equal(s.barriers.length, 0)
  s.grid[4][3] = 0
  s.update(16)
  assert.equal(s.grid[4][3], BARRIER.BOX)
  assert.equal(s.boxProp, 0)
})

test('pending cherries do not render or respond to a manual supplement button', () => {
  const s = emptyGame(), labels = []
  s.boxProp = 1
  s.rm.drawFrame0 = () => {}
  const ctx = new Proxy({ fillText: text => labels.push(text) }, { get: (target, key) => target[key] || (() => {}) })
  s.drawHUD(ctx)
  assert.equal(labels.some(text => String(text).includes('补箱')), false)
  s.onTouchEnd(575, 910)
  assert.equal(s.boxProp, 1)
  assert.equal(s.barriers.length, 0)
})

test('normal victory saves cherries together with progress and life', () => {
  const s = game(2)
  s.boxProp = 4; s.monsters = []; s.monsterSpawnIndex = s.monsterQueue.length
  s.checkWinCondition()
  assert.equal(s.state, 'win')
  assert.equal(s.storage.loadGameData().boxProp, 4)
})

test('extra boxes cannot spawn on monsters, props or hero route', () => {
  const s = emptyGame()
  for (let row = 0; row < 10; row++) for (let col = 0; col < 8; col++) s.grid[row][col] = BARRIER.STONE
  s.grid[5][2] = 0; s.grid[4][2] = 0
  const p = s.gridToScreen(2, 4)
  s.monsters = [{ col: 2, row: 4, animX: p.x, animY: p.y, static: true }]
  s.boxProp = 1; s.addBoxAtRandom()
  assert.equal(s.grid[4][2], 0)
  assert.equal(s.boxProp, 1, 'no space must not spend cherry')
})

test('depth follows current animated feet, props keep original row-1 offset', () => {
  const s = emptyGame(); const b = box(s, 2, 5)
  s.hero.row = 7
  s.hero.animY = s.gridToScreen(2, 4).y
  let list = s.getDrawList()
  assert.ok(list.findIndex(x => x.entity === s.hero) < list.findIndex(x => x.entity === b))
  s.hero.animY = s.gridToScreen(2, 6).y
  list = s.getDrawList()
  assert.ok(list.findIndex(x => x.entity === b) < list.findIndex(x => x.entity === s.hero))
  const p = { col: 2, row: 5, animX: b.animX, animY: b.animY, type: PROP.BOMB }
  s.props.push(p)
  list = s.getDrawList()
  assert.ok(list.findIndex(x => x.entity === p) < list.findIndex(x => x.entity === b))
  assert.deepEqual(s.getDrawList().map(x => x.entity), list.map(x => x.entity))
})

test('foreground trees and HUD render after world sprites; result renders last', () => {
  const s = emptyGame(), calls = []
  s.rm = { images: {}, drawFrame0: (_, frame) => calls.push(frame), drawFrame1: (_, frame) => calls.push(frame) }
  const ctx = new Proxy({}, { get(target, key) { return key in target ? target[key] : () => {} } })
  s.state = 'win'
  s.render(ctx)
  const hero = calls.indexOf('hero_standby')
  assert.ok(hero >= 0)
  assert.ok(calls.indexOf('tree_small') > hero)
  assert.ok(calls.indexOf('tree_big') > calls.indexOf('tree_small'))
  assert.ok(calls.indexOf('pause_normal') > calls.indexOf('tree_big'))
  assert.ok(calls.indexOf('result') > calls.indexOf('pause_normal'))
})

test('equal-depth sprites preserve creation order, including boxes added after the hero', () => {
  const s = emptyGame()
  const p = s.gridToScreen(3, 5)
  const b = { col: 3, row: 5, type: BARRIER.BOX, animX: p.x, animY: p.y }
  s.addWorldEntity('barriers', b)
  const list = s.getDrawList()
  assert.ok(list.findIndex(x => x.entity === s.hero) < list.findIndex(x => x.entity === b))
})

test('all authored levels initialize without mutating source maps', () => {
  const snapshot = JSON.stringify(LEVELS)
  for (let level = 1; level <= 31; level++) {
    const s = game(level)
    assert.equal(s.grid.length, 10)
    assert.equal(s.grid[s.hero.row][s.hero.col], 0)
    assert.equal(s.gameMode, level === 1 ? GAME_MODE.TUTORIAL : GAME_MODE.NORMAL)
    tick(s, 200)
  }
  assert.equal(JSON.stringify(LEVELS), snapshot)
})

test('endless maps preserve C++ box progression and monster count', () => {
  for (const [level, boxes, monsters] of [[31,18,20],[32,17,21],[42,12,26],[43,12,26],[44,15,27],[100,15,30]]) {
    const s = game(level)
    assert.equal(s.grid.flat().filter(x => x === BARRIER.BOX).length, boxes, 'boxes at ' + level)
    assert.ok(s.grid.flat().includes(BARRIER.STONE))
    assert.ok(s.grid.flat().includes(BARRIER.SMALLTREE))
    assert.ok(s.grid[0].every(x => x === 0) && s.grid[9].every(x => x === 0))
    assert.equal(s.monsterQueue.length, monsters)
    assert.ok(s.monsterQueue.filter(x => x !== MONSTER.BUG).length <= Math.floor(monsters / 2))
  }
})

test('normal play can retarget a walking hero without teleporting or waiting for the old route', () => {
  const s = emptyGame()
  s.moveHeroTo(6, 5); tick(s, 100)
  const before = { x: s.hero.animX, y: s.hero.animY }
  tap(s, 2, 7)
  assert.deepEqual(s.heroPath.at(-1), { col: 2, row: 7 })
  assert.deepEqual({ x: s.hero.animX, y: s.hero.animY }, before)
  tick(s, 1600)
  assert.deepEqual([s.hero.col, s.hero.row], [2, 7])
})

test('normal play can move while a box slides', () => {
  const s = emptyGame(); s.pushBox(box(s, 2, 4))
  tap(s, 3, 5)
  assert.equal(s.heroMoving, true)
  tick(s, 320)
  assert.equal(s.hero.col, 3)
  assert.ok(s.anims.length > 0)
})

test('tapping the visible top of a box pushes that box, not the tile behind it', () => {
  const s = emptyGame(); const b = box(s, 2, 4)
  const p = s.gridToScreen(2, 4)
  s.onTouchEnd(p.x + 38, p.y - 10)
  assert.equal(b.moving, true)
  assert.equal(s.heroMoving, false)
})

test('tutorial always restores the original three lives', () => {
  const s = game()
  s.data.blood = 1; s.initLevel()
  assert.equal(s.blood, 3)
})

test('endless defeat resets the challenge to 31 and victory offers replay', () => {
  const s = game(36)
  s.data.endlessLevel = 36; s.data.unlockedLevel = 36; s.blood = 1
  s.heroHurt()
  assert.equal(s.storage.loadGameData().endlessLevel, 31)
  assert.equal(s.storage.loadGameData().currentLevel, 31)
  const navigations = []
  s.onNavigate = (...args) => navigations.push(args)
  s.state = 'win'
  s.handleResultTouch(120, 700)
  assert.deepEqual(navigations[0], ['game', { level: 36 }])
})

test('monster waves start with six and refill vacancies once per second', () => {
  const s = game(2)
  assert.equal(s.monsters.length, 6)
  s.monsters.splice(0, 3)
  s.spawnMonsters(999); assert.equal(s.monsters.length, 3)
  s.spawnMonsters(1); assert.equal(s.monsters.length, 6)
})

test('monsters do not block a hero route and retain an existing chase route', () => {
  const s = emptyGame(), p = s.gridToScreen(3, 5)
  const m = { col: 3, row: 5, animX: p.x, animY: p.y, moveDuration: 1000, path: [{ col: 3, row: 6 }, { col: 2, row: 6 }] }
  s.monsters.push(m)
  assert.equal(s.moveHeroTo(3, 5), true)
  s.moveMonster(m)
  assert.deepEqual([m.col, m.row], [3, 6])
  assert.deepEqual(m.path, [{ col: 2, row: 6 }])
})

test('original 70 by 65 collision rectangles and cherry score are preserved', () => {
  const s = emptyGame()
  assert.equal(s.overlaps({ animX: 0, animY: 0 }, { animX: 69, animY: 64 }), true)
  assert.equal(s.overlaps({ animX: 0, animY: 0 }, { animX: 71, animY: 0 }), false)
  s.collectProp({ type: PROP.CHERRY, col: 2, row: 5 })
  assert.equal(s.score, 1000)
})

test('a new obstacle stops a sliding box without duplicate or phantom grid cells', () => {
  const s = emptyGame(), b = box(s, 2, 4)
  s.pushBox(b); tick(s, 320)
  box(s, 2, 1, BARRIER.STONE)
  tick(s, 1500)
  assert.equal(b.row, 2)
  assert.equal(s.grid[1][2], BARRIER.STONE)
  assert.equal(s.grid.flat().filter(x => x === BARRIER.BOX).length, 1)
  assert.equal(s.anims.length, 0)
})

test('endless map generation terminates even with a constant random source', () => {
  const { generateEndlessLevel } = require('../js/endless-level')
  const data = generateEndlessLevel(31, () => 0)
  assert.equal(data.map.flat().filter(x => x === BARRIER.BOX).length, 18)
  assert.equal(data.monsters.length, 20)
})

test('a hero picks up a heart on physical contact before finishing the step', () => {
  const s = emptyGame(), p = s.gridToScreen(3, 5)
  s.blood = 1
  s.props.push({ col: 3, row: 5, type: PROP.REDHEART, animX: p.x, animY: p.y })
  s.moveHeroTo(3, 5); s.update(32)
  assert.equal(s.heroMoving, true)
  assert.equal(s.blood, 2)
  assert.equal(s.props.length, 0)
})

test('moving hero can only push a box adjacent to the current physical cell', () => {
  const s = emptyGame(), b = box(s, 2, 4)
  s.moveHeroTo(3, 5); tick(s, 200)
  tap(s, 2, 4)
  assert.equal(!!b.moving, false)
})
