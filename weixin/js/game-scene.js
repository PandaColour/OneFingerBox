// Game scene - core gameplay with tutorial and hero animation
const {
  DESIGN_W,
  GRID_COLS, GRID_ROWS, TILE_W, TILE_H,
  HERO_START, HERO_INIT_BLOOD, HERO_MAX_BLOOD, MAX_MONSTERS,
  BARRIER, PROP, MONSTER, PROP_SCORE, MONSTER_SCORE,
  GAME_MODE,
} = require('./config')
const { dailyRoute, randomFor, recordDaily } = require('./daily')
const { freezeFloor, portalsFor, nextUncleared } = require('./floors')
const { setupDevices, updateDevices } = require('./devices')
const { AStar } = require('./astar')
const { CAMPAIGN_LENGTH, campaignFloor, floorCount } = require('./campaign')
const { PACE, canRush, reserveMonsterCells, spawnCell, chooseStep, planPush, boxTravel } = require('./monster-ai')
const { reachableCells, canLaunch } = require('./monster-grid')
const { generateEndlessLevel } = require('./endless-level')
const { themeForLevel } = require('./themes')
const { PAUSE, PRIMARY, REPLAY, HOME, contains } = require('./ui-controls')
const { getDrawList } = require('./world-renderer')
const { renderGame } = require('./playfield')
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

const HINTS = {
  3: '踩火焰机关，小心红怪推箱',
  4: '点地洞穿层，可原路返回',
  5: '踩闪电，随机击退一只怪',
  6: '踩旋风，卷走附近的怪物',
  7: '打碎两个箱子，落下补给',
  8: '击退两只怪，落下雷电机关',
  9: '限时补给，十秒内踩下',
  10: '踩下机关，十五秒后落雷',
  11: '危险！落雷也可能击中你',
  12: '火焰与旋风，只能用一次',
  13: '打碎两个箱子，落下旋风',
  14: '击退两只怪，限时火雷落下',
  15: '雷电与补给，同时触发',
  16: '三层相通，清完所有层过关',
}

const STEP_MS = 220
const SLIDE_MS = 145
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
    this.daily = params?.daily || 0
    this.route = this.daily ? dailyRoute(this.daily) : null
    this.levelNum = this.route ? this.route[0] : (params?.level || 1)
    this.data = this.storage.loadGameData()
    this.audio.playBGM?.(0.16)
    this.initLevel()
    this.audio.playSound('readygo')
  }

  hide() {
    this.clearControlInput()
    this.clearTimers()
  }

  initLevel() {
    this.floorIndex = 0
    this.floorCount = this.route ? this.route.length : floorCount(this.levelNum)
    this.theme = themeForLevel(this.levelNum)
    this.score = 0
    this.rooms = new Map()
    this.clearedFloors = new Set()
    const continuing = !this.daily && this.levelNum > 1 && this.levelNum === this.data.unlockedLevel
    this.blood = continuing ? (this.data.blood || HERO_INIT_BLOOD) : HERO_INIT_BLOOD
    this.boxProp = continuing ? (this.data.boxProp || 0) : 0
    this.propGetCount = 0
    this.boxDestroyCount = 0
    this.kills = 0
    this.damageTaken = 0
    this.bestCombo = 0
    this.speedLevel = 0
    this.initFloor()
  }

  initFloor() {
    if (this.route) this.theme = themeForLevel(this.route[this.floorIndex])
    this.clearTimers()
    this.state = 'playing'
    this.stunTime = 0
    this.hint = null
    this.portalTarget = null
    this.arrivalPortal = null
    this.climbTimer = 0
    this.combo = 0
    this.comboTimer = 0
    this.effects = []
    this.resultTime = 0
    this.nextFloor = null
    this.lastStrike = -Infinity
    this.autoPush = null
    this.controlMode = this.data.controlMode === 'gamepad' ? 'gamepad' : 'finger'
    this.manualDirection = null
    this.manualSettling = false
    this.manualSettleTarget = null
    this.pendingStrike = false
    this.stopHeroCheck = false
    this.invincibleTime = 0
    this.elapsed = 0
    this._waitingForTutorialEnd = false
    this._tutorialAdvancePending = false
    this.pendingTutorialBoxes = []
    this.heroFacing = 'down'
    this.aim = null

    this.hero = { col: HERO_START.col, row: HERO_START.row, animX: 0, animY: 0 }
    this.updateHeroAnim()
    this.heroPath = []
    this.heroMoving = false
    this.heroAnim = null
    const room = this.rooms.get(this.floorIndex)
    if (room) {
      Object.assign(this, room)
      this.rooms.delete(this.floorIndex)
      this.hero.drawOrder = this.drawSequence++
      return
    }

    this.random = this.daily ? randomFor(this.daily, this.floorIndex) : () => Math.random()
    this.portals = []
    this.devices = []
    this.deviceEffects = []
    this.pendingDrops = []
    this.grid = []
    this.drawSequence = 0
    this.barriers = []
    this.monsters = []
    this.props = []
    this.floatScores = []
    this.anims = []

    this.monsterQueue = []
    this.monsterSpawnIndex = 0
    this.monsterSpawnTimer = 0
    this.supplyTimer = 0

    // Tutorial
    this.gameMode = (this.levelNum === 1) ? GAME_MODE.TUTORIAL : GAME_MODE.NORMAL
    this.tutorialState = -1
    this.handVisible = false
    this.handCol = 0
    this.handRow = 0
    this.handBob = 0

    const levelData = this.getLevelData(this.levelNum, this.floorIndex)
    if (!levelData) {
      this.generateLevel()
    } else {
      this.parseLevelData(levelData)
    }

    this.monsterSpawnInterval = 1000

    if (this.gameMode === GAME_MODE.TUTORIAL) {
      this.initTutorial()
    } else {
      this.portals = portalsFor(this.grid, this.floorIndex, this.floorCount)
      this.initPropIndexes()
      this.spawnMonsters(this.monsterSpawnInterval)
      setupDevices(this)
      if (!this.daily && this.floorIndex === 0) {
        const text = HINTS[this.levelNum]
        if (text) this.hint = { text, until: 3600 }
      }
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
  }

  hideHand() {
    this.handVisible = false
  }

  advanceTutorial() {
    if (this.gameMode !== GAME_MODE.TUTORIAL) return
    this.tutorialState++
    const target = TUT_TARGETS[this.tutorialState]
    if (target && this.getBarrierAt(target.col,target.row)?.type === BARRIER.BOX) this.heroFacing = 'up'

    switch (this.tutorialState) {
      case TUT.MOVETOBOX0: // After START: hero moved to (2,8), show hand at box (2,7)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 7), 130)
        break

      case TUT.PUSHBOX0: // After MOVETOBOX0: box pushed, show hand at (2,3)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 3), 130)
        break

      case TUT.MOVETOBOX1: // After PUSHBOX0: hero moved to (2,3), show hand at (2,2)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 2), 130)
        break

      case TUT.BREAKBOX: // After MOVETOBOX1: spawn props
        this.spawnTutorialProps()
        this.hideHand()
        this.scheduleOnce(() => this.showHand(2, 4), 130)
        break

      case TUT.ADDBOMB: // After BREAKBOX: collected bomb, add monster + show hand at cherry
        this.scheduleOnce(() => {
          const pos = this.gridToScreen(4, 0)
          this.addWorldEntity('monsters', { col: 4, row: 0, type: MONSTER.BUG, animX: pos.x, animY: pos.y, static: true })
        }, 130)
        this.hideHand()
        this.scheduleOnce(() => this.showHand(3, 5), 130)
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
    this.finishLevel(true)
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
  getLevelData(num, floorIndex = 0) {
    return this.route ? campaignFloor(this.route[floorIndex]) : campaignFloor(num, floorIndex)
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
  }

  // ---- Prop trigger system (matches C++ ZoneLayer::InitProp / OnAddProp) ----
  initPropIndexes() {
    const total = this.barriers.length
    if (total < 3) {
      this.propIndexes = [-1, -1]
      return
    }
    const idx0 = total - (Math.floor(this.random() * 3) + 1)
    let idx1 = Math.max(0, total - (Math.floor(this.random() * 3) + 3))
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
        const t0 = allTypes.splice(Math.floor(this.random() * allTypes.length), 1)[0]
        const t1 = allTypes[Math.floor(this.random() * allTypes.length)]
        const types = [t0, t1]

        // Fill props up to 2
        while (this.props.length < 2) {
          const type = types[this.props.length]
          // Find random unoccupied position
          const cells = this.emptyCells()
          if (!cells.length) break
          const { col, row } = cells[Math.floor(this.random() * cells.length)]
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

  isFloorFeature(col, row) {
    const here = p => p.col === col && p.row === row
    return this.portals.some(here) || this.devices.some(here)
  }

  getObstacles() {
    const obs = new Set()
    for (const b of this.barriers) obs.add(b.col + ',' + b.row)
    return obs
  }

  // ---- Touch ----
  onTouchStart(x, y) {}
  onTouchCancel() { this.clearControlInput() }

  clearControlInput() {
    this.portalTarget = null
    this.autoPush = null
    this.aim = null
    this.manualDirection = null
    this.manualSettling = false
    this.manualSettleTarget = null
    this.pendingStrike = false
    this.heroPath = []
    if (!this.heroAnim) this.heroMoving = false
  }

  setControlMode(mode, persist = true) {
    if (this.stunTime > 0 || this.state !== 'playing' || !['finger', 'gamepad'].includes(mode) || mode === this.controlMode) return
    this.clearControlInput()
    // Cancel a finger tween at its physical position, never at its destination.
    this.heroAnim = null
    this.heroMoving = false
    this.syncHeroCell()
    this.controlMode = mode
    this.data.controlMode = mode
    if (persist) this.storage.saveGameData(this.data)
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
    if (this.stunTime > 0 || this.state !== 'playing' || this.controlMode !== 'gamepad' || !DIRECTIONS[direction]) return
    this.manualDirection = direction
    this.setFacing(...DIRECTIONS[direction])
  }

  releaseManual() {
    if (this.stunTime > 0 || this.state !== 'playing' || this.controlMode !== 'gamepad') return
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
    const step = dt / STEP_MS * (this.speedLevel > 0 ? 2 : 1)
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
    if (this.stunTime > 0 || this.controlMode !== 'gamepad' || this.state !== 'playing' || this.tutorialBusy()) return
    if (this.manualSettling) { this.stepManualSettle(dt); return }
    const dir = DIRECTIONS[this.manualDirection]
    if (!dir) { this.heroMoving = false; return }
    const position = { x: (this.hero.animX - GRID_ORIGIN_X) / TILE_W, y: (this.hero.animY - GRID_ORIGIN_Y) / TILE_H }
    const obstacles = this.barriers.map(b => ({ x: (b.animX - GRID_ORIGIN_X) / TILE_W, y: (b.animY - GRID_ORIGIN_Y) / TILE_H }))
    const distance = dt / STEP_MS * (this.speedLevel > 0 ? 2 : 1)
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
    if (this.stunTime > 0 || this.state !== 'playing' || this.controlMode !== 'gamepad' || this.tutorialBusy()) return false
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
    if (contains(PAUSE, x, y)) {
      this.clearControlInput()
      this.audio.playSound('box')
      this.onNavigate('setting', { fromGame: true, level: this.levelNum, daily:this.daily })
      return
    }

    if (this.controlMode === 'gamepad' || this.stunTime > 0) return
    this.autoPush = null
    const { col, row } = this.pickCell(x, y)
    if (!this.isValidGrid(col, row)) return

    // Tutorial: restrict taps to target cell only
    if (this.gameMode === GAME_MODE.TUTORIAL && this.tutorialState >= 0) {
      if (this.heroMoving || this.anims.length || this._tutorialAdvancePending) return
      const target = TUT_TARGETS[this.tutorialState]
      if (!target) return
      const isBox = this.getBarrierAt(target.col, target.row)?.type === BARRIER.BOX
      if (isBox && col === target.col && (row === target.row || row === target.row + 1)) {
        // A thumb can move away from the teaching position. Walk back on tap,
        // but never mark the step complete or launch the crate on arrival.
        const below = this.gridToScreen(target.col, target.row + 1)
        if (Math.abs(this.hero.animX - below.x) > 0.4 * TILE_W ||
            Math.abs(this.hero.animY - below.y) > 0.4 * TILE_H) {
          this.moveHeroTo(target.col, target.row + 1)
          return
        }
      }
      if (col !== target.col || row !== target.row) return
      // Movement advances only on arrival; a mode switch may cancel the route.
      if (this.processTap(col, row)) {
        if (isBox) this.finishTutorialTarget(col, row)
      }
      return
    }

    this.processTap(col, row)
  }

  pickCell(x, y) {
    const cell = this.screenToGrid(x, y)
    // A raised crate lid is tappable, but a lower tile can't steal the
    // tutorial target or a tap on a prop.
    if (this.gameMode !== GAME_MODE.TUTORIAL && !this.isFloorFeature(cell.col, cell.row) && !this.props.some(p => p.col === cell.col && p.row === cell.row)) {
      const below = this.getBarrierAt(cell.col, cell.row + 1)
      if (below && below.type === BARRIER.BOX && y >= below.animY - 12 &&
          x > below.animX + 7 && x < below.animX + TILE_W - 7) return below
    }
    return cell
  }

  processTap(col, row) {
    if (this.stunTime > 0) return false
    const portal = this.portals.find(p => p.col === col && p.row === row)
    if (portal) {
      if (this.atPortal(portal)) return this.changeFloor(portal.to, true)
      if (!this.moveHeroTo(col, row)) return false
      this.arrivalPortal = null
      this.portalTarget = portal
      return true
    }
    const barrier = this.getBarrierAt(col, row)
    if (!barrier) return this.moveHeroTo(col, row)
    if (barrier.type !== BARRIER.BOX || barrier.moving) return false
    if (this.pushBox(barrier)) return true
    if (this.gameMode === GAME_MODE.TUTORIAL) return false
    // A distant tap approaches a reachable side. A second tap actually pushes.
    const obstacles = this.getObstacles()
    const start = this.getNearbyHeroAnchors()[0]
    if (!start) return false
    let best
    for (const [dx,dy] of Object.values(DIRECTIONS)) {
      const c = col-dx, r = row-dy
      const path = AStar.findPath(start.col, start.row, c, r, obstacles)
      if (!path) continue
      const cost = path.length + (this.isBlocked(col+dx, row+dy) ? 2 : 0)
      if (!best || cost < best.cost) best = { c, r, cost, dx, dy }
    }
    if (!best || !this.moveHeroTo(best.c, best.r)) return false
    this.autoPush = { box: barrier, ...best, approachOnly: true }
    return true
  }

  swipeBox(box, dx, dy) {
    if (this.stunTime > 0 || this.gameMode === GAME_MODE.TUTORIAL || this.state !== 'playing' ||
        !box || box.type !== BARRIER.BOX || box.moving || !this.barriers.includes(box)) return false
    const c = box.col-dx, r = box.row-dy
    this.autoPush = null
    const here = this.screenToGrid(this.hero.animX+TILE_W/2, this.hero.animY+TILE_H/2)
    if (here.col === c && here.row === r) return this.pushBox(box)
    if (!this.moveHeroTo(c, r)) { this.burst('blocked', box); return false }
    this.autoPush = { box, c, r, dx, dy }
    return true
  }

  finishApproach() {
    const shot = this.autoPush
    this.autoPush = null
    if (!shot || this.state !== 'playing') return
    const { box, c, r, dx, dy } = shot
    if (this.hero.col !== c || this.hero.row !== r || box.moving ||
        this.getBarrierAt(c+dx,r+dy) !== box) return
    this.setFacing(dx,dy)
    if (!shot.approachOnly) this.pushBox(box)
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
    if (this.stunTime > 0) return false
    this.portalTarget = null
    this.autoPush = null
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
      this.heroPath = []; this.heroMoving = false; this.heroAnim = null; this.autoPush = null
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
      duration: Math.max(1, (STEP_MS / (this.speedLevel > 0 ? 2 : 1)) *
        (Math.abs(toPos.x - fromPos.x) / TILE_W + Math.abs(toPos.y - fromPos.y) / TILE_H)), elapsed: 0,
      onDone: () => {
        this.hero.col = next.col
        this.hero.row = next.row
        this.heroAnim = null
        this.checkPropCollect()
        if (!this.stopHeroCheck) this.checkHeroMonsterCollision()
        this.finishTutorialTarget(next.col, next.row)
        if (this.heroPath.length > 0 && this.state === 'playing') {
          this.moveHeroStep()
        } else {
          this.heroMoving = false
          this.finishApproach()
        }
      }
    }
  }

  pushBox(box) {
    if (box.moving || this.stunTime > 0) return false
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

    this.lastStrike = this.elapsed
    this.autoPush = null
    this.setFacing(dirCol, dirRow)
    return this.slideBox(box, dirCol, dirRow)
  }

  slideBox(box, dc, dr, attack = null) {
    // A new obstacle can shorten a warned lane, but removing one during
    // wind-up must never extend the attack into an unmarked tile.
    const steps = Math.min(boxTravel(this.grid, box, dc, dr), attack ? attack.steps - 1 : Infinity)
    if (!steps) {
      if (attack) return false
      // Obstacle right next to box — box shatters
      this.destroyBox(box)
      this.audio.playSound('hit')
      return true
    }

    const fromPos = this.gridToScreen(box.col, box.row)
    const toPos = this.gridToScreen(box.col + dc * steps, box.row + dr * steps)

    box.moving = true
    box.animX = fromPos.x; box.animY = fromPos.y

    this.audio.playSound('push')

    this.anims.push({
      type: 'box', fromX: fromPos.x, fromY: fromPos.y,
      toX: toPos.x, toY: toPos.y,
      duration: steps * SLIDE_MS, elapsed: 0, barrier: box, hostile: !!attack,
    })
    return true
  }

  hitByBox(box) {
    // The crate breaks even against temporary protection, so a second shot
    // can never pin the hero under a solid tile or refresh the stun.
    this.destroyBox(box)
    if (this.stopHeroCheck) return
    this.heroAnim = null
    this.syncHeroCell()
    this.clearControlInput()
    this.heroHurt()
    if (this.state === 'playing') this.stunTime = 650
  }

  stopBox(index) {
    const { barrier: b, hostile } = this.anims[index]
    if (this.isFloorFeature(b.col, b.row)) {
      this.destroyBox(b)
      return
    }
    const stop = this.gridToScreen(b.col, b.row)
    b.animX = stop.x; b.animY = stop.y; b.moving = false
    // An enemy already walking into this tile can hit the crate after landing.
    // Record the latest shooter so a delayed impact credits the right streak.
    b.lastPushHostile = hostile
    this.anims.splice(index, 1)
    this.audio.playSound('box')
  }

  updateHeroAnim() {
    const pos = this.gridToScreen(this.hero.col, this.hero.row)
    this.hero.animX = pos.x
    this.hero.animY = pos.y
  }

  destroyBox(box) {
    const idx = this.barriers.indexOf(box)
    if (idx < 0 || box.type !== BARRIER.BOX) return
    this.anims = this.anims.filter(anim => anim.barrier !== box)
    box.moving = false
    this.grid[box.row][box.col] = 0
    this.barriers.splice(idx, 1)
    this.burst('break', box)
    this.boxDestroyCount++
    this.onPropTrigger()
  }

  killMonster(monster, indirect = false) {
    const idx = this.monsters.indexOf(monster)
    if (idx < 0) return
    this.monsters.splice(idx, 1)
    this.kills++
    this.burst('kill', monster)
    let score = MONSTER_SCORE[monster.type] || 100
    // Only the player’s own crate builds a streak. Spells, bombs and enemy shots give base points.
    if (!indirect && this.gameMode === GAME_MODE.NORMAL) {
      this.combo++
      this.comboTimer = 2500
      this.bestCombo = Math.max(this.bestCombo, this.combo)
      score += 50 * Math.min(5, this.combo - 1)
    }
    this.score += score
    this.floatScores.push({ x: monster.animX, y: monster.animY, text: '+' + score, timer: 1000 })
    if (!indirect) this.audio.playSound('kill')
  }

  checkPropCollect() {
    for (let i = this.props.length - 1; i >= 0; i--) {
      const prop = this.props[i]
      if (prop.expiresAt && prop.expiresAt <= this.elapsed) continue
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
    this.burst('item', prop)
    const score = PROP_SCORE[prop.type] || 500
    this.score += score
    const pos = this.gridToScreen(prop.col, prop.row)
    this.floatScores.push({ x: pos.x, y: pos.y, text: '+' + score, timer: 1000 })

    switch (prop.type) {
      case PROP.BOMB:
        this.audio.playSound('boom')
        for (const m of [...this.monsters]) this.killMonster(m, true)
        break
      case PROP.CHERRY:
        this.audio.playSound('blood')
        if (this.gameMode === GAME_MODE.NORMAL) {
          this.boxProp++
          this.addBoxAtRandom()
        }
        break
      case PROP.REDHEART: this.audio.playSound('blood'); this.blood = Math.min(HERO_MAX_BLOOD, this.blood + 1); break
      case PROP.SHOES: this.audio.playSound('yahoo'); this.speedLevel = 1; break
    }
  }

  checkHeroMonsterCollision() {
    for (const monster of this.monsters) {
      // Only feet collide. Leave room to turn away from an approaching enemy.
      if (Math.abs(monster.animX - this.hero.animX) < TILE_W * 0.62 &&
          Math.abs(monster.animY - this.hero.animY) < TILE_H * 0.62) {
        this.heroHurt(); break
      }
    }
  }

  heroHurt() {
    if (this.stopHeroCheck || this.state !== 'playing') return
    this.blood--
    this.damageTaken++
    this.combo = 0
    this.comboTimer = 0
    this.burst('hit', this.hero)
    this.speedLevel = 0
    this.audio.playSound('hurt')
    this.floatScores.push({ x: this.hero.animX, y: this.hero.animY, text: '-1', timer: 800, color: '#ff0000' })
    if (this.blood <= 0) {
      this.finishLevel(false)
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
      this.placeBox(cells.splice(Math.floor(this.random() * cells.length), 1)[0])
    }
  }

  placeBox({ col, row }) {
    this.grid[row][col] = BARRIER.BOX
    const pos = this.gridToScreen(col, row)
    this.addWorldEntity('barriers', { col, row, type: BARRIER.BOX, animX: pos.x, animY: pos.y })
  }

  replenishBoxes(dt) {
    if (this.gameMode !== GAME_MODE.NORMAL || !this.monsterQueue.length || !this.monsters.length) return
    this.supplyTimer += dt
    if (this.supplyTimer < 750 || this.anims.length) return
    this.supplyTimer = 0
    const reached = reachableCells(this.grid, this.hero)
    if (this.barriers.some(b => b.type === BARRIER.BOX && canLaunch(this.grid, b, reached))) return
    // Even if crates remain in corners, give the player a usable shot.
    const distance = p => Math.abs(p.col - this.hero.col) + Math.abs(p.row - this.hero.row)
    for (const cell of this.emptyCells().sort((a, b) => distance(a) - distance(b))) {
      const { col, row } = cell
      if (!reached.has(col + ',' + row)) continue
      this.grid[row][col] = BARRIER.BOX
      const usable = canLaunch(this.grid, cell, reachableCells(this.grid, this.hero))
      this.grid[row][col] = 0
      if (!usable) continue
      this.placeBox(cell)
      const pos = this.gridToScreen(col, row)
      this.floatScores.push({ x: pos.x, y: pos.y, text: '+1 箱', timer: 950 })
      break
    }
  }

  reservedCells() {
    const occupied = this.getObstacles()
    reserveMonsterCells(occupied, this.monsters)
    if (this.manualSettleTarget) occupied.add(this.manualSettleTarget.col + ',' + this.manualSettleTarget.row)
    for (const p of [...this.portals, ...this.devices, ...this.props, ...this.heroPath, this.hero]) occupied.add(p.col + ',' + p.row)
    if (this.heroAnim) {
      const p = this.screenToGrid(this.heroAnim.toX + TILE_W / 2, this.heroAnim.toY + TILE_H / 2)
      occupied.add(p.col + ',' + p.row)
    }
    for (const anim of this.anims) {
      if (!anim.barrier) continue
      const end = this.screenToGrid(anim.toX + TILE_W / 2, anim.toY + TILE_H / 2)
      const { col, row } = anim.barrier
      const dx = end.col - col, dy = end.row - row
      for (let i = 1; i <= Math.abs(dx) + Math.abs(dy); i++) {
        occupied.add((col + i * Math.sign(dx)) + ',' + (row + i * Math.sign(dy)))
      }
    }
    return occupied
  }

  emptyCells() {
    const occupied = this.reservedCells()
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
    if (this.gameMode !== GAME_MODE.NORMAL || this.monsterSpawnIndex >= this.monsterQueue.length) return
    this.monsterSpawnTimer += dt
    if (this.monsterSpawnTimer < this.monsterSpawnInterval) return
    this.monsterSpawnTimer = 0
    if (this.monsters.length >= MAX_MONSTERS) return

    const occupied = this.reservedCells()
    let rushers = this.monsters.filter(m => canRush(m.type)).length
    while (this.monsters.length < MAX_MONSTERS && this.monsterSpawnIndex < this.monsterQueue.length) {
      const cell = spawnCell(occupied, this.hero)
      if (!cell) break
      const i = this.monsterSpawnIndex
      // Keep at most two simultaneous attack warnings, even on a late refill.
      if (rushers >= 2 && canRush(this.monsterQueue[i])) {
        const next = this.monsterQueue.findIndex((type, j) => j > i && !canRush(type))
        if (next < 0) break
        const deferred = this.monsterQueue[i]
        this.monsterQueue[i] = this.monsterQueue[next]
        this.monsterQueue[next] = deferred
      }
      const type = this.monsterQueue[this.monsterSpawnIndex++]
      if (canRush(type)) rushers++
      const { col, row } = cell
      occupied.add(col + ',' + row)
      const pos = this.gridToScreen(col, row)
      const pace = PACE[type]
      this.addWorldEntity('monsters', {
        col, row, type, animX: pos.x, animY: pos.y, dc: 0, dr: row === 0 ? 1 : -1,
        moveElapsed: pace, moveDuration: pace, moveDelay: 650 + (i % MAX_MONSTERS) * 90,
        warnTime: 0, intent: null, cooldown: 0,
      })
    }
  }

  moveMonster(m) {
    if (m.intent?.push) {
      const attack = m.intent
      const { box, dc, dr } = attack
      m.intent = null
      m.warnTime = 0
      m.moveDelay = 850
      m.cooldown = 2
      // Swatting the box away or breaking it interrupts the attack. A new
      // box at the same coordinates is never fired without its own warning.
      if (!box.moving && this.getBarrierAt(m.col + dc, m.row + dr) === box) {
        this.slideBox(box, dc, dr, attack)
      }
      return
    }
    const occupied = this.getObstacles()
    reserveMonsterCells(occupied, this.monsters, m)
    let next
    let duration = PACE[m.type]
    if (m.intent) {
      // The line is locked at wind-up. Recheck each tile so a box can block it.
      const { dc, dr } = m.intent
      const col = m.col + dc, row = m.row + dr
      if (m.intent.steps === 0 || this.isBlocked(col, row) || occupied.has(col + ',' + row)) {
        m.intent = null
        m.moveDelay = 700
        m.cooldown = 2
        return
      }
      m.intent.steps--
      next = { col, row }
      duration = m.type === MONSTER.WOLF ? 165 : 215
    } else {
      const target = this.heroAnim
        ? this.screenToGrid(this.heroAnim.toX + TILE_W / 2, this.heroAnim.toY + TILE_H / 2)
        : null
      const dir = DIRECTIONS[this.manualDirection]
      const ahead = dir ? { col: this.hero.col + dir[0], row: this.hero.row + dir[1] } : target
      const threats = this.monsters.filter(other => other.intent)
      const shot = this.anims.some(a => a.hostile)
      const busy = threats.length + Number(shot) >= 2
      if (!busy && !shot && !threats.some(other => other.intent.push)) {
        next = planPush(m, this.hero, occupied, this.grid, this.barriers)
      }
      if (!next) next = chooseStep(m, this.hero, ahead, occupied, this.random)
      if (!next) { m.moveDelay = 180; return }
      if (next.intent) {
        if (busy) { m.moveDelay = 180; return }
        m.intent = next.intent
        m.warnTime = next.intent.push ? (this.levelNum < 15 ? 1250 : 1000) : next.warnTime
        return
      }
      if (m.cooldown > 0) m.cooldown--
    }

    m.fromCol = m.col
    m.fromRow = m.row
    m.fromX = m.animX
    m.fromY = m.animY
    m.dc = next.col - m.col
    m.dr = next.row - m.row
    m.col = next.col
    m.row = next.row
    const to = this.gridToScreen(m.col, m.row)
    m.toX = to.x
    m.toY = to.y
    m.moveDuration = duration
    m.moveElapsed = 0
  }

  atPortal(portal) {
    const p = this.gridToScreen(portal.col, portal.row)
    return Math.abs(this.hero.animX - p.x) < TILE_W * 0.28 &&
      Math.abs(this.hero.animY - p.y) < TILE_H * 0.28
  }

  checkPortal() {
    // Finger paths may cross a hole en route to a shot. Only a deliberate
    // tap on that hole, or walking onto it with the stick, triggers travel.
    // The stick snaps to the nearest tile on release. Small nudges that
    // remain in this tile shouldn't count as stepping out and back in.
    const landing = this.arrivalPortal
    if (landing && this.hero.col === landing.col && this.hero.row === landing.row) return
    this.arrivalPortal = null
    const portal = this.portals.find(p => this.atPortal(p))
    if (portal && (this.controlMode === 'gamepad' || this.portalTarget === portal)) {
      this.changeFloor(portal.to, true)
    }
  }

  changeFloor(floorIndex, viaPortal) {
    this.state = 'climbing'
    this.clearControlInput()
    this.heroAnim = null
    this.heroMoving = false
    this.climbTimer = viaPortal ? 660 : 1100
    this.nextFloor = {
      floorIndex, levelNum: this.levelNum, rm: this.rm, viaPortal, duration: this.climbTimer,
      theme: this.route ? themeForLevel(this.route[floorIndex]) : this.theme,
      map: this.rooms.get(floorIndex)?.grid || this.getLevelData(this.levelNum, floorIndex).map,
    }
    this.audio.playSound('yahoo')
    return true
  }

  arriveOnFloor() {
    const from = this.floorIndex
    const { floorIndex, viaPortal } = this.nextFloor
    const returning = this.rooms.has(floorIndex)
    this.rooms.set(from, freezeFloor(this))
    this.floorIndex = floorIndex
    this.initFloor()
    // Fresh, automatic ascents keep the original opening shot. Returning to
    // a live floor uses its protected entrance, even after a non-adjacent clear.
    if (viaPortal || returning) {
      const portal = this.portals.find(p => p.to === from) || this.portals[0]
      this.arrivalPortal = portal
      this.hero.col = portal.col
      this.hero.row = portal.row
      this.updateHeroAnim()
      this.invincibleTime = 800
      this.stopHeroCheck = true
      this.hint = {
        text: this.clearedFloors.has(floorIndex) ? '本层已清空，走地洞返回' : '走出洞口，再踩入即可返回',
        until: this.elapsed + 1800,
      }
    }
  }

  checkWinCondition() {
    if (this.state !== 'playing' || this.gameMode !== GAME_MODE.NORMAL) return
    if (this.monsters.length || !this.monsterQueue.length || this.monsterSpawnIndex < this.monsterQueue.length) return
    if (this.clearedFloors.has(this.floorIndex)) return
    this.clearedFloors.add(this.floorIndex)
    const next = nextUncleared(this.floorIndex, this.floorCount, this.clearedFloors)
    if (next >= 0) this.changeFloor(next, false)
    else this.finishLevel(true)
  }

  finishLevel(won) {
    this.state = won ? 'win' : 'lose'
    this.clearControlInput()
    this.audio.playSound(this.state)
    const data = this.data
    if (this.daily) {
      if (won) {
        data.daily = recordDaily(data.daily, this.daily, this.score)
        this.storage.saveGameData(data)
      }
      return
    }
    if (won) {
      const stars = this.calculateStars()
      data.levelStars[this.levelNum] = Math.max(data.levelStars[this.levelNum] || 0, stars)
      data.bestCombo = Math.max(data.bestCombo || 0, this.bestCombo)
      data.bestScore = Math.max(data.bestScore || 0, this.score)
      data.totalKills = (data.totalKills || 0) + this.kills
      if (this.levelNum > CAMPAIGN_LENGTH && this.levelNum + 1 >= (data.endlessLevel || 0)) {
        data.endlessStars = data.levelStars[this.levelNum]
      }
    }
    // Replaying an earlier stage must never move the continue button backward.
    if (this.levelNum >= data.unlockedLevel) {
      data.blood = won ? this.blood : HERO_INIT_BLOOD
      data.boxProp = this.boxProp
    }
    data.unlockedLevel = Math.max(data.unlockedLevel, this.levelNum + (won ? 1 : 0))
    data.currentLevel = data.unlockedLevel
    if (data.unlockedLevel > CAMPAIGN_LENGTH) {
      data.endlessLevel = Math.max(data.endlessLevel || 0, data.unlockedLevel)
    }
    this.storage.saveGameData(data)
  }

  calculateStars() {
    if (this.levelNum === 1) return 3
    return 1 + Number(this.damageTaken <= 1) + Number(this.damageTaken === 0 || this.bestCombo >= 3)
  }

  handleResultTouch(x, y) {
    if (this.state !== 'win' && this.state !== 'lose') return
    const won = this.state === 'win'
    if (contains(HOME, x, y)) {
      this.audio.playSound('hit')
      this.onNavigate('main')
    } else if (contains(PRIMARY, x, y) || (won && !this.daily && contains(REPLAY, x, y))) {
      this.audio.playSound('hit')
      this.onNavigate('game', this.daily ? { daily:this.daily } : { level: this.levelNum + Number(won && contains(PRIMARY, x, y)) })
    }
  }

  burst(kind, obj) {
    const pos = this.gridToScreen(obj.col, obj.row)
    this.effects.push({ kind, x: (obj.animX ?? pos.x) + TILE_W/2, y: (obj.animY ?? pos.y) + TILE_H/2, start: this.elapsed })
  }

  // ---- Update ----
  update(dt) {
    if (this.state === 'climbing') {
      this.climbTimer -= dt
      if (this.climbTimer <= 0) {
        this.arriveOnFloor()
      }
      return
    }
    if (this.state !== 'playing') { this.resultTime += dt; return }
    // A slow frame must not skip contact with a charging wolf or sliding box.
    const step = this.controlMode === 'gamepad' ? 10 : 40
    if (dt > step) {
      for (let remaining = dt; remaining > 1e-8; remaining -= step) this.update(Math.min(step, remaining))
      return
    }
    this.elapsed += dt
    this.stunTime = Math.max(0, this.stunTime - dt)
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt)
      if (this.comboTimer === 0) this.combo = 0
    }
    if (this.invincibleTime > 0) {
      this.invincibleTime = Math.max(0, this.invincibleTime - dt)
      this.stopHeroCheck = this.invincibleTime > 0
    }

    // Update scheduled callbacks
    this.updateSchedules(dt)

    while (this.effects.length && this.elapsed - this.effects[0].start > 500) this.effects.shift()

    if (this.heroAnim) {
      // Animate position
      this.heroAnim.elapsed += dt
      const t = Math.min(this.heroAnim.elapsed / this.heroAnim.duration, 1)
      this.hero.animX = this.heroAnim.fromX + (this.heroAnim.toX - this.heroAnim.fromX) * t
      this.hero.animY = this.heroAnim.fromY + (this.heroAnim.toY - this.heroAnim.fromY) * t
      if (t >= 1 && this.heroAnim.onDone) this.heroAnim.onDone()
    }
    this.stepManual(dt)
    if (this.state !== 'playing') return
    updateDevices(this)
    if (this.state !== 'playing') return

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
          this.stopBox(i)
          continue
        }
        this.grid[b.row][b.col] = 0
        b.animX = nextX; b.animY = nextY
        b.col = nextCol; b.row = nextRow
        this.grid[b.row][b.col] = BARRIER.BOX
        if (anim.hostile && Math.abs(b.animX - this.hero.animX) < TILE_W * 0.7 &&
            Math.abs(b.animY - this.hero.animY) < TILE_H * 0.7) {
          this.hitByBox(b)
          if (this.state !== 'playing') return
          continue
        }
        for (const m of [...this.monsters]) if (this.overlaps(b, m)) this.killMonster(m, anim.hostile)
      }
      if (t >= 1) this.stopBox(i)
    }

    if (this._tutorialAdvancePending && !this.heroMoving && this.anims.length === 0) {
      this._tutorialAdvancePending = false
      this.advanceTutorial()
    }
    // Tutorial final push animation completed → trigger win
    if (this._waitingForTutorialEnd && this.anims.length === 0 && this.monsters.length === 0) {
      this._waitingForTutorialEnd = false
      this.onTutorialWin()
      return
    }

    // Warnings, recovery and movement all pause with the simulation.
    for (const m of [...this.monsters]) {
      if (m.static) continue
      if (m.moveDelay > 0) {
        m.moveDelay = Math.max(0, m.moveDelay - dt)
        continue
      }
      if (m.warnTime > 0) {
        m.warnTime = Math.max(0, m.warnTime - dt)
        if (m.intent?.push && (m.intent.box.moving || !this.barriers.includes(m.intent.box))) m.warnTime = 0
        if (!m.warnTime) this.moveMonster(m)
        continue
      }

      // Currently animating a move
      if (m.moveElapsed < m.moveDuration) {
        m.moveElapsed += dt
        const t = Math.min(m.moveElapsed / m.moveDuration, 1)
        m.animX = m.fromX + (m.toX - m.fromX) * t
        m.animY = m.fromY + (m.toY - m.fromY) * t
        // A fast crate may have already stopped in the tile the monster is
        // entering. Resolve the impact when their feet meet, even after landing.
        if (this.grid[m.row][m.col] === BARRIER.BOX) {
          const crate = this.getBarrierAt(m.col, m.row)
          if (crate && !crate.moving && this.overlaps(crate, m)) this.killMonster(m, crate.lastPushHostile)
        }
      } else {
        // Animation finished — decide next move immediately (no gap)
        this.moveMonster(m)
      }
    }

    for (const anim of this.anims) {
      for (const m of [...this.monsters]) if (this.overlaps(anim.barrier, m)) this.killMonster(m, anim.hostile)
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
    if (this.state !== 'playing') return
    this.replenishBoxes(dt)

    // Float scores
    for (let i = this.floatScores.length - 1; i >= 0; i--) {
      this.floatScores[i].timer -= dt
      this.floatScores[i].y -= dt * 0.05
      if (this.floatScores[i].timer <= 0) this.floatScores.splice(i, 1)
    }

    this.checkWinCondition()
    if (this.state === 'playing' && !this.stunTime && this.portals.length) this.checkPortal()
  }

  getDrawList() { return getDrawList(this) }

  render(ctx, view) { renderGame(this, ctx, view) }
}

module.exports = { GameScene }
