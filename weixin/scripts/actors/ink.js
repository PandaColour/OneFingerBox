// Shared palette and SVG drawing primitives. All coordinates are in a 120-unit square.
const gradients = {
  fur: ['#fffef1', '#fff5df', '#e7bfa7'],
  gold: ['#fff68a', '#ffcc24', '#ee7912'],
  scarf: ['#ff7851', '#fa3030', '#b71433'],
  boot: ['#d17b3a', '#a54a22', '#65252b'],
  hide: ['#ffc04c', '#ed8728', '#aa4425'],
  lagoon: ['#72fbe5', '#0abdc0', '#206482'],
  eye: ['#351b2b', '#351b2b', '#b76122'],
  leaf: ['#effe66', '#95dc25', '#159440'],
  jade: ['#7ff760', '#13bd5b', '#05735d'],
  plum: ['#70618f', '#43375e', '#251c3f'],
  sun: ['#fff9b1', '#ffcb32', '#f46817'],
  fire: ['#ff9260', '#ff4032', '#b71342'],
  lilac: ['#deb5ff', '#a15cfa', '#602cbd'],
  orchid: ['#ffa3de', '#f350af', '#9d2585'],
  ice: ['#c6fffd', '#48e4fa', '#137eca'],
  blue: ['#61dcff', '#3187fc', '#2b3cbc'],
  snow: ['#ffffff', '#dbfff9', '#76d9fe'],
  night: ['#7782ba', '#3e446b', '#22223d'],
  rose: ['#ffabac', '#ff314f', '#be103c'],
}
const defs = '<defs>' + Object.entries(gradients).map(([name, stops]) =>
  `<linearGradient id="${name}" x1="40%" x2="60%" y1="0%" y2="100%">` +
  stops.map((color, i) => `<stop offset="${[0, 51, 100][i]}%" stop-color="${color}"/>`).join('') +
  '</linearGradient>').join('') + '</defs>'

const ink = '#3a202a'
function paint(fill, stroke, width) {
  const color = gradients[fill] ? 'url(#' + fill + ')' : fill
  return `fill="${color}"` + (stroke ? ` stroke="${stroke}" stroke-width="${width}"` : '')
}
function p(d, fill, stroke, width = 3.5) {
  return `<path d="${d}" ${paint(fill, stroke, width)}/>`
}
function line(d, stroke, width = 2.5) { return p(d, 'none', stroke, width) }
function oval(x, y, rx, ry, fill, stroke, width = 3.5) {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint(fill, stroke, width)}/>`
}
function g(transform, content) { return `<g transform="${transform}">${content}</g>` }
function move(x, y, content) { return g(`translate(${x} ${y})`, content) }
function rotate(angle, x, y, content) { return g(`rotate(${angle} ${x} ${y})`, content) }
function mirror(content) { return g('translate(120 0) scale(-1 1)', content) }
function pair(content) { return content + mirror(content) }
function glint(x, y, size, fill = '#ffffff') {
  return g(`translate(${x} ${y}) scale(${size / 10})`,
    p('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10', fill))
}
module.exports = { defs, ink, p, line, oval, g, move, rotate, mirror, pair, glint }
