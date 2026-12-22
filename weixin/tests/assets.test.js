const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { root, checkPackage, runtimeFiles } = require('../scripts/check-package')
const config = require('../js/config')
const { THEMES } = require('../js/themes')
const resources = path.resolve(__dirname, '../../Resources')

test('runtime package contains exactly the declared art and audio within 4 MiB', () => {
  const declared = [...Object.values(config.IMAGE_FILES), ...Object.values(config.AUDIO_FILES)]
  const packed = runtimeFiles().filter(name => name.startsWith('assets/'))
  assert.deepEqual(packed.sort(), declared.sort())
  assert.ok(checkPackage().bytes <= 4 * 1024 * 1024)
})

// Jump between JPEG segments until the baseline or progressive frame header.
// Dimensions must match the source rectangles used when extending the scenery.
function jpegSize(data) {
  assert.equal(data.readUInt16BE(0), 0xffd8)
  assert.equal(data.readUInt16BE(data.length - 2), 0xffd9)
  for (let i = 2; i < data.length - 4; i += 2 + data.readUInt16BE(i + 2)) {
    const marker = data.readUInt16BE(i)
    if (marker === 0xffc0 || marker === 0xffc2) return [data.readUInt16BE(i + 7), data.readUInt16BE(i + 5)]
    if (marker === 0xffda) break
  }
  assert.fail('Missing JPEG frame header')
}

test('courier avatar has a lightweight square runtime image and an opaque upload PNG', () => {
  const icon = fs.readFileSync(path.join(root, config.IMAGE_FILES.avatar))
  assert.deepEqual(jpegSize(icon), [384, 384])
  const png = fs.readFileSync(path.join(root, '../docs/art/journey/avatar.png'))
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [512, 512])
  assert.equal(png[25], 2, 'RGB without alpha, safe to crop in the uploader')
})

test('menu and four theme panoramas are distinct and sized for the scenery renderer', () => {
  const hashes = new Set()
  for (const key of ['depot', ...Object.keys(THEMES)]) {
    const file = config.IMAGE_FILES[key]
    const data = fs.readFileSync(path.join(root, file))
    assert.deepEqual(jpegSize(data), key === 'depot' ? [941, 1672] : [1280, 1320], file)
    hashes.add(createHash('sha256').update(data).digest('hex'))
  }
  assert.equal(hashes.size, 5)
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

test('audio matches the original data except the invalid trailing bytes of three MP3s', () => {
  for (const file of Object.values(config.AUDIO_FILES)) {
    const name=path.basename(file)
    const original=fs.readFileSync(path.join(resources,name))
    // The original trailing metadata causes decoding errors on strict decoders.
    const trim = { 'win.mp3':7, 'lose.mp3':7, 'push.mp3':135 }[name] || 0
    assert.deepEqual(fs.readFileSync(path.join(root,file)),original.subarray(0,original.length-trim),file)
  }
})
