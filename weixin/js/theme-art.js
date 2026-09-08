// The production backdrop is solid magenta, never a painted transparency grid.
// Mutates only backdrop pixels; white snow, black outlines and pink flowers stay.
function extractThemeObjects({ width, height, data }) {
  if (width < 2 || height < 2 || width % 2 || height % 2 || data.length !== width * height * 4) throw Error('invalid theme sheet dimensions')
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    if (r > 120 && b > 100 && r - g > 60 && b - g > 60) data.fill(0, i, i + 4)
  }
  const rects = {}, cellW = width / 2, cellH = height / 2
  for (const [index, name] of ['box', 'stone', 'tree_big', 'tree_small'].entries()) {
    const left = index % 2 * cellW, top = Math.floor(index / 2) * cellH
    let x0 = left + cellW, y0 = top + cellH, x1 = -1, y1 = -1
    for (let y = top; y < top + cellH; y++) for (let x = left; x < left + cellW; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
    }
    if (x1 < 0) throw Error('empty theme sprite: ' + name)
    rects[name] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]
  }
  return rects
}
module.exports = { extractThemeObjects }
