const { test } = require('node:test')
const assert = require('node:assert/strict')
const { GameScene } = require('../js/game-scene')
const { BARRIER, PROP, MONSTER, GAME_MODE, LEVELS } = require('../js/config')
const { CAMPAIGN_LENGTH, campaignFloor, floorCount } = require('../js/campaign')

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

test('hero takes 220 ms per tile, shoes double speed without stacking and damage resets it', () => {
  const s = emptyGame()
  const stepDuration = () => { s.heroPath = [{ col: 3, row: 5 }]; s.moveHeroStep(); return s.heroAnim.duration }
  const base = 220
  assert.equal(stepDuration(), base)
  s.collectProp({ type: PROP.SHOES, col: 2, row: 5 }); assert.equal(stepDuration(), base / 2)
  s.collectProp({ type: PROP.SHOES, col: 2, row: 5 }); assert.equal(stepDuration(), base / 2)
  s.collectProp({ type: PROP.SHOES, col: 2, row: 5 }); assert.equal(stepDuration(), base / 2)
  s.heroHurt(); assert.equal(stepDuration(), base)
  s.collectProp({ type: PROP.REDHEART, col: 2, row: 5 })
  s.collectProp({ type: PROP.REDHEART, col: 2, row: 5 })
  assert.equal(s.blood, 4)
})

test('themes alternate every two levels without changing maps or hero geometry', () => {
  const expected = ['normal', 'normal', 'garden', 'garden', 'ice', 'ice', 'hell', 'hell']
  for (let level = 1; level <= CAMPAIGN_LENGTH + 1; level++) {
    const s = game(level)
    assert.equal(s.theme?.id, expected[(level - 1) % 8])
    assert.deepEqual([s.hero.col, s.hero.row], [4, 5])
    if (level <= CAMPAIGN_LENGTH) assert.deepEqual(s.grid, campaignFloor(level).map)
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
  assert.ok(Math.abs(normalDistance - 77 * 100 / 220) < 1e-8)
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
  const ctx = new Proxy({ fillText: text => labels.push(text) }, { get: (target, key) => target[key] || (() => {}) })
  s.render(ctx)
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

test('render draws the board first, then actors, HUD and result', () => {
  const s = emptyGame(), calls = []
  const images = { actors: {}, landscape: {} }
  s.rm = { images }
  const ctx = new Proxy({
    drawImage: image => calls.push(image),
    fillText: text => calls.push(text),
  }, { get(target, key) { return key in target ? target[key] : () => {} } })
  s.state = 'win'
  s.render(ctx)
  assert.equal(calls.filter(x => x === images.landscape).length, 80)
  const hero = calls.indexOf(images.actors)
  assert.ok(hero > calls.lastIndexOf(images.landscape))
  const hud = calls.indexOf('第 2 关')
  assert.ok(hud > hero)
  assert.ok(calls.indexOf('闯关成功！') > hud)
  assert.equal(calls.at(-1), '下一关')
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
  for (let level = 1; level <= CAMPAIGN_LENGTH; level++) {
    const s = game(level)
    assert.equal(s.gameMode, level === 1 ? GAME_MODE.TUTORIAL : GAME_MODE.NORMAL)
    assert.equal(s.floorCount, floorCount(level))
    for (let i = 0; i < s.floorCount; i++) {
      const data = campaignFloor(level, i)
      assert.deepEqual(s.grid, data.map)
      assert.equal(s.grid.length, 10)
      assert.equal(s.grid[s.hero.row][s.hero.col], 0)
      assert.equal(s.floorIndex, i)
      tick(s, 200)
      if (level === 1) break
      s.grid[5][4] = BARRIER.STONE
      s.monsters = []
      s.monsterSpawnIndex = s.monsterQueue.length
      s.checkWinCondition()
      assert.equal(data.map[5][4], 0)
      if (i + 1 < s.floorCount) {
        assert.equal(s.state, 'climbing')
        tick(s, 1100)
      } else assert.equal(s.state, 'win')
    }
  }
  assert.equal(JSON.stringify(LEVELS), snapshot)
})

test('endless mode scales beyond the campaign with open entry lanes and all six species', () => {
  for (const [wave, boxes, monsters] of [[1,15,14],[7,14,17],[13,13,20],[21,12,24],[200,12,24]]) {
    const level = CAMPAIGN_LENGTH + wave
    const s = game(level)
    assert.equal(s.grid.flat().filter(x => x === BARRIER.BOX).length, boxes, 'boxes at ' + level)
    assert.ok(s.grid.flat().includes(BARRIER.STONE))
    assert.ok(s.grid.flat().includes(BARRIER.SMALLTREE))
    assert.ok(s.grid[0].every(x => x === 0) && s.grid[9].every(x => x === 0))
    assert.equal(s.monsterQueue.length, monsters)
    assert.deepEqual(new Set(s.monsterQueue), new Set(Object.values(MONSTER)))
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

test('endless defeat retains the checkpoint and victory offers replay', () => {
  const level = CAMPAIGN_LENGTH + 6
  const s = game(level)
  s.data.endlessLevel = level; s.data.unlockedLevel = level; s.blood = 1
  s.heroHurt()
  assert.equal(s.storage.loadGameData().endlessLevel, level)
  assert.equal(s.storage.loadGameData().currentLevel, level)
  assert.equal(s.storage.loadGameData().blood, 3)
  const navigations = []
  s.onNavigate = (...args) => navigations.push(args)
  s.state = 'win'
  s.handleResultTouch(199, 710)
  assert.deepEqual(navigations[0], ['game', { level }])
})

test('monster waves start with six and refill vacancies once per second', () => {
  const s = game(21)
  assert.equal(s.monsters.length, 6)
  assert.deepEqual(s.monsters.map(m => m.col), [0,3,7,1,6,4])
  s.monsters.splice(0, 3)
  s.spawnMonsters(999); assert.equal(s.monsters.length, 3)
  s.spawnMonsters(1); assert.equal(s.monsters.length, 6)
})

test('monsters do not block a hero route and red monsters track the hero', () => {
  const s = emptyGame(), p = s.gridToScreen(3, 5)
  const m = { type: MONSTER.RED, col: 3, row: 5, animX: p.x, animY: p.y }
  s.monsters.push(m)
  assert.equal(s.moveHeroTo(3, 5), true)
  s.moveMonster(m)
  assert.deepEqual([m.col, m.row], [2, 5])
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
  const data = generateEndlessLevel(CAMPAIGN_LENGTH + 1, () => 0)
  assert.equal(data.map.flat().filter(x => x === BARRIER.BOX).length, 15)
  assert.equal(data.monsters.length, 14)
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

function monster(s, type, col, row, overrides = {}) {
  const p = s.gridToScreen(col, row)
  return s.addWorldEntity('monsters', {
    type, col, row, animX: p.x, animY: p.y, moveDuration: 0, moveElapsed: 0,
    dc: 0, dr: 1, warnTime: 0, ...overrides,
  })
}

test('a wolf telegraphs a fixed lane, overshoots a dodge, then rests', () => {
  const s = emptyGame()
  const wolf = monster(s, MONSTER.WOLF, 2, 2)
  s.moveMonster(wolf)
  assert.deepEqual(wolf.intent, { dc: 0, dr: 1, steps: 4 })
  assert.ok(wolf.warnTime >= 750)
  s.moveHeroTo(3, 5)
  tick(s, wolf.warnTime - 1)
  assert.equal(wolf.row, 2)
  assert.equal(s.hero.col, 3)
  tick(s, 1)
  assert.equal(wolf.row, 3)
  tick(s, 950)
  assert.equal(s.blood, 3)
  assert.deepEqual([wolf.col, wolf.row], [2, 6])
  assert.equal(wolf.intent, null)
  assert.ok(wolf.moveDelay > 0)
})

test('shadow predicts the next step, but a new crate blocks a warned lunge', () => {
  const s = emptyGame()
  const shadow = monster(s, MONSTER.SHADOW, 3, 3)
  assert.ok(s.moveHeroTo(3, 5))
  s.moveMonster(shadow)
  assert.deepEqual(shadow.intent, { dc: 0, dr: 1, steps: 2 })
  box(s, 3, 4)
  tick(s, shadow.warnTime + 150)
  assert.deepEqual([shadow.col, shadow.row], [3, 3])
  assert.equal(shadow.intent, null)
  assert.equal(s.blood, 3)
})

test('bees hold a lane, bats alternate axes, and chasers can route around a wall', () => {
  const s = emptyGame()
  const bee = monster(s, MONSTER.BEE, 4, 5)
  s.moveMonster(bee)
  assert.deepEqual([bee.col, bee.row], [4, 6])
  const bat = monster(s, MONSTER.PURPLE, 5, 2)
  s.moveMonster(bat)
  assert.deepEqual([bat.col, bat.row], [4, 2])
  tick(s, 720)
  assert.deepEqual([bat.col, bat.row], [4, 3])
  box(s, 2, 4, BARRIER.STONE)
  const red = monster(s, MONSTER.RED, 2, 3)
  s.moveMonster(red)
  assert.equal(Math.abs(red.col - 2), 1)
  assert.equal(red.row, 3)
})

test('spawns preserve crates, leave room around the hero and limit simultaneous rushers', () => {
  const s = emptyGame()
  s.hero.row = 0
  s.updateHeroAnim()
  const crate = box(s, 7, 0)
  s.monsterQueue = [9,11,11,11,8,7]
  s.monsterSpawnIndex = 0
  s.spawnMonsters(1000)
  assert.equal(s.getBarrierAt(7, 0), crate)
  assert.equal(s.monsters.length, 4)
  assert.deepEqual(s.monsters.map(m => m.type), [9,11,8,7])
  for (const m of s.monsters) assert.ok(Math.abs(m.col - s.hero.col) + Math.abs(m.row - s.hero.row) >= 4)
  s.killMonster(s.monsters[0])
  s.spawnMonsters(1000)
  assert.equal(s.monsters.length, 4)
  assert.equal(s.monsterSpawnIndex, 5)
  assert.equal(new Set(s.monsters.map(m => m.col + ',' + m.row)).size, s.monsters.length)
})

test('successive moves reserve both ends, keeping another enemy and items out of the lane', () => {
  const s = emptyGame()
  const first = monster(s, MONSTER.RED, 4, 5)
  const second = monster(s, MONSTER.RED, 5, 5)
  s.moveMonster(first)
  assert.deepEqual([first.col, first.row], [3, 5])
  s.moveMonster(second)
  assert.notDeepEqual([second.col, second.row], [4, 5])
  for (const cell of s.emptyCells()) {
    assert.ok(cell.row !== 5 || (cell.col !== 3 && cell.col !== 4 && cell.col !== 5))
  }
})

test('a slow bug entering a crate landing cell is hit on contact after the slide ends', () => {
  const s = emptyGame()
  const crate = box(s, 2, 4)
  for (const [col, row] of [[2,2], [3,2], [4,3], [3,4]]) box(s, col, row, BARRIER.STONE)
  s.pushBox(crate)
  tick(s, 60)
  const bug = monster(s, MONSTER.BUG, 3, 3)
  s.moveMonster(bug)
  assert.deepEqual([bug.col, bug.row], [2, 3])
  tick(s, 85)
  assert.equal(crate.moving, false)
  assert.equal(s.monsters.length, 1, 'feet still separated when the crate lands')
  tick(s, 50)
  assert.equal(s.monsters.length, 0)
  assert.equal(s.kills, 1)
  assert.equal(s.getBarrierAt(2, 3), crate)
})

test('a single sliding crate can defeat multiple types, with a timed streak bonus', () => {
  const s = emptyGame()
  const b = box(s, 2, 4)
  for (const [type, row] of [[6,3],[9,2],[11,1]]) monster(s, type, 2, row, { static: true })
  s.pushBox(b)
  tick(s, 1200)
  assert.equal(s.monsters.length, 0)
  assert.equal(s.score, 100 + 250 + 300 + 50 + 100)
  assert.equal(s.combo, 3)
  assert.equal(s.bestCombo, 3)
  tick(s, s.comboTimer)
  assert.equal(s.combo, 0)
  const target = monster(s, MONSTER.RED, 4, 4)
  s.killMonster(target)
  s.killMonster(target)
  assert.equal(s.combo, 1)
  assert.equal(s.kills, 4)
  s.heroHurt()
  assert.equal(s.combo, 0)
  assert.equal(s.bestCombo, 3)
})

test('bomb kills count once and do not inflate the box streak', () => {
  const s = emptyGame()
  for (const [index, type] of Object.values(MONSTER).entries()) monster(s, type, index, 0)
  s.collectProp({ type: PROP.BOMB, col: 2, row: 5 })
  assert.equal(s.monsters.length, 0)
  assert.equal(s.kills, 6)
  assert.equal(s.score, 500 + 100 + 200 + 150 + 250 + 150 + 300)
  assert.equal(s.bestCombo, 0)
})

test('replenishment restores a usable shot when every crate is gone or stuck', () => {
  for (const stuck of [false, true]) {
    const s = emptyGame()
    if (stuck) box(s, 0, 0)
    s.monsterQueue = [6]
    s.monsterSpawnIndex = 1
    monster(s, MONSTER.BUG, 7, 0, { static: true })
    tick(s, 1700)
    const refill = s.barriers.find(b => b.col !== 0 || b.row !== 0)
    assert.ok(refill)
    assert.equal(s.barriers.length, stuck ? 2 : 1)
    assert.ok(s.pushBox(refill))
    assert.equal(refill.moving, true)
  }
})

test('floor transitions preserve life and score, clearing the last floor saves exactly once', () => {
  const level = Array.from({ length: CAMPAIGN_LENGTH }, (_, i) => i + 1).find(n => floorCount(n) === 3)
  assert.ok(level)
  const s = game(level)
  s.heroHurt()
  s.collectProp({ type: PROP.SHOES, col: 4, row: 5 })
  for (let i = 0; i < 3; i++) {
    const prior = s.score
    for (const m of [...s.monsters]) s.killMonster(m)
    s.monsterSpawnIndex = s.monsterQueue.length
    s.checkWinCondition()
    const score = s.score
    assert.ok(score > prior)
    if (i === 2) break
    assert.equal(s.state, 'climbing')
    tick(s, 1099)
    assert.equal(s.floorIndex, i)
    assert.equal(s.storage.loadGameData().levelStars[level], undefined)
    tick(s, 1)
    assert.equal(s.floorIndex, i + 1)
    assert.equal(s.state, 'playing')
    assert.equal(s.score, score)
    assert.equal(s.combo, 0)
    assert.equal(s.blood, 2)
    assert.equal(s.speedLevel, 1)
  }
  assert.equal(s.state, 'win')
  s.checkWinCondition()
  tick(s, 2000)
  const saved = s.storage.loadGameData()
  assert.equal(saved.currentLevel, level + 1)
  assert.equal(saved.unlockedLevel, level + 1)
  assert.equal(saved.totalKills, s.kills)
  assert.equal(saved.bestScore, s.score)
  assert.equal(saved.bestCombo, s.bestCombo)
  assert.equal(saved.levelStars[level], 3)
  assert.equal(saved.blood, 2)
  s.show({ level })
  assert.equal(s.floorIndex, 0)
  assert.equal(s.kills, 0)
  assert.equal(s.score, 0)
  assert.equal(s.blood, 3)
})

test('stars reward completing, dodging and chaining independently of item drops', () => {
  const s = game(2)
  assert.equal(s.calculateStars(), 3)
  s.heroHurt()
  assert.equal(s.calculateStars(), 2)
  s.bestCombo = 3
  assert.equal(s.calculateStars(), 3)
  s.damageTaken = 2
  assert.equal(s.calculateStars(), 2)
  s.bestCombo = 1
  s.propGetCount = 8
  assert.equal(s.calculateStars(), 1)
})

test('endless advancement is retained through a tutorial replay and earlier losses', () => {
  const s = game(CAMPAIGN_LENGTH + 10)
  s.monsters = []
  s.monsterSpawnIndex = s.monsterQueue.length
  s.checkWinCondition()
  const checkpoint = s.levelNum + 1
  assert.equal(s.storage.loadGameData().endlessLevel, checkpoint)
  s.show({ level: 1 })
  s.onTutorialWin()
  assert.equal(s.storage.loadGameData().currentLevel, checkpoint)
  s.show({ level: 2 })
  s.blood = 1
  s.heroHurt()
  assert.equal(s.state, 'lose')
  assert.equal(s.storage.loadGameData().currentLevel, checkpoint)
  assert.equal(s.storage.loadGameData().endlessLevel, checkpoint)
  s.show({ level: 2 })
  assert.equal(s.blood, 3)
})
