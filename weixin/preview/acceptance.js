// Browser acceptance fixtures are excluded from WeChat uploads.
let depthTimer
window.showDenseThemeFixture = level => {
  clearInterval(depthTimer)
  ofb.scenes.showScene('game', { level })
  const s = ofb.scenes.currentScene
  s.state = 'theme-preview'; s.handVisible = false
  s.heroPath = []; s.anims = []
  ofb.scenes.render()
  return { theme: s.theme.id, level, barriers: s.barriers.length, monsters: s.monsters.length, screen: 'authored-level' }
}
window.showThemeFixture = (level, screen = 'game') => {
  clearInterval(depthTimer)
  ofb.scenes.showScene('game', { level })
  const s = ofb.scenes.currentScene
  s.state = 'theme-preview'; s.handVisible = false
  // Same geometry for side-by-side art acceptance; never changes save data.
  s.barriers = []; s.monsters = []; s.props = []; s.heroPath = []; s.anims = []
  for (const [col, row, type] of [[1,3,1],[3,3,2],[5,3,3],[6,5,5],[2,7,4]]) {
    const p = s.gridToScreen(col, row); s.barriers.push({ col, row, type, animX: p.x, animY: p.y })
  }
  for (const [col, row, type] of [[1,6,6],[3,6,7],[5,6,8]]) {
    const p = s.gridToScreen(col, row); s.monsters.push({ col, row, type, animX: p.x, animY: p.y })
  }
  for (const [col, row, type] of [[1,8,1],[3,8,2],[5,8,3],[7,8,4]]) s.props.push({ col, row, type })
  if (screen === 'setting') ofb.scenes.showScene('setting', { fromGame: true, level })
  if (screen === 'result') { s.state = 'win'; s.propGetCount = 3; s.score = 2000 }
  if (screen === 'lose') { s.state = 'lose'; s.blood = 0; s.score = 100 }
  ofb.scenes.render()
  return { theme: s.theme.id, level, screen }
}

window.checkThemeAlpha = () => {
  const rm = ofb.scenes.scenes.game.rm, report = []
  for (const theme of ['garden', 'ice', 'hell']) for (const sheet of ['sheet0', 'sheet1']) {
    const img = rm.images[theme + '_' + sheet], ref = document.createElement('canvas')
    ref.width = img.width; ref.height = img.height
    ref.getContext('2d').drawImage(rm.images[sheet], 0, 0)
    const a = ref.getContext('2d').getImageData(0, 0, ref.width, ref.height).data
    const b = img.getContext('2d').getImageData(0, 0, img.width, img.height).data
    const changed = sheet === 'sheet0' ? [[831,0,80,95]] : [[341,316,80,96],[422,316,129,125],[552,316,41,100]]
    let unchangedPixelMismatches = 0, magentaPixels = 0, obstaclePixels = 0
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4
      const obstacle = changed.some(([left,top,w,h]) => x >= left && x < left+w && y >= top && y < top+h)
      if (!obstacle) {
        if (a[i] !== b[i] || a[i+1] !== b[i+1] || a[i+2] !== b[i+2] || a[i+3] !== b[i+3]) unchangedPixelMismatches++
      } else if (b[i+3]) {
        obstaclePixels++
        if (b[i] > 120 && b[i+2] > 100 && b[i] - b[i+1] > 60 && b[i+2] - b[i+1] > 60) magentaPixels++
      }
    }
    report.push({ theme, sheet, unchangedPixelMismatches, magentaPixels, obstaclePixels })
  }
  window.themeAlphaReport = report
  return report
}
const waitFor = async (condition, name) => {
  const deadline = performance.now() + 10000
  while (!condition()) {
    if (performance.now() > deadline) throw Error('超时：' + name)
    await new Promise(resolve => setTimeout(resolve, 40))
  }
}
// Synthetic test input does not have a browser pointer capture; use dispatched events.
function clickGame(x, y) {
  const { scenes } = window.ofb
  const t = { identifier: 99, clientX: scenes.offsetX + x * scenes.scale, clientY: scenes.offsetY + y * scenes.scale }
  emit('touchStart', { touches: [t] }); emit('touchEnd', { changedTouches: [t] })
}
window.runSmoke = async () => {
  clearInterval(depthTimer)
  await waitFor(() => ofb.ready, '资源加载')
  ofb.scenes.showScene('main')
  clickGame(320, 610)
  if (ofb.scenes.currentSceneName !== 'level') throw Error('开始按钮')
  if (ofb.scenes.currentScene.page !== 1) clickGame(60, 160)
  clickGame(90, 280)
  const scene = ofb.scenes.scenes.game
  for (const [col, row] of [[2,8],[2,7],[2,3],[2,2],[2,4],[3,5]]) {
    const before = scene.tutorialState, p = scene.gridToScreen(col, row)
    clickGame(p.x + 38, p.y + 35)
    await waitFor(() => scene.tutorialState !== before && !scene.heroMoving && !scene.anims.length, '教程 ' + before)
  }
  if (scene.boxProp !== 0 || !scene.getBarrierAt(4, 3)) throw Error('樱桃自动补箱')
  const board = scene.grid, score = scene.score
  clickGame(320, 50)
  if (ofb.scenes.currentSceneName !== 'setting') throw Error('暂停')
  clickGame(320, 240)
  if (scene.grid !== board || scene.score !== score) throw Error('暂停丢失进度')
  for (const [col, row] of [[4,4],[4,3]]) {
    const before = scene.tutorialState, p = scene.gridToScreen(col, row)
    clickGame(p.x + 38, p.y + 35)
    await waitFor(() => scene.tutorialState !== before && !scene.heroMoving && !scene.anims.length, '教程最后两步')
  }
  await waitFor(() => scene.state === 'win', '通关')
  if (scene.monsters.length !== 0) throw Error('通关仍有怪物')
  const finalScore = scene.score
  clickGame(520, 710)
  if (scene.levelNum !== 2 || scene.state !== 'playing') throw Error('下一关')
  const report = { result: 'PASS', tutorial: 'win', score: finalScore, pause: 'preserved', nextLevel: 2, canvas: [ofb.canvas.width, ofb.canvas.height] }
  clickGame(320, 50)
  window.acceptanceReport = report
  return report
}

window.showDepthFixture = () => {
  clearInterval(depthTimer)
  ofb.scenes.showScene('game', { level: 1 })
  const s = ofb.scenes.currentScene
  s.state = 'depth-preview'; s.handVisible = false; s.monsters = []; s.props = []; s.barriers = []
  s.heroPath = []; s.anims = []
  const add = (col, row, type) => { const p = s.gridToScreen(col, row); const b = { col, row, type, animX: p.x, animY: p.y }; s.barriers.push(b); return b }
  add(3, 4, 5); add(6, 4, 5); const b = add(6, 3, 1)
  s.hero.col = 3; s.hero.row = 3; s.updateHeroAnim()
  const start = performance.now()
  ofb.scenes.render()
  depthTimer = setInterval(() => {
    const t = (performance.now() - start) / 1000
    const row = 4 + Math.sin(t * Math.PI / 4) * 1.1
    s.hero.animY = s.gridToScreen(3, row).y
    b.animY = s.gridToScreen(6, 8 - row).y
    window.depthReport = s.getDrawList().map(x => ({ kind: x.kind, type: x.entity.type, z: Math.round(x.z) }))
    ofb.scenes.render()
  }, 30)
}
