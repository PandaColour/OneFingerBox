// Game scene - core gameplay with tutorial and hero animation
const {
  DESIGN_W, DESIGN_H,
  GRID_COLS, GRID_ROWS, TILE_W, TILE_H,
  HERO_START, HERO_INIT_BLOOD, MAX_MONSTERS, MONSTER_CHASE_DIST,
  BARRIER, PROP, MONSTER, PROP_SCORE, MONSTER_SCORE,
  LEVELS, GAME_MODE,
} = require('./config')
const { AStar } = require('./astar')
const { generateEndlessLevel } = require('./endless-level')
const { themeForLevel } = require('./themes')
const { RESULT_CONTROLS, contains, drawControl } = require('./ui-controls')
const { getDrawList, drawWorld } = require('./world-renderer')
const { MODE_SWITCH, inRect, drawModeSwitch } = require('./virtual-controls')
const { moveManual, canReachAnchor, CLEARANCE } = require('./manual-movement')

const GRID_ORIGIN_X = (DESIGN_W - GRID_COLS * TILE_W) / 2
const GRID_ORIGIN_Y = 126

// Tutorial state machine (matches original CGuidLayer)
const TUT = {
  START: 0, MOVETOBOX0: 1, PUSHBOX0: 2, MOVETOBOX1: 3,
  BREAKBOX: 4, ADDBOMB: 5, ADDPROP: 6, CLICKPROP: 7,
  MOVETOBOX2: 8, WINGAME: 9,
}

// Where the player must tap for each tutorial state
const TUT_TARGETS = {
  [TUT.START]:      { col: 2, row: 8 },
  [TUT.MOVETOBOX0]: { col: 2, row: 7 },
  [TUT.PUSHBOX0]:   { col: 2, row: 3 },
  [TUT.MOVETOBOX1]: { col: 2, row: 2 },
  [TUT.BREAKBOX]:   { col: 2, row: 4 },
  [TUT.ADDBOMB]:    { col: 3, row: 5 },
  // ADDPROP: auto-advance, no tap
  [TUT.CLICKPROP]:  { col: 4, row: 4 },
  [TUT.MOVETOBOX2]: { col: 4, row: 3 },
}

// Hero walk frame pairs: [standing, push]
const HERO_FRAMES = {
  down:  ['hero_down',           'hero_pushdown'],
  up:    ['hero_up',             'hero_pushup'],
  left:  ['hero_standby',        'hero_pushhorizontal'],
  right: ['hero_standbyright',   'hero_pushright'],
}
const DIRECTIONS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

class GameScene {
  constructor(rm, audio, storage, onNavigate) {
    this.rm = rm
    this.audio = audio
    this.storage = storage
    this.onNavigate = onNavigate
    this.levelNum = 1
  }

  show(params) {
    if (params && params.resume && this.state) return
    this.levelNum = (params && params.level) || 1
    this.data = this.storage.loadGameData()
    this.audio.stopBGM()
    this.initLevel()
    this.audio.playSound('readygo')
  }

  hide() {
    this.clearControlInput()
    this.clearTimers()
  }

  initLevel() {
    this.clearTimers()
    this.state = 'playing'
    this.controlMode = this.data.controlMode === 'gamepad' ? 'gamepad' : 'finger'
    this.manualDirection = null
    this.manualSettling = false
    this.manualSettleTarget = null
    this.pendingStrike = false
    this.pendingTap = null
    this.switchSettling = false
    this.theme = themeForLevel(this.levelNum)
    this.score = 0
    this.blood = this.levelNum === 1 ? HERO_INIT_BLOOD : this.data.blood || HERO_INIT_BLOOD
    this.boxProp = this.data.boxProp || 0
    this.propGetCount = 0
    this.boxDestroyCount = 0
    this.stopHeroCheck = false
    this.invincibleTime = 0
    this.speedLevel = 0
    this.elapsed = 0
    this._waitingForTutorialEnd = false
    this._tutorialAdvancePending = false
    this.pendingTutorialBoxes = []
    this.heroFacing = 'left'

    // Walking animation
    this.heroWalkFrame = 0   // 0=standing, 1=push
    this.heroWalkTimer = 0

    // Grid
    this.grid = []
    this.drawSequence = 0
    this.barriers = []
    this.monsters = []
    this.props = []
    this.hero = { col: HERO_START.col, row: HERO_START.row, animX: 0, animY: 0 }
    this.updateHeroAnim()
    this.heroPath = []
    this.heroMoving = false
    this.heroAnim = null
    this.floatScores = []
    this.anims = []

    this.monsterQueue = []
    this.monsterSpawnIndex = 0
    this.monsterSpawnTimer = 0

    // Tutorial
    this.gameMode = (this.levelNum === 1) ? GAME_MODE.TUTORIAL : GAME_MODE.NORMAL
    this.tutorialState = -1
    this.handVisible = false
    this.handCol = 0
    this.handRow = 0
    this.handTimer = 0
    this.handBob = 0

    const levelData = this.getLevelData(this.levelNum)
    if (!levelData) {
      this.generateLevel()
    } else {
      this.parseLevelData(levelData)
    }

    this.monsterSpawnInterval = 1000

    if (this.gameMode === GAME_MODE.TUTORIAL) {
      this.initTutorial()
    } else {
      this.initPropIndexes()
      this.spawnMonsters(this.monsterSpawnInterval)
    }
    this.hero.drawOrder = this.drawSequence++
  }

  addWorldEntity(collection, entity) {
    entity.drawOrder = this.drawSequence++
    this[collection].push(entity)
    return entity
  }

  // ---- Tutorial ----
  initTutorial() {
    this.gameMode = GAME_MODE.TUTORIAL
    this.tutorialState = TUT.START
    this.monsterQueue = [] // tutorial controls its own monsters

    // Place 4 test monsters (BugTestMonster - static, don't move)
    const testPositions = [[2,4],[5,6],[7,1],[6,3]]
    for (const [c, r] of testPositions) {
      const pos = this.gridToScreen(c, r)
      this.addWorldEntity('monsters', { col: c, row: r, type: MONSTER.BUG, animX: pos.x, animY: pos.y, static: true })
    }

    // Show hand at first target
    this.showHand(2, 8)
  }

  showHand(col, row) {
    this.handVisible = true
    this.handCol = col
    this.handRow = row
    this.handTimer = 0
  }

  hideHand() {
    this.handVisible = false
  }

  advanceTutorial() {
    if (this.gameMode !== GAME_MODE.TUTORIAL) return
    this.tutorialState++

    switch (this.tutorialState) {
      case TUT.MOVETOBOX0: // After START: hero moved to (2,8), show hand at box (2,7)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 7), 1000)
        break

      case TUT.PUSHBOX0: // After MOVETOBOX0: box pushed, show hand at (2,3)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 3), 1000)
        break

      case TUT.MOVETOBOX1: // After PUSHBOX0: hero moved to (2,3), show hand at (2,2)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 2), 1000)
        break

      case TUT.BREAKBOX: // After MOVETOBOX1: spawn props
        this.spawnTutorialProps()
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 4), 1000)
        break

      case TUT.ADDBOMB: // After BREAKBOX: collected bomb, add monster + show hand at cherry
        this.scheduleOnce(() => {
          const pos = this.gridToScreen(4, 0)
          this.addWorldEntity('monsters', { col: 4, row: 0, type: MONSTER.BUG, animX: pos.x, animY: pos.y, static: true })
        }, 1000)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(3, 5), 1000)
        break

      case TUT.ADDPROP: // Cherry collected; finish the step before placing a box on the old route.
        this.addTutorialBoxes()
        this.tutorialState = TUT.CLICKPROP
        this.showHand(4, 4)
        break

      case TUT.MOVETOBOX2: // After CLICKPROP: show hand at (4,3)
        this.showHand(4, 3)
        break

      case TUT.WINGAME:
        this.hideHand()
        this._waitingForTutorialEnd = true
        break
    }
  }

  spawnTutorialProps() {
    const propData = [
      { col: 2, row: 4, type: PROP.BOMB },
      { col: 3, row: 5, type: PROP.CHERRY },
    ]
    for (const p of propData) {
      const pos = this.gridToScreen(p.col, p.row)
      this.addWorldEntity('props', { col: p.col, row: p.row, type: p.type, animX: pos.x, animY: pos.y, blink: true, blinkTimer: 0 })
    }
  }

  addTutorialBoxes() {
    this.pendingTutorialBoxes = [[2,5],[4,3],[7,3]]
    this.flushTutorialBoxes()
  }

  flushTutorialBoxes() {
    this.pendingTutorialBoxes = this.pendingTutorialBoxes.filter(([c, r]) => {
      if (this.grid[r][c] !== 0) return false
      const pos = this.gridToScreen(c, r)
      if (Math.abs(pos.x - this.hero.animX) < TILE_W * CLEARANCE && Math.abs(pos.y - this.hero.animY) < TILE_H * CLEARANCE) return true
      this.grid[r][c] = BARRIER.BOX
      this.addWorldEntity('barriers', { col: c, row: r, type: BARRIER.BOX, animX: pos.x, animY: pos.y, blink: true, blinkTimer: 0 })
      return false
    })
  }

  onTutorialWin() {
    if (this.state !== 'playing') return
    this.state = 'win'
    this.audio.playSound('win')
    const stars = 3
    this.data.levelStars[1] = stars
    this.data.unlockedLevel = Math.max(this.data.unlockedLevel, 2)
    this.data.blood = this.blood
    this.data.boxProp = this.boxProp
    this.data.currentLevel = 2
    this.storage.saveGameData(this.data)
  }

  // Simple scheduler for tutorial delays
  scheduleOnce(callback, delay) {
    this._pendingSchedules = this._pendingSchedules || []
    this._pendingSchedules.push({ callback, delay, elapsed: 0 })
  }

  updateSchedules(dt) {
    if (!this._pendingSchedules) return
    for (let i = this._pendingSchedules.length - 1; i >= 0; i--) {
      this._pendingSchedules[i].elapsed += dt
      if (this._pendingSchedules[i].elapsed >= this._pendingSchedules[i].delay) {
        this._pendingSchedules[i].callback()
        this._pendingSchedules.splice(i, 1)
      }
    }
  }

  // ---- Level loading ----
  getLevelData(num) {
    if (num <= LEVELS.length) return LEVELS[num - 1]
    return null
  }

  generateLevel() {
    this.parseLevelData(generateEndlessLevel(this.levelNum))
  }

  parseLevelData(levelData) {
    this.grid = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(0))
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = levelData.map[r][c]
        this.grid[r][c] = t
        if (t >= BARRIER.BOX && t <= BARRIER.BIGTREE) {
          const pos = this.gridToScreen(c, r)
          this.addWorldEntity('barriers', { col: c, row: r, type: t, animX: pos.x, animY: pos.y })
        }
      }
    }
    this.monsterQueue = [...(levelData.monsters || [])]
  }

  clearTimers() {
    this._pendingSchedules = []
    if (this._timeouts) { for (const id of this._timeouts) clearTimeout(id); this._timeouts = [] }
  }

  // ---- Prop trigger system (matches C++ ZoneLayer::InitProp / OnAddProp) ----
  initPropIndexes() {
    const total = this.barriers.length
    if (total < 3) {
      this.propIndexes = [-1, -1]
      return
    }
    const idx0 = total - (Math.floor(Math.random() * 3) + 1)
    let idx1 = Math.max(0, total - (Math.floor(Math.random() * 3) + 3))
    if (idx0 === idx1) idx1 = Math.max(0, idx0 - 1)
    this.propIndexes = [idx0, idx1]
  }

  onPropTrigger() {
    if (this.gameMode !== GAME_MODE.NORMAL) return
    for (let i = 0; i < 2; i++) {
      if (this.propIndexes[i] === this.barriers.length) {
        this.propIndexes[i] = -1 // mark as used
        // Pick 2 random different prop types
        const allTypes = [PROP.BOMB, PROP.CHERRY, PROP.REDHEART, PROP.SHOES]
        const t0 = allTypes.splice(Math.floor(Math.random() * allTypes.length), 1)[0]
        const t1 = allTypes[Math.floor(Math.random() * allTypes.length)]
        const types = [t0, t1]

        // Fill props up to 2
        while (this.props.length < 2) {
          const type = types[this.props.length]
          // Find random unoccupied position
          const cells = this.emptyCells()
          if (!cells.length) break
          const { col, row } = cells[Math.floor(Math.random() * cells.length)]
          const pos = this.gridToScreen(col, row)
          this.addWorldEntity('props', { col, row, type, animX: pos.x, animY: pos.y, blink: true, blinkTimer: 0 })
        }
      }
    }
  }

  // ---- Coordinate conversion ----
  gridToScreen(col, row) {
    return { x: GRID_ORIGIN_X + col * TILE_W, y: GRID_ORIGIN_Y + row * TILE_H }
  }

  screenToGrid(sx, sy) {
    return { col: Math.floor((sx - GRID_ORIGIN_X) / TILE_W), row: Math.floor((sy - GRID_ORIGIN_Y) / TILE_H) }
  }

  isValidGrid(col, row) { return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS }
  isBlocked(col, row) { return !this.isValidGrid(col, row) || this.grid[row][col] !== 0 }
  setFacing(dx, dy) {
    if (dx < 0) this.heroFacing = 'left'
    else if (dx > 0) this.heroFacing = 'right'
    else if (dy > 0) this.heroFacing = 'down'
    else if (dy < 0) this.heroFacing = 'up'
  }

  getBarrierAt(col, row) { return this.barriers.find(b => b.col === col && b.row === row) }
  getMonsterAt(col, row) { return this.monsters.find(m => m.col === col && m.row === row) }

  getObstacles() {
    const obs = new Set()
    for (const b of this.barriers) obs.add(b.col + ',' + b.row)
    return obs
  }

  // ---- Touch ----
  onTouchStart(x, y) {}
  onTouchCancel() { this.clearControlInput() }

  clearControlInput() {
    this.manualDirection = null
    this.manualSettling = false
    this.manualSettleTarget = null
    this.pendingStrike = false
    this.pendingTap = null
    this.heroPath = []
    if (!this.heroAnim) this.heroMoving = false
  }

  setControlMode(mode) {
    if (this.state !== 'playing' || !['finger', 'gamepad'].includes(mode) || mode === this.controlMode) return
    this.clearControlInput()
    // Cancel a finger tween at its physical position, never at its destination.
    this.heroAnim = null
    this.heroMoving = false
    this.switchSettling = false
    this.syncHeroCell()
    this.controlMode = mode
    this.data.controlMode = mode
    this.storage.saveGameData(this.data)
  }

  tutorialBusy() {
    return this.gameMode === GAME_MODE.TUTORIAL &&
      (this.anims.length > 0 || this._tutorialAdvancePending || this._waitingForTutorialEnd)
  }

  setManualDirection(direction) {
    this.manualSettling = false
    this.manualSettleTarget = null
    if (direction === null) {
      this.manualDirection = null
      if (this.controlMode === 'gamepad') this.heroMoving = false
      return
    }
    if (this.state !== 'playing' || this.controlMode !== 'gamepad' || !DIRECTIONS[direction]) return
    this.manualDirection = direction
    this.setFacing(...DIRECTIONS[direction])
  }

  releaseManual() {
    if (this.state !== 'playing' || this.controlMode !== 'gamepad') return
    this.setManualDirection(null)
    this.manualSettling = true
  }

  stepManualSettle(dt) {
    const position = { x: (this.hero.animX - GRID_ORIGIN_X) / TILE_W, y: (this.hero.animY - GRID_ORIGIN_Y) / TILE_H }
    const obstacles = this.barriers.map(b => ({ x: (b.animX - GRID_ORIGIN_X) / TILE_W, y: (b.animY - GRID_ORIGIN_Y) / TILE_H }))
    let target = this.manualSettleTarget
    if (!target || this.isBlocked(target.col, target.row) || !canReachAnchor(position, { x: target.col, y: target.row }, obstacles)) {
      target = this.getNearbyHeroAnchors()[0]
      this.manualSettleTarget = target || null
    }
    // A moving box can temporarily cover every nearby center. Retry when clear.
    if (!target) { this.heroMoving = false; return }
    const dx = target.col - position.x, dy = target.row - position.y
    const distance = Math.abs(dx) + Math.abs(dy)
    const step = dt / (300 / 1.1) * (this.speedLevel > 0 ? 2 : 1)
    const t = distance < 1e-8 ? 1 : Math.min(1, step / distance)
    this.hero.animX = GRID_ORIGIN_X + (position.x + dx * t) * TILE_W
    this.hero.animY = GRID_ORIGIN_Y + (position.y + dy * t) * TILE_H
    this.syncHeroCell()
    this.heroMoving = t < 1
    if (t === 1) {
      // Store the exact anchor, avoiding accumulated floating-point drift.
      const anchor = this.gridToScreen(target.col, target.row)
      this.hero.animX = anchor.x; this.hero.animY = anchor.y
      this.manualSettling = false
      this.manualSettleTarget = null
      this.finishTutorialTarget(target.col, target.row)
    }
  }

  syncHeroCell() {
    const cell = this.screenToGrid(this.hero.animX + TILE_W / 2, this.hero.animY + TILE_H / 2)
    this.hero.col = cell.col; this.hero.row = cell.row
  }

  stepManual(dt) {
    if (this.controlMode !== 'gamepad' || this.state !== 'playing' || this.tutorialBusy()) return
    if (this.manualSettling) { this.stepManualSettle(dt); return }
    const dir = DIRECTIONS[this.manualDirection]
    if (!dir) { this.heroMoving = false; return }
    const position = { x: (this.hero.animX - GRID_ORIGIN_X) / TILE_W, y: (this.hero.animY - GRID_ORIGIN_Y) / TILE_H }
    const obstacles = this.barriers.map(b => ({ x: (b.animX - GRID_ORIGIN_X) / TILE_W, y: (b.animY - GRID_ORIGIN_Y) / TILE_H }))
    const distance = dt / (300 / 1.1) * (this.speedLevel > 0 ? 2 : 1)
    const next = moveManual(position, dir, distance, obstacles)
    this.heroMoving = Math.abs(next.x - position.x) + Math.abs(next.y - position.y) > 1e-8
    this.hero.animX = GRID_ORIGIN_X + next.x * TILE_W
    this.hero.animY = GRID_ORIGIN_Y + next.y * TILE_H
    this.syncHeroCell()
    // Accept a comfortable off-center arrival in manual tutorials. Stop only at
    // a crossed target along the current motion; never snap sideways to a center.
    const target = this.gameMode === GAME_MODE.TUTORIAL && TUT_TARGETS[this.tutorialState]
    if (target && !this.getBarrierAt(target.col, target.row)) {
      const axis = dir[0] ? 'x' : 'y', cross = dir[0] ? 'y' : 'x'
      const goal = { x: target.col, y: target.row }
      if (Math.abs(next[cross] - goal[cross]) <= 0.4 &&
          (goal[axis] - position[axis]) * (goal[axis] - next[axis]) <= 1e-8) {
        this.hero[axis === 'x' ? 'animX' : 'animY'] = (axis === 'x' ? GRID_ORIGIN_X + goal.x * TILE_W : GRID_ORIGIN_Y + goal.y * TILE_H)
        this.syncHeroCell()
        this.finishTutorialTarget(target.col, target.row)
        this.heroMoving = false
      }
    }
  }

  manualStrike() {
    if (this.state !== 'playing' || this.controlMode !== 'gamepad' || this.tutorialBusy()) return false
    this.syncHeroCell()
    const [dx, dy] = DIRECTIONS[this.heroFacing]
    const col = this.hero.col + dx, row = this.hero.row + dy
    const box = this.getBarrierAt(col, row)
    if (!box || box.type !== BARRIER.BOX) return false
    const along = dx ? (box.animX - this.hero.animX) * dx / TILE_W : (box.animY - this.hero.animY) * dy / TILE_H
    const across = dx ? Math.abs(box.animY - this.hero.animY) / TILE_H : Math.abs(box.animX - this.hero.animX) / TILE_W
    if (along <= 0 || along > 1.3 || across > 0.45) return false
    const pushed = this.pushBox(box)
    if (pushed) this.finishTutorialTarget(col, row)
    return pushed
  }

  finishTutorialTarget(col, row) {
    if (this.gameMode !== GAME_MODE.TUTORIAL || this._tutorialAdvancePending) return
    const target = TUT_TARGETS[this.tutorialState]
    if (!target || target.col !== col || target.row !== row) return
    this.hideHand()
    this.manualDirection = null
    this.pendingStrike = false
    this.heroPath = []
    if (!this.heroAnim) this.heroMoving = false
    this._tutorialAdvancePending = true
  }

  onTouchEnd(x, y) {
    if (this.state !== 'playing') {
      this.handleResultTouch(x, y)
      return
    }

    // Pause button
    if (x >= 270 && x <= 370 && y >= 0 && y <= 100) {
      this.clearControlInput()
      this.audio.playSound('box')
      this.onNavigate('setting', { fromGame: true, level: this.levelNum })
      return
    }

    if (inRect(MODE_SWITCH, x, y)) {
      this.setControlMode(this.controlMode === 'gamepad' ? 'finger' : 'gamepad')
      this.audio.playSound('box')
      return
    }
    if (this.controlMode === 'gamepad') return
    if (this.switchSettling && this.heroAnim) { this.pendingTap = { x, y }; return }

    // The raised cap belongs to the foreground sprite, not the tile behind it.
    if (this.gameMode === GAME_MODE.NORMAL) {
      const heights = { 1: 95, 2: 96, 3: 100 }
      const hit = this.getDrawList().reverse().find(item => item.kind === 'barrier' && heights[item.entity.type] &&
        x >= item.x && x < item.x + TILE_W && y >= item.y + TILE_H - heights[item.entity.type] && y < item.y)
      if (hit) { this.processTap(hit.entity.col, hit.entity.row); return }
    }
    const { col, row } = this.screenToGrid(x, y)
    if (!this.isValidGrid(col, row)) return

    // Tutorial: restrict taps to target cell only
    if (this.gameMode === GAME_MODE.TUTORIAL && this.tutorialState >= 0) {
      if (this.heroMoving || this.anims.length || this._tutorialAdvancePending) return
      const target = TUT_TARGETS[this.tutorialState]
      if (!target) return
      if (col !== target.col || row !== target.row) return
      // Movement advances only on arrival; a mode switch may cancel the route.
      const isBox = this.getBarrierAt(col, row)?.type === BARRIER.BOX
      if (this.processTap(col, row)) {
        if (isBox) this.finishTutorialTarget(col, row)
      }
      return
    }

    this.processTap(col, row)
  }

  processTap(col, row) {
    const barrier = this.getBarrierAt(col, row)
    if (barrier && barrier.type === BARRIER.BOX) {
      return this.pushBox(barrier)
    } else if (!this.isBlocked(col, row)) {
      return this.moveHeroTo(col, row)
    }
    return false
  }

  // ---- Hero movement ----
  getNearbyHeroAnchors() {
    const physical = { x: (this.hero.animX - GRID_ORIGIN_X) / TILE_W, y: (this.hero.animY - GRID_ORIGIN_Y) / TILE_H }
    const nearby = []
    for (let row = Math.round(physical.y) - 1; row <= Math.round(physical.y) + 1; row++) {
      for (let col = Math.round(physical.x) - 1; col <= Math.round(physical.x) + 1; col++) {
        if (!this.isBlocked(col, row)) nearby.push({ col, row })
      }
    }
    nearby.sort((a, b) => Math.hypot(a.col - physical.x, a.row - physical.y) - Math.hypot(b.col - physical.x, b.row - physical.y))
    const physicalObstacles = this.barriers.map(b => ({ x: (b.animX - GRID_ORIGIN_X) / TILE_W, y: (b.animY - GRID_ORIGIN_Y) / TILE_H }))
    return nearby.filter(candidate => canReachAnchor(physical, { x: candidate.col, y: candidate.row }, physicalObstacles))
  }

  moveHeroTo(targetCol, targetRow) {
    const obstacles = this.getObstacles()
    let start, path
    for (const candidate of this.getNearbyHeroAnchors()) {
      const route = AStar.findPath(candidate.col, candidate.row, targetCol, targetRow, obstacles)
      if (route) { start = candidate; path = route; break }
    }
    if (!start) return false
    const anchor = this.gridToScreen(start.col, start.row)
    if (Math.abs(anchor.x - this.hero.animX) + Math.abs(anchor.y - this.hero.animY) > 0.01) path.unshift(start)
    if (!path.length) return false
    this.syncHeroCell()
    this.heroPath = path
    this.heroMoving = true
    this.moveHeroStep()
    return true
  }

  moveHeroStep() {
    if (this.heroPath.length === 0) { this.heroMoving = false; return }

    const next = this.heroPath.shift()
    if (this.isBlocked(next.col, next.row)) {
      this.heroPath = []; this.heroMoving = false; this.heroAnim = null
      return
    }
    const dx = next.col - this.hero.col
    const dy = next.row - this.hero.row

    this.setFacing(dx, dy)

    const fromPos = { x: this.hero.animX, y: this.hero.animY }
    const toPos = this.gridToScreen(next.col, next.row)
    this.setFacing(toPos.x - fromPos.x, toPos.y - fromPos.y)

    this.heroAnim = {
      fromX: fromPos.x, fromY: fromPos.y,
      toX: toPos.x, toY: toPos.y,
      duration: Math.max(1, (300 / 1.1 / (this.speedLevel > 0 ? 2 : 1)) *
        (Math.abs(toPos.x - fromPos.x) / TILE_W + Math.abs(toPos.y - fromPos.y) / TILE_H)), elapsed: 0,
      onDone: () => {
        this.hero.col = next.col
        this.hero.row = next.row
        this.heroAnim = null
        this.switchSettling = false
        this.checkPropCollect()
        if (!this.stopHeroCheck) this.checkHeroMonsterCollision()
        this.finishTutorialTarget(next.col, next.row)
        if (this.heroPath.length > 0 && this.state === 'playing') {
          this.moveHeroStep()
        } else {
          this.heroMoving = false
        }
      }
    }
  }

  pushBox(box) {
    if (box.moving) return false
    const heroCell = this.screenToGrid(this.hero.animX + TILE_W / 2, this.hero.animY + TILE_H / 2)
    const dirCol = box.col - heroCell.col
    const dirRow = box.row - heroCell.row
    if (Math.abs(dirCol) + Math.abs(dirRow) !== 1) return false
    if (this.gameMode === GAME_MODE.TUTORIAL) {
      const target = TUT_TARGETS[this.tutorialState]
      // Teaching shots are upward; a side shot can leave the final monster alive
      // while the tutorial waits forever for a box that can no longer reach it.
      if (!target || target.col !== box.col || target.row !== box.row || dirRow !== -1) return false
    }

    const pushPath = []
    let cc = box.col + dirCol
    let cr = box.row + dirRow

    while (this.isValidGrid(cc, cr)) {
      if (this.getBarrierAt(cc, cr)) break
      pushPath.push({ col: cc, row: cr })
      cc += dirCol
      cr += dirRow
    }

    if (pushPath.length === 0) {
      // Obstacle right next to box — box shatters
      this.destroyBox(box)
      this.audio.playSound('hit')
      this.setFacing(dirCol, dirRow)
      return true
    }

    // Box slides to the last empty cell and STOPS there (survives)
    const lastCell = pushPath[pushPath.length - 1]
    const fromPos = this.gridToScreen(box.col, box.row)
    const toPos = this.gridToScreen(lastCell.col, lastCell.row)

    box.moving = true
    box.animX = fromPos.x; box.animY = fromPos.y

    this.audio.playSound('push')

    this.anims.push({
      type: 'box', fromX: fromPos.x, fromY: fromPos.y,
      toX: toPos.x, toY: toPos.y,
      duration: pushPath.length * 300, elapsed: 0, barrier: box,
    })

    this.setFacing(dirCol, dirRow)
    return true
  }

  updateHeroAnim() {
    const pos = this.gridToScreen(this.hero.col, this.hero.row)
    this.hero.animX = pos.x
    this.hero.animY = pos.y
  }

  destroyBox(box) {
    this.anims = this.anims.filter(anim => anim.barrier !== box)
    box.moving = false
    this.grid[box.row][box.col] = 0
    const idx = this.barriers.indexOf(box)
    if (idx >= 0) this.barriers.splice(idx, 1)
    this.boxDestroyCount++
    this.onPropTrigger()
  }

  killMonster(monster) {
    const idx = this.monsters.indexOf(monster)
    if (idx >= 0) {
      this.monsters.splice(idx, 1)
      const score = MONSTER_SCORE[monster.type] || 100
      this.score += score
      this.floatScores.push({ x: monster.animX, y: monster.animY, text: '+' + score, timer: 1000 })
      this.audio.playSound('kill')
    }
  }

  checkPropCollect() {
    for (let i = this.props.length - 1; i >= 0; i--) {
      const prop = this.props[i]
      // Free directional walking must not consume a later tutorial's prop early.
      if (this.gameMode === GAME_MODE.TUTORIAL) {
        const target = TUT_TARGETS[this.tutorialState]
        if (!target || target.col !== prop.col || target.row !== prop.row) continue
      }
      if (this.overlaps(prop, this.hero)) {
        this.collectProp(prop)
        this.props.splice(i, 1)
      }
    }
  }

  collectProp(prop) {
    this.propGetCount++
    const score = PROP_SCORE[prop.type] || 500
    this.score += score
    const pos = this.gridToScreen(prop.col, prop.row)
    this.floatScores.push({ x: pos.x, y: pos.y, text: '+' + score, timer: 1000 })

    switch (prop.type) {
      case PROP.BOMB:
        this.audio.playSound('boom')
        for (let i = this.monsters.length - 1; i >= 0; i--) {
          const m = this.monsters[i]
          this.score += (MONSTER_SCORE[m.type] || 100)
          this.floatScores.push({ x: m.animX, y: m.animY, text: '+' + MONSTER_SCORE[m.type], timer: 1000 })
        }
        this.monsters = []
        break
      case PROP.CHERRY:
        this.audio.playSound('blood')
        if (this.gameMode === GAME_MODE.NORMAL) {
          this.boxProp++
          this.addBoxAtRandom()
        }
        break
      case PROP.REDHEART: this.audio.playSound('blood'); this.blood = Math.min(3, this.blood + 1); break
      case PROP.SHOES: this.audio.playSound('yahoo'); this.speedLevel = 1; break
    }
  }

  checkHeroMonsterCollision() {
    for (const monster of this.monsters) {
      if (this.overlaps(monster, this.hero)) {
        this.heroHurt(); break
      }
    }
  }

  heroHurt() {
    if (this.stopHeroCheck || this.state !== 'playing') return
    this.blood--
    this.speedLevel = 0
    this.audio.playSound('hurt')
    this.floatScores.push({ x: this.hero.animX, y: this.hero.animY, text: '-1', timer: 800, color: '#ff0000' })
    if (this.blood <= 0) {
      this.state = 'lose'
      this.audio.playSound('lose')
      this.data.blood = 1
      this.data.boxProp = this.boxProp
      if (this.levelNum > 30) {
        this.data.currentLevel = 31
        this.data.endlessLevel = 31
        this.data.endlessStars = 0
        this.data.unlockedLevel = 31
      }
      this.storage.saveGameData(this.data)
    } else {
      this.stopHeroCheck = true
      this.invincibleTime = 1500
    }
  }

  addBoxAtRandom() {
    if (this.boxProp <= 0) return
    const cells = this.emptyCells()
    if (!cells.length || this.barriers.length > 50) return
    this.boxProp--
    for (let n = 0; n < 3; n++) {
      if (this.barriers.length > 50) break
      if (cells.length === 0) break
      const cell = cells.splice(Math.floor(Math.random() * cells.length), 1)[0]
      this.grid[cell.row][cell.col] = BARRIER.BOX
      const pos = this.gridToScreen(cell.col, cell.row)
      this.addWorldEntity('barriers', { col: cell.col, row: cell.row, type: BARRIER.BOX, animX: pos.x, animY: pos.y })
    }
  }

  emptyCells() {
    const occupied = this.getObstacles()
    if (this.manualSettleTarget) occupied.add(this.manualSettleTarget.col + ',' + this.manualSettleTarget.row)
    for (const p of [...this.monsters, ...this.props, ...this.heroPath, this.hero]) occupied.add(p.col + ',' + p.row)
    if (this.heroAnim) {
      const p = this.screenToGrid(this.heroAnim.toX + TILE_W / 2, this.heroAnim.toY + TILE_H / 2)
      occupied.add(p.col + ',' + p.row)
    }
    const result = []
    for (let row = 2; row < GRID_ROWS - 1; row++) for (let col = 1; col < GRID_COLS - 1; col++) {
      const pos = this.gridToScreen(col, row)
      if (Math.abs(pos.x - this.hero.animX) < TILE_W * CLEARANCE && Math.abs(pos.y - this.hero.animY) < TILE_H * CLEARANCE) continue
      if (!this.isBlocked(col, row) && !occupied.has(col + ',' + row)) result.push({ col, row })
    }
    return result
  }

  overlaps(a, b) {
    return Math.abs(a.animX - b.animX) <= 70 && Math.abs(a.animY - b.animY) <= 65
  }

  // ---- Monster AI ----
  spawnMonsters(dt) {
    if (this.gameMode !== GAME_MODE.NORMAL) return
    if (this.monsterQueue.length === 0 || this.monsterSpawnIndex >= this.monsterQueue.length) return
    this.monsterSpawnTimer += dt
    if (this.monsterSpawnTimer < this.monsterSpawnInterval) return
    this.monsterSpawnTimer = 0

    while (this.monsters.length < MAX_MONSTERS && this.monsterSpawnIndex < this.monsterQueue.length) {
    const type = this.monsterQueue[this.monsterSpawnIndex]
    const spawnCols = [0, 3, 7]
    const spawnCol = spawnCols[this.monsterSpawnIndex % 3]
    const spawnRow = 0

    // Remove any barrier at spawn position (matching C++ GetBarrierByCross → OnDeleteBarrier)
    const barrier = this.getBarrierAt(spawnCol, spawnRow)
    if (barrier) this.destroyBox(barrier)
    if (this.grid[spawnRow][spawnCol] !== 0) return

    this.monsterSpawnIndex++
    this.grid[spawnRow][spawnCol] = 0
    const pos = this.gridToScreen(spawnCol, spawnRow)
    this.addWorldEntity('monsters', { col: spawnCol, row: spawnRow, type, animX: pos.x, animY: pos.y, fromX: pos.x, fromY: pos.y, toX: pos.x, toY: pos.y, moveElapsed: 1000, moveDuration: 1000, moveDelay: 500 })
    }
  }

  moveMonster(monster) {
    const dist = Math.abs(monster.col - this.hero.col) + Math.abs(monster.row - this.hero.row)
    let newCol = null, newRow = null
    if (monster.path && monster.path.length) {
      const next = monster.path.shift()
      if (!this.isBlocked(next.col, next.row)) { newCol = next.col; newRow = next.row }
      else monster.path = []
    }

    if (newCol === null && dist <= MONSTER_CHASE_DIST && dist > 0) {
      // Use A* to find path to hero (matching C++ GetCrossPath + followHero)
      const obstacles = this.getObstacles()
      obstacles.delete(monster.col + ',' + monster.row) // exclude self from obstacles
      const path = AStar.findPath(monster.col, monster.row, this.hero.col, this.hero.row, obstacles)
      if (path && path.length > 0) {
        newCol = path[0].col
        newRow = path[0].row
        monster.path = path.slice(1)
      }
    }

    // If no chase path, try random direction (cycling all 4 like C++)
    if (newCol === null) {
      const dirs = [[0,1],[0,-1],[1,0],[-1,0]]
      const startIdx = Math.floor(Math.random() * 4)
      for (let i = 0; i < 4; i++) {
        const [dc, dr] = dirs[(startIdx + i) % 4]
        const nc = monster.col + dc
        const nr = monster.row + dr
        if (this.isValidGrid(nc, nr) && !this.isBlocked(nc, nr)) {
          newCol = nc
          newRow = nr
          break
        }
      }
    }

    if (newCol !== null) {
      const fromPos = this.gridToScreen(monster.col, monster.row)
      monster.fromX = fromPos.x; monster.fromY = fromPos.y
      monster.col = newCol; monster.row = newRow
      const toPos = this.gridToScreen(newCol, newRow)
      monster.toX = toPos.x; monster.toY = toPos.y
      monster.moveElapsed = 0
    } else {
      // Surrounded — retry after short delay (matching C++ scheduleOnce 0.1f)
      monster.moveElapsed = monster.moveDuration - 100
    }
  }

  checkWinCondition() {
    if (this.state !== 'playing' || this.gameMode !== GAME_MODE.NORMAL) return
    const hasMonsters = this.monsters.length > 0
    const hasMoreMonsters = this.monsterSpawnIndex < this.monsterQueue.length
    if (!hasMonsters && !hasMoreMonsters && this.monsterQueue.length > 0) {
      this.state = 'win'
      this.audio.playSound('win')
      const stars = this.calculateStars()
      this.data.levelStars[this.levelNum] = Math.max(this.data.levelStars[this.levelNum] || 0, stars)
      if (this.levelNum >= this.data.unlockedLevel) this.data.unlockedLevel = this.levelNum + 1
      this.data.blood = this.blood
      this.data.boxProp = this.boxProp
      this.data.currentLevel = this.levelNum + 1
      if (this.levelNum > 30) {
        this.data.endlessLevel = this.levelNum + 1
        this.data.endlessStars = stars
      }
      this.storage.saveGameData(this.data)
    }
  }

  calculateStars() {
    if (this.levelNum === 1) return 3
    return Math.min(this.propGetCount, 3)
  }

  handleResultTouch(x, y) {
    const hit = (RESULT_CONTROLS[this.state] || []).find(c => contains(c, x, y))
    if (!hit) return
    this.audio.playSound('hit')
    if (hit.name === 'menu_normal') this.onNavigate('level')
    else {
      const level = hit.name === 'next_normal' ? this.levelNum + 1
        : this.state === 'lose' && this.levelNum > 30 ? 31 : this.levelNum
      this.onNavigate('game', { level })
    }
  }

  // ---- Update ----
  update(dt) {
    if (this.state !== 'playing') { this.clearControlInput(); return }
    // Bound manual simulation intervals, including pickups and moving obstacles.
    // Keep finger tween timing unchanged.
    if (this.controlMode === 'gamepad' && dt > 10) {
      for (let remaining = dt; remaining > 1e-8; remaining -= 10) this.update(Math.min(10, remaining))
      return
    }
    this.elapsed += dt
    if (this.invincibleTime > 0) {
      this.invincibleTime = Math.max(0, this.invincibleTime - dt)
      this.stopHeroCheck = this.invincibleTime > 0
    }

    // Update scheduled callbacks
    this.updateSchedules(dt)

    // Hero walking animation (always runs, matching C++ RepeatForever)
    this.heroWalkTimer += dt
    if (this.heroWalkTimer >= 200) {
      this.heroWalkTimer -= 200
      this.heroWalkFrame = 1 - this.heroWalkFrame
    }

    if (this.heroAnim) {
      // Animate position
      this.heroAnim.elapsed += dt
      const t = Math.min(this.heroAnim.elapsed / this.heroAnim.duration, 1)
      this.hero.animX = this.heroAnim.fromX + (this.heroAnim.toX - this.heroAnim.fromX) * t
      this.hero.animY = this.heroAnim.fromY + (this.heroAnim.toY - this.heroAnim.fromY) * t
      if (t >= 1 && this.heroAnim.onDone) this.heroAnim.onDone()
    }
    this.stepManual(dt)

    // Barrier animations
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const anim = this.anims[i]
      anim.elapsed += dt
      const t = Math.min(anim.elapsed / anim.duration, 1)
      if (anim.barrier) {
        const b = anim.barrier
        const nextX = anim.fromX + (anim.toX - anim.fromX) * t
        const nextY = anim.fromY + (anim.toY - anim.fromY) * t
        const nextCol = Math.round((nextX - GRID_ORIGIN_X) / TILE_W)
        const nextRow = Math.round((nextY - GRID_ORIGIN_Y) / TILE_H)
        if (this.barriers.some(other => other !== b && other.col === nextCol && other.row === nextRow)) {
          const stop = this.gridToScreen(b.col, b.row)
          b.animX = stop.x; b.animY = stop.y; b.moving = false
          this.anims.splice(i, 1)
          this.audio.playSound('box')
          continue
        }
        this.grid[b.row][b.col] = 0
        b.animX = nextX; b.animY = nextY
        b.col = nextCol; b.row = nextRow
        this.grid[b.row][b.col] = BARRIER.BOX
        for (const m of [...this.monsters]) if (this.overlaps(b, m)) this.killMonster(m)
      }
      if (t >= 1) {
        anim.barrier.moving = false
        this.audio.playSound('box')
        this.anims.splice(i, 1)
      }
    }

    if (this._tutorialAdvancePending && !this.heroMoving && this.anims.length === 0) {
      this._tutorialAdvancePending = false
      this.advanceTutorial()
    }
    // Tutorial final push animation completed → trigger win
    if (this._waitingForTutorialEnd && this.anims.length === 0 && this.monsters.length === 0) {
      this._waitingForTutorialEnd = false
      this.onTutorialWin()
    }

    if (!this.heroAnim && this.state === 'playing') {
      if (this.pendingTap) {
        const tap = this.pendingTap; this.pendingTap = null
        this.onTouchEnd(tap.x, tap.y)
      }
      if (this.pendingStrike) { this.pendingStrike = false; this.manualStrike() }
    }

    // Monster movement (per-monster action-chaining, matching C++ MoveTo→CallFunc→MonsterMove)
    for (const m of this.monsters) {
      if (m.static) continue

      // Initial spawn delay (500ms)
      if (m.moveDelay > 0) {
        m.moveDelay -= dt
        continue
      }

      // Currently animating a move
      if (m.moveElapsed < m.moveDuration) {
        m.moveElapsed += dt
        const t = Math.min(m.moveElapsed / m.moveDuration, 1)
        m.animX = m.fromX + (m.toX - m.fromX) * t
        m.animY = m.fromY + (m.toY - m.fromY) * t
      } else {
        // Animation finished — decide next move immediately (no gap)
        this.moveMonster(m)
      }
    }

    for (const anim of this.anims) {
      for (const m of [...this.monsters]) if (this.overlaps(anim.barrier, m)) this.killMonster(m)
    }

    // Hand pointer bob animation
    if (this.handVisible) {
      this.handBob += dt * 0.004
    }

    // CCountryLayer collects props on physical contact, not just at step end.
    this.checkPropCollect()
    if (this.pendingTutorialBoxes.length) this.flushTutorialBoxes()
    // Retry automatically when space opens; also consumes pending cherries in older saves.
    if (this.gameMode === GAME_MODE.NORMAL && this.boxProp > 0) this.addBoxAtRandom()
    // Spawn monsters (timer-based) + per-frame collision check
    this.spawnMonsters(dt)
    if (!this.stopHeroCheck) this.checkHeroMonsterCollision()

    // Float scores
    for (let i = this.floatScores.length - 1; i >= 0; i--) {
      this.floatScores[i].timer -= dt
      this.floatScores[i].y -= dt * 0.05
      if (this.floatScores[i].timer <= 0) this.floatScores.splice(i, 1)
    }

    this.checkWinCondition()
  }

  blinkAlpha(obj) {
    if (!obj.blink) return 1
    return Math.sin(this.elapsed * 0.008) * 0.25 + 0.75
  }

  getDrawList() { return getDrawList(this) }

  // ---- Render ----
  render(ctx) {
    this.rm.theme = this.theme.id
    // Background
    const bg = this.rm.getImage ? this.rm.getImage('game_bg') : this.rm.images.game_bg
    if (bg && bg.width) ctx.drawImage(bg, 0, 0, DESIGN_W, DESIGN_H)
    else { ctx.fillStyle = '#d4edda'; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H) }

    // Hero path indicators
    if (this.heroPath.length > 0) {
      for (const p of this.heroPath) {
        const pos = this.gridToScreen(p.col, p.row)
        this.rm.drawFrame0(ctx, 'green', pos.x + TILE_W / 2 - 12, pos.y + TILE_H / 2 - 12, 24, 24)
      }
    }

    drawWorld(this, ctx)

    // Float scores
    for (const fs of this.floatScores) {
      ctx.globalAlpha = Math.min(fs.timer / 500, 1)
      ctx.fillStyle = fs.color || '#ffff00'
      ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(fs.text, fs.x + TILE_W / 2, fs.y + TILE_H / 2)
      ctx.globalAlpha = 1
    }

    // CBottomFrame is a separate foreground layer in the C++ scene.
    for (const x of [50, 100, 300, 350, 550, 600]) this.rm.drawFrame1(ctx, 'tree_small', x - 20.5, 790, 41, 100)
    for (let i = 0; i < 6; i++) this.rm.drawFrame1(ctx, 'tree_big', i * 129 - 64.5, 887.5, 129, 125)
    this.drawHUD(ctx)
    if (this.handVisible) this.drawHand(ctx)
    if (this.state === 'win' || this.state === 'lose') this.drawResult(ctx)
  }

  drawBarrier(ctx, type, x, y) {
    const frames = { 1: ['box', 0, 80, 95], 2: ['stone', 1, 80, 96], 3: ['tree_small', 1, 41, 100], 4: ['flower', 0, 56, 47], 5: ['tree_big', 1, 129, 125] }
    // CFlower/CBigTree keep Sprite's centered anchor; other barriers set bottom.
    if (type === BARRIER.FLOWER || type === BARRIER.BIGTREE) y += frames[type][3] / 2
    this.drawAtFeet(ctx, frames[type], x, y)
  }

  drawAtFeet(ctx, frame, x, y) {
    if (!frame) return
    const [name, sheet, width, height] = frame
    this.rm[sheet ? 'drawFrame1' : 'drawFrame0'](ctx, name, x + TILE_W / 2 - width / 2, y + TILE_H - height, width, height)
  }

  drawProp(ctx, type, x, y) {
    const frames = { 1: ['bomb', 0, 97, 84], 2: ['cherry', 0, 97, 84], 3: ['redheart', 0, 97, 84], 4: ['shoes', 1, 97, 84] }
    this.drawAtFeet(ctx, frames[type], x, y)
  }

  drawMonster(ctx, type, x, y) {
    const frames = { 6: ['monster_bug', 0, 79, 58], 7: ['monster_red', 0, 86, 94], 8: ['monster_purple', 0, 64, 90] }
    this.drawAtFeet(ctx, frames[type], x, y)
  }

  drawHero(ctx) {
    const dir = this.heroFacing || 'left'
    const frames = HERO_FRAMES[dir] || HERO_FRAMES.left
    // Always alternate frames, matching C++ RepeatForever animation
    const frame = frames[this.heroWalkFrame]

    const hx = this.hero.animX
    const hy = this.hero.animY
    // Hero.cpp anchor (0.43, -0.1), with Cocos bottom-up Y converted to Canvas.
    ctx.globalAlpha = this.invincibleTime > 0 ? 0.45 + Math.abs(Math.sin(this.elapsed / 80)) * 0.55 : 1
    this.rm.drawFrame0(ctx, frame, hx + TILE_W / 2 - 129 * 0.43, hy + TILE_H - 118 * 1.1, 129, 118)
    ctx.globalAlpha = 1
  }

  drawHand(ctx) {
    const pos = this.gridToScreen(this.handCol, this.handRow)
    const bobY = Math.sin(this.handBob) * 8
    // Center the hand over the grid cell, finger tip pointing at cell bottom (matching C++ hand position)
    const handW = 60, handH = 76
    const cx = pos.x + TILE_W / 2 - handW / 2 + 10 // slight right offset so finger aligns with cell center
    const cy = pos.y + TILE_H / 2 + bobY
    this.rm.drawFrame0(ctx, 'hander', cx, cy, handW, handH)
  }

  drawHUD(ctx) {
    this.rm.drawFrame0(ctx, 'LV', 2.5, 18, 35, 32)
    ctx.fillStyle = '#fff'; ctx.strokeStyle = this.theme.panel; ctx.lineWidth = 3
    ctx.font = '30px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const level = (this.levelNum > 20 ? 2 : 1) + '-' + this.levelNum
    ctx.strokeText(level, 80, 34); ctx.fillText(level, 80, 34)
    this.rm.drawFrame0(ctx, 'score', 505, 20, 110, 30)
    ctx.strokeText(String(this.score), 560, 68); ctx.fillText(String(this.score), 560, 68)
    for (let i = 0; i < this.blood; i++) this.rm.drawFrame0(ctx, 'blood', 2 + i * 60, 54, 55, 46)
    this.rm.drawFrame0(ctx, 'pause_normal', 270, 0, 100, 100)
    drawModeSwitch(ctx, this.controlMode)
  }

  drawResult(ctx) {
    ctx.fillStyle = this.theme.resultOverlay || 'rgba(0,0,0,0.8)'; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H)
    this.rm.drawFrame0(ctx, 'blue_background', 0, 166, 640, 188)
    this.rm.drawFrame1(ctx, 'result', 177.5, 154.5, 285, 149)
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '90px Arial'
    ctx.fillText((this.levelNum > 20 ? 2 : 1) + ' - ' + this.levelNum, 320, 274)
    this.rm.drawFrame0(ctx, 're_score', 110, 534, 180, 52)
    ctx.fillStyle = this.theme.resultInk || '#fff'
    ctx.font = '50px Arial'; ctx.fillText(String(this.score), 340, 566)
    if (this.state === 'win') {
      const positions = [[], [[320,390]], [[260,390],[380,390]], [[200,380],[320,390],[440,370]]][this.calculateStars()]
      for (const [x,y] of positions) this.rm.drawFrame1(ctx, 'star_result', x - 84.5, y - 80, 169, 160)
    } else {
      // Use dimmed lives in place of the original language-dependent loss sentence.
      ctx.globalAlpha = 0.2
      for (const x of [260,320,380]) this.rm.drawFrame0(ctx, 'blood', x - 27.5, 407, 55, 46)
      ctx.globalAlpha = 1
    }
    for (const c of RESULT_CONTROLS[this.state] || []) drawControl(this.rm, ctx, c)
  }
}

module.exports = { GameScene }
