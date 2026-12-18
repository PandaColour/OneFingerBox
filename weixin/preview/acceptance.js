// Browser-only test hooks. Loading this file leaves the normal game untouched.
;(function () {
  let running

  function sandbox(level) {
    if (!window.ofb?.ready) throw Error('游戏资源还在加载')
    if (!Number.isInteger(level) || level < 1) throw Error('关卡编号无效')
    const { scenes, audio } = window.ofb
    const { main, game } = scenes.scenes
    const { normalizeData } = game.storage
    // Both scenes must see the same temporary save, including after returning
    // home or winning a demo. A frame reload recreates the real storage objects.
    let saved = normalizeData({ version: 2, unlockedLevel: level })
    game.storage = main.storage = {
      normalizeData,
      loadGameData: () => normalizeData(saved),
      saveGameData(data) { saved = normalizeData(data); return true },
    }
    audio.saveSettings = () => {}
    return scenes
  }

  function openStage(level, screen) {
    if (running) throw Error('正在检查教程，请稍候')
    const scenes = sandbox(level)
    scenes.showScene('game', { level })
    const game = scenes.scenes.game
    if (screen === 'setting') {
      scenes.showScene('setting', { fromGame: true, level })
    } else if (screen === 'result') {
      game.state = 'win'
      game.kills = game.monsterQueue.length
      game.monsterSpawnIndex = game.kills
      game.monsters = []
    } else if (screen === 'lose') {
      game.state = 'lose'
      game.blood = 0
    } else if (screen !== 'play') {
      game.state = 'theme-preview'
      game.handVisible = false
    }
    scenes.render()
    return {
      theme: game.theme.id, level, screen, floors: game.floorCount,
      barriers: game.barriers.length, monsters: game.monsters.length,
    }
  }

  window.playDemo = level => openStage(level, 'play')
  window.showDenseThemeFixture = level => openStage(level, 'authored-level')
  window.showThemeFixture = (level, screen = 'game') => openStage(level, screen)

  async function waitFor(condition, name) {
    const deadline = performance.now() + 15000
    while (!condition()) {
      if (performance.now() > deadline) throw Error(name + '超时')
      await new Promise(resolve => setTimeout(resolve, 30))
    }
  }

  // Feed the same WeChat adapter events used by real pointer input.
  function tap(x, y) {
    const { scenes } = window.ofb
    const t = { identifier: 99, clientX: scenes.offsetX + x * scenes.scale, clientY: scenes.offsetY + y * scenes.scale }
    emit('touchStart', { touches: [t], changedTouches: [t] })
    emit('touchEnd', { touches: [], changedTouches: [t] })
  }

  async function smoke() {
    await waitFor(() => window.ofb?.ready, '资源加载')
    const scenes = sandbox(1)
    const game = scenes.scenes.game
    scenes.showScene('main')
    tap(320, 736)
    if (scenes.currentScene !== game || game.levelNum !== 1) throw Error('首页未能进入教学关')

    async function follow(col, row) {
      await waitFor(() => game.handVisible && game.handCol === col && game.handRow === row &&
        !game.heroMoving && !game.anims.length, '等待教学提示')
      const before = game.tutorialState
      const cell = game.gridToScreen(col, row)
      tap(cell.x + 38, cell.y + 35)
      await waitFor(() => game.tutorialState !== before && !game.heroMoving && !game.anims.length, '教学步骤 ' + before)
    }
    for (const [col, row] of [[2,8], [2,7], [2,3], [2,2], [2,4], [3,5]]) await follow(col, row)
    if (game.boxProp || !game.getBarrierAt(4, 3)) throw Error('樱桃没有自动补箱')
    const board = game.grid, score = game.score
    tap(585, 51)
    if (scenes.currentSceneName !== 'setting') throw Error('暂停失败')
    tap(320, 271)
    if (scenes.currentScene !== game || game.grid !== board || game.score !== score) throw Error('暂停恢复后进度不符')
    await follow(4, 4)
    await follow(4, 3)
    await waitFor(() => game.state === 'win', '教学结算')
    if (game.monsters.length || game.storage.loadGameData().unlockedLevel !== 2) throw Error('教学关未完成')
    const finalScore = game.score
    tap(409, 706)
    if (game.levelNum !== 2 || game.state !== 'playing') throw Error('未进入下一关')
    // Leave the board paused so the tester can inspect or continue it.
    tap(585, 51)
    const { width, height } = window.ofb.canvas
    const report = { result: 'PASS', tutorial: 'win', score: finalScore, pause: 'preserved', nextLevel: 2, canvas: [width, height] }
    window.acceptanceReport = report
    return report
  }

  window.runSmoke = () => {
    if (!running) {
      window.acceptanceReport = null
      running = smoke().finally(() => { running = null })
    }
    return running
  }
})()
