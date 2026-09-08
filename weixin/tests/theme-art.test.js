const { test } = require('node:test')
const assert = require('node:assert/strict')
const { themeForLevel } = require('../js/themes')

test('four themes continue the same two-level cycle through endless, without resetting', () => {
  const cycle = ['normal', 'garden', 'ice', 'hell']
  for (let level = 1; level <= 80; level++) assert.equal(themeForLevel(level).id, cycle[Math.floor((level - 1) / 2) % 4], 'level ' + level)
  assert.deepEqual([29,30,31,32,33,34,35,36,37,38,39,40].map(n => themeForLevel(n).id), ['ice','ice','hell','hell','normal','normal','garden','garden','ice','ice','hell','hell'])
})

test('chroma extraction removes production backdrop but preserves white, black and pink artwork', () => {
  const { extractThemeObjects } = require('../js/theme-art')
  const width = 8, height = 8, data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < data.length; i += 4) data.set([255,0,255,255], i)
  const colors = [[255,255,255,255],[0,0,0,255],[250,150,170,255],[40,100,200,128]]
  for (const [i, [x,y]] of [[1,1],[5,1],[1,5],[5,5]].entries()) data.set(colors[i], (y * width + x) * 4)
  const rects = extractThemeObjects({ width, height, data })
  assert.deepEqual(rects, { box: [1,1,1,1], stone: [5,1,1,1], tree_big: [1,5,1,1], tree_small: [5,5,1,1] })
  assert.equal(data[3], 0)
  for (const [i,[x,y]] of [[1,1],[5,1],[1,5],[5,5]].entries()) assert.deepEqual([...data.slice((y*width+x)*4,(y*width+x)*4+4)], colors[i])
})

test('empty or invalid sprite cells fail loading instead of silently creating invisible obstacles', () => {
  const { extractThemeObjects } = require('../js/theme-art')
  assert.throws(() => extractThemeObjects({ width: 8, height: 8, data: new Uint8ClampedArray(256) }), /empty.*box/)
  assert.throws(() => extractThemeObjects({ width: 7, height: 8, data: new Uint8ClampedArray(224) }), /dimensions/)
})
