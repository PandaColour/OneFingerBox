// Eight columns. Four poses per character, then four extra blinks and four items.
// Source artwork and the atlas packer live in scripts/actors.
const ACTOR_SIZE = 192
const ACTOR_KEYS = [
  'hero_down', 'hero_up', 'hero_right', 'hero_left',
  'monster_6', 'monster_7', 'monster_8', 'monster_9', 'monster_10', 'monster_11',
  'prop_1', 'prop_2', 'prop_3', 'prop_4',
]
const WALK = [1, 0, 2, 0]
const MONSTER_FRAME_MS = [165, 136, 95, 112, 75, 173]

function drawActor(ctx, atlasImage, key, centerX, feetY, width, elapsedMs = 0, moving = false, attacking = false) {
  const actor = ACTOR_KEYS.indexOf(key)
  if (!atlasImage || actor < 0) return false
  let frame = actor * 4
  let height = width
  if (actor < 4) {
    if (attacking) frame += 3
    else if (moving) frame += WALK[Math.floor(elapsedMs / 102) & 3]
    else {
      if (elapsedMs % 3270 >= 3130) frame = 40 + actor
      height *= 1 + 0.012 * Math.sin(elapsedMs / 240)
    }
  } else if (actor < 10) {
    const duration = MONSTER_FRAME_MS[actor - 4] * (moving ? 1 : 1.35)
    frame += Math.floor(elapsedMs / duration) & 3
  } else {
    frame = 44 + actor - 10
  }
  // Coordinates in the source art are 0..120. The final 2 units are edge padding.
  ctx.drawImage(atlasImage, (frame % 8) * ACTOR_SIZE, Math.floor(frame / 8) * ACTOR_SIZE,
    ACTOR_SIZE, ACTOR_SIZE, centerX - width / 2, feetY - height * (118 / 120), width, height)
  return true
}

module.exports = { drawActor, ACTOR_KEYS, ACTOR_SIZE }
