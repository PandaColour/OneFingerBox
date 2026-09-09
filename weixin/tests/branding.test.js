const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { MainScene } = require('../js/main-scene')

test('main menu displays 冒险仓库 and never draws the old English logo', () => {
  const texts = [], frames = []
  const ctx = new Proxy({ fillText: text => texts.push(text) }, { get: (o, k) => k in o ? o[k] : () => {} })
  const scene = new MainScene({ images: {}, drawFrame0: (ctx, name) => frames.push(name), drawFrame1() {} }, {}, () => {})
  scene.render(ctx)
  assert.ok(texts.includes('冒险仓库'))
  assert.equal(frames.includes('main_logo'), false)
  assert.ok(frames.includes('main_startnormal'), 'keep icon-only start button')
})

test('project and preview pages consistently use the public game name', () => {
  assert.equal(require('../project.config.json').projectname, '冒险仓库')
  for (const file of ['preview/index.html', 'preview/game.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
    assert.match(html, /<title>冒险仓库/)
    assert.doesNotMatch(html, /OneFingerBox|一指推箱|ONE FINGER/)
  }
})
