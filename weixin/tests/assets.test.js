const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const config = require('../js/config')
const resources = path.resolve(__dirname, '../../Resources')
const { THEME_IMAGE_FILES } = require('../js/themes')

test('all six theme assets are distinct PNGs within the package budget', () => {
  const { createHash } = require('node:crypto')
  const hashes = new Set()
  let total = 0
  for (const file of Object.values(THEME_IMAGE_FILES)) {
    const data = fs.readFileSync(path.resolve(__dirname, '..', file))
    assert.ok(file.endsWith('.png'), 'pixel art must not use lossy JPEG: ' + file)
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file)
    hashes.add(createHash('sha256').update(data).digest('hex')); total += data.length
  }
  assert.equal(hashes.size, 6)
  assert.ok(total < 2 * 1024 * 1024)
})

test('all 30 levels match the C++ XML exactly, including monster queues', () => {
  const xml = fs.readFileSync(path.join(resources, 'ofboxxml.xml'), 'utf8')
  const levels = [...xml.matchAll(/<dic>([\s\S]*?)<\/dic>/g)]
  assert.equal(levels.length, config.LEVELS.length)
  const numbers = s => s.split(',').map(x => x.trim()).filter(Boolean).map(Number)
  for (const [i, entry] of levels.entries()) {
    const map = numbers(entry[1].match(/<title>([\s\S]*?)<\/title>/)[1])
    const monsters = numbers(entry[1].match(/<monster>([\s\S]*?)<\/monster>/)[1])
    assert.deepEqual(config.LEVELS[i].map.flat(), map, 'map ' + (i + 1))
    assert.deepEqual(config.LEVELS[i].monsters, monsters, 'monsters ' + (i + 1))
  }
})

test('sprite rectangles match original atlases and every runtime asset is byte-identical', () => {
  for (const index of [0, 1]) {
    const xml = fs.readFileSync(path.join(resources, `OneFingerBox${index}.xml`), 'utf8')
    for (const [name, frame] of Object.entries(config['FRAMES_' + index])) {
      const block = xml.split('<key>' + name + '.png</key>')[1]?.split('</dict>')[0]
      assert.ok(block, name)
      for (const [key, original] of [['x', 'x'], ['y', 'y'], ['w', 'width'], ['h', 'height']]) {
        const re = new RegExp('<key>' + original + '</key>\\s*<integer>(\\d+)</integer>')
        assert.equal(frame[key], Number(block.match(re)[1]), name + '.' + key)
      }
    }
  }
  for (const file of [...Object.values(config.IMAGE_FILES), ...Object.values(config.AUDIO_FILES)]) {
    assert.deepEqual(fs.readFileSync(path.resolve(__dirname, '..', file)), fs.readFileSync(path.join(resources, path.basename(file))), file)
  }
})
