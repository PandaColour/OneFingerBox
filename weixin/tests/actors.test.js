const { test } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const { drawActor, ACTOR_SIZE } = require('../js/actors')
const { IMAGE_FILES, MONSTER, PROP } = require('../js/config')

function frame(key, time, moving, pushing) {
  const image = {}
  let cell
  const ctx = {
    drawImage(source, sx, sy, w, h, x, y, width, height) {
      assert.equal(source, image)
      assert.deepEqual([w, h], [ACTOR_SIZE, ACTOR_SIZE])
      assert.equal(x + width / 2, 202)
      assert.ok(Math.abs(y + height * 118 / 120 - 310) < 1e-6)
      cell = sy / h * 8 + sx / w
    },
  }
  assert.ok(drawActor(ctx, image, key, 202, 310, 77, time, moving, pushing))
  return cell
}

test('actor atlas, title and archived courier have the expected dimensions', () => {
  for (const [file, width, height] of [
    [IMAGE_FILES.actors, 8 * ACTOR_SIZE, 6 * ACTOR_SIZE],
    [IMAGE_FILES.wordmark, 1300, 510],
    ['../docs/art/journey/courier.png', 576, 576],
  ]) {
    const png = fs.readFileSync(path.resolve(__dirname, '..', file))
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height])
  }
})

test('four hero facings walk, idle and push without shifting their feet', () => {
  for (const [i, dir] of ['down', 'up', 'right', 'left'].entries()) {
    const key = 'hero_' + dir
    assert.equal(frame(key, 0), i * 4)
    assert.equal(frame(key, 3200), 40 + i)
    assert.deepEqual([0, 102, 204, 306].map(t => frame(key, t, true) - i * 4), [1, 0, 2, 0])
    assert.equal(frame(key, 3200, true, true), i * 4 + 3)
  }
})

test('each monster uses its own animation and each prop stays in its cell', () => {
  for (const id of Object.values(MONSTER)) {
    const frames = new Set()
    for (let t = 0; t < 1000; t += 50) frames.add(frame('monster_' + id, t, true))
    assert.deepEqual([...frames], [0, 1, 2, 3].map(i => 16 + (id - 6) * 4 + i))
  }
  const ids = [PROP.BOMB, PROP.CHERRY, PROP.REDHEART, PROP.SHOES]
  for (const t of [0, 500, 3200]) {
    assert.deepEqual(ids.map(id => frame('prop_' + id, t)), [44, 45, 46, 47])
  }
  assert.equal(drawActor({}, null, 'hero_right', 0, 0, 48), false)
  assert.equal(drawActor({}, {}, 'unknown', 0, 0, 48), false)
})
