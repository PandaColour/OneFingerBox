const { FRAMES_0, FRAMES_1 } = require('./config')
const control = (sheet, name, x, y, flip = false) => ({ sheet, name, x, y, flip })
const LEVEL_CONTROLS = {
  left: control(0, 'level_arrow_normal', 60, 160),
  right: control(0, 'level_arrow_normal', 580, 160, true),
  setting: control(1, 'setting_normal', 600, 830),
}
const SETTING_CONTROLS = {
  back: control(1, 'restart_normal', 320, 240),
  menu: control(0, 'menu_normal', 320, 360),
  music: control(0, 'music_open', 210, 600),
  sound: control(1, 'sound_open', 410, 600),
}
const RESULT_CONTROLS = {
  win: [control(1, 'restart_normal', 120, 710), control(0, 'menu_normal', 320, 710), control(0, 'next_normal', 520, 710)],
  lose: [control(0, 'menu_normal', 120, 710), control(1, 'restart_normal', 520, 710)],
}
function rect(c) {
  const f = (c.sheet ? FRAMES_1 : FRAMES_0)[c.name]
  return [c.x - f.w / 2, c.y - f.h / 2, f.w, f.h]
}
function contains(c, x, y) {
  const [left, top, w, h] = rect(c)
  return x >= left && x <= left + w && y >= top && y <= top + h
}
function drawControl(rm, ctx, c, frame = c.name) {
  const [x, y, w, h] = rect(c)
  if (c.flip) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.PI)
    rm[c.sheet ? 'drawFrame1' : 'drawFrame0'](ctx, frame, -w / 2, -h / 2, w, h)
    ctx.restore()
  } else rm[c.sheet ? 'drawFrame1' : 'drawFrame0'](ctx, frame, x, y, w, h)
}
module.exports = { LEVEL_CONTROLS, SETTING_CONTROLS, RESULT_CONTROLS, contains, drawControl }
