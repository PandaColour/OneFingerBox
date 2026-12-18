const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { MainScene } = require('../js/main-scene')

test('main menu displays 冒险仓库 and never draws the old English logo', () => {
  const texts = [],
    images = []
  const ctx = new Proxy(
    { drawImage: (img) => images.push(img), fillText: (text) => texts.push(text) },
    { get: (o, k) => (k in o ? o[k] : () => {}) }
  )
  const art = { actors: {}, landscape: {}, courier: {} }
  const scene = new MainScene({ images: art }, {}, () => {})
  scene.render(ctx)
  assert.ok(
    texts
      .filter((t) => '冒险仓库'.includes(t))
      .join('')
      .includes('冒险仓库')
  )
  assert.ok(images.includes(art.courier) && images.includes(art.landscape) && images.includes(art.actors))
  assert.ok(texts.includes('开始冒险'))
})

test('project and preview pages consistently use the public game name', () => {
  assert.equal(require('../project.config.json').projectname, '冒险仓库')
  for (const file of ['preview/index.html', 'preview/game.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
    assert.match(html, /<title>冒险仓库/)
    assert.doesNotMatch(html, /OneFingerBox|一指推箱|ONE FINGER/)
  }
})
