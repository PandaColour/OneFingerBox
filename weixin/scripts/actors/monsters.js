const { p, line, oval, g, move, rotate, mirror, pair, glint } = require('./ink')

const dark = '#281934'
const cool = '#15234a'
const beat = [0, 1, 0, -1]
const step = [1, 0, -1, 0]

function glowEye(x, y, color) {
  return move(x, y, oval(0, 0, 7.2, 10.2, color, dark, 2.1) +
    oval(-1, -3.2, 3.2, 4.2, '#fff'))
}

// A six-footed seed beetle. The leaves rock opposite the shell as it scuttles.
function beetle(frame) {
  const roll = beat[frame]
  const walk = step[frame]
  const shell = p('M16 84 C5 50 24 26 57 25 C95 23 117 53 104 84Z', 'leaf', dark, 3.8) +
    p('M15 68 Q24 40 61 40 Q97 40 104 70 L100 88 L17 86Z', 'jade') +
    line('M60 26 Q56 41 60 54', '#196a42', 3) +
    pair(oval(31, 49, 7, 6, '#ffdd39', '#166440', 2.4) +
      oval(30, 47, 3, 2, '#fffbc0') + oval(22, 60, 3, 3, '#166440')) +
    rotate(-24, 44, 34, oval(44, 34, 9, 3.1, '#ffffc2')) + oval(33, 39, 2.6, 2.5, '#fff')
  const sprout = rotate(-roll * 8, 60, 27,
    p('M62 29 Q25 30 29 9 Q51 5 62 24 Q73 1 92 9 Q91 30 62 29Z', 'leaf', dark, 3.1) +
    line('M39 16 Q52 20 61 28 Q68 20 82 15', '#299c40', 2.3) +
    oval(42, 13, 4, 1.8, '#ffffde'))
  const feet = [0, 1, 2].map((i) => {
    const leg = p('M30 81 Q13 76 8 85 Q3 95 16 96 Q28 96 34 91Z', 'plum', dark) +
      oval(14, 86, 3.5, 2.5, '#a8bbd0')
    const lift = (i === 1 ? -walk : walk) * 3
    return move(6 * i * i, 10 * i - 3 - lift, leg) + mirror(move(6 * i * i, 10 * i - 3 + lift, leg))
  }).join('')
  const face = p('M17 82 Q17 48 60 48 Q103 48 103 82 Q103 103 60 105 Q17 103 17 82Z', 'plum', dark, 3.7) +
    p('M19 79 Q25 92 60 92 Q95 92 101 79 Q100 103 60 103 Q20 103 19 79Z', '#161733') +
    p('M17 74 Q20 47 60 46 Q100 47 103 74 Q91 60 72 63 L60 74 L48 63 Q29 60 17 74Z', 'jade', dark, 3.1) +
    p('M29 56 Q60 40 91 56 Q65 49 60 64 Q55 49 29 56Z', '#bafa6b') +
    pair(glowEye(39, 80, 'leaf') +
      line('M30 65 L48 69', dark, 3.6) +
      oval(27, 88, 4.5, 2.6, '#fe946d') +
      p('M45 92 L48 101 L55 94Z', 'fur', dark, 2.4)) +
    line('M50 90 Q60 97 70 90', '#ff9972', 2.3)
  const antenna = line('M37 57 Q36 36 15 44', dark, 4) +
    oval(14, 44, 8, 7, 'sun', dark, 3) + oval(12, 42, 3, 2, '#fff')
  return move(0, -1, feet) + move(0, -Math.abs(roll) * 0.5,
    rotate(roll * 3, 60, 72, shell + sprout + face +
      pair(rotate(walk * 11, 37, 57, antenna))))
}

function flame() {
  return p('M34 53 Q18 38 39 15 Q37 29 48 28 Q46 14 65 5 Q64 18 75 22 Q76 15 85 13 Q81 24 90 32 Q98 43 84 58Z', 'fire', dark) +
    p('M42 46 Q34 38 37 30 Q44 37 53 33 Q51 21 60 16 Q60 28 77 33 L82 27 Q89 43 78 49Z', 'sun') +
    p('M51 43 Q62 40 61 29 Q76 37 69 45Z', '#fffeae')
}

function hothead(frame) {
  const roll = beat[frame]
  const walk = step[frame]
  const horn = p('M29 61 Q10 52 17 22 Q28 38 45 39Z', 'sun', dark) +
    p('M19 31 Q20 46 32 50 L39 41 Q26 40 19 31Z', '#fff184') +
    line('M21 45 Q29 40 31 37', '#d67a14', 2.6)
  const leg = p('M30 95 Q19 113 27 115 L48 115 Q55 115 51 97Z', 'plum', dark) +
    line('M33 108 L30 114 M41 109 L39 114', '#f48e60', 2.6)
  const fist = p('M28 78 Q11 76 9 89 Q3 104 18 104 Q32 105 35 96Z', 'fire', dark) +
    line('M11 89 L14 94 M17 86 L21 92', '#ffab70', 2.8)
  const body = p('M23 72 C23 46 41 38 60 38 C79 38 97 46 97 72 Q102 110 60 110 Q18 110 23 72Z', 'fire', dark, 3.9) +
    p('M24 78 Q34 94 60 88 Q86 94 96 78 Q96 107 60 108 Q24 107 24 78Z', '#c51a39') +
    pair(p('M26 63 Q25 47 47 43 Q34 49 33 59Z', '#ff8964') +
      oval(35, 52, 3.6, 2.2, '#ffd790') +
      p('M25 75 L38 79 L24 82Z M27 84 L36 86 L27 89Z', '#99203c') +
      p('M31 61 Q56 60 55 76 Q34 85 31 61Z', 'sun', dark, 2.7) +
      oval(47, 69, 4.3, 6.1, dark) + oval(46, 67, 1.7, 1.9, '#fff') +
      p('M58 69 Q45 66 33 62 L26 51 L38 55 L36 50 Q49 51 58 69Z', 'fur', dark, 2.8)) +
    p('M40 87 Q47 81 60 82 Q73 81 80 87 Q77 101 60 101 Q43 101 40 87Z', '#54132f', dark, 2.7) +
    p('M48 95 Q60 86 72 95 Q61 104 48 95Z', '#ff6370') +
    pair(p('M43 86 L53 84 L48 93Z', 'fur', dark, 1.8) + oval(56, 78, 2.2, 1.6, '#871333'))
  return move(0, walk > 0 ? -6 : 0, leg) + mirror(move(0, walk < 0 ? -6 : 0, leg)) +
    move(0, -Math.abs(roll),
      rotate(roll * 4, 60, 80,
        rotate(walk * 7, 60, 45, flame()) + pair(horn) + body) +
      rotate(walk * 12, 24, 80, fist) + mirror(rotate(-walk * 12, 24, 80, fist)))
}

function bat(frame) {
  const flap = beat[frame]
  const lift = [0, 5, 10, 4][frame]
  const wing = p('M41 67 Q33 40 6 38 Q13 50 4 72 Q21 63 23 85 Q33 76 41 84Z', 'lilac', dark, 3.7) +
    p('M36 72 Q31 53 14 47 Q16 56 11 65 Q22 62 26 78 Q32 73 36 77Z', 'orchid', '#70248e', 2.1) +
    line('M16 49 Q26 56 28 69', '#9c207c', 2.4)
  const ear = p('M32 65 Q15 52 24 16 Q46 28 50 48Z', 'lilac', dark) +
    p('M32 52 Q25 43 28 28 Q39 36 41 46Z', 'orchid', '#722187', 2.6)
  const feet = p('M44 93 Q35 98 42 107 Q47 109 51 105 Q58 99 54 93Z', 'plum', dark) +
    line('M45 103 L46 106 M50 102 L51 104', '#fee7b0', 2.3)
  const head = p('M60 38 C97 37 103 80 86 92 Q77 101 60 101 Q43 101 34 92 C17 80 23 37 60 38Z', 'lilac', dark, 3.9) +
    p('M30 69 Q35 91 60 91 Q85 91 90 69 Q95 98 60 99 Q25 98 30 69Z', '#432272') +
    p('M31 70 C31 53 51 53 60 68 C69 53 89 53 89 70 Q89 91 60 93 Q31 91 31 70Z', 'plum', dark, 2.2) +
    p('M42 47 Q49 42 56 42 L60 38 L69 41 Q74 40 80 47 Q65 43 60 53 Q51 43 42 47Z', '#f3bdff') +
    p('M55 53 L60 46 L65 53 L60 61Z', 'orchid', '#70248e', 1.8) +
    pair(glowEye(44, 70, 'sun') + oval(37, 80, 4.7, 2.1, '#ff7d9c')) +
    p('M47 81 Q60 85 73 81 Q71 97 60 97 Q49 97 47 81Z', '#681944', dark, 2.1) +
    oval(60, 92, 6, 3, '#fc5d87') +
    pair(p('M48 82 L56 83 L52 92Z', '#fff', dark, 1.5)) +
    p('M55 75 Q60 72 65 75 Q60 84 55 75Z', 'orchid', dark, 1.9)
  return move(0, 1 - lift,
    pair(flap < 0
      ? g('translate(10 0) scale(0.75 1)', rotate(-42, 39, 71, wing))
      : rotate(flap * 28, 39, 71, wing)) +
    pair(rotate(flap * 10, 50, 94, feet)) +
    rotate(step[frame] * 3, 60, 65, pair(ear) + head))
}


// A running wolf with a ruff of frozen shards. Its hind plume lags the stride.
function wolf(frame) {
  const stride = step[frame]
  const leap = beat[frame]
  const tail = p('M76 98 Q113 96 111 58 L98 68 L99 55 Q84 57 72 85Z', 'blue', cool) +
    p('M89 80 L98 58 L96 72 L109 63 Q106 87 95 87 L98 77Z', 'snow')
  const paw = p('M36 88 L55 95 L51 110 Q47 117 32 114 Q20 114 27 105Z', 'ice', cool) +
    p('M28 105 Q36 100 47 107 L50 105 L49 111 Q45 115 32 112 Q24 112 28 105Z', 'snow') +
    line('M33 108 L31 113 M40 109 L39 113', '#338cbc', 1.8)
  const ear = p('M23 57 Q15 39 18 12 L34 27 L35 20 L49 40Z', 'ice', cool, 3.9) +
    p('M26 46 L23 25 L38 41Z', 'blue', '#2c5c98', 2) +
    p('M21 18 L21 31 L27 25Z', '#fff')
  const ruff = p('M29 77 L19 101 L37 97 L35 106 L51 101 L60 111 L69 101 L85 106 L83 97 L101 101 L91 77Z', 'blue', cool) +
    p('M32 83 L28 95 L43 90 L40 100 L52 95 L60 105 L68 95 L80 100 L77 90 L92 95 L88 83Z', 'snow')
  const head = p('M23 57 Q28 32 60 31 Q92 32 97 57 L111 49 L104 68 L113 69 L96 82 L101 87 L71 95 L60 102 L49 95 L19 87 L24 82 L7 69 L16 68 L9 49Z', 'ice', cool, 3.8) +
    pair(p('M23 58 Q27 44 41 39 L29 60Z', '#8afffc') +
      p('M60 80 L52 69 L36 50 L34 59 L22 50 Q21 73 42 79Z', 'blue', '#264784', 2) +
      p('M29 58 L52 70 Q41 81 29 58Z', '#fffbc4', cool, 2.8) +
      oval(43, 70, 3.1, 4.4, cool) + oval(42, 68, 1.4, 1.4, '#fff') +
      p('M22 70 L32 75 L15 72 L25 79 L42 78 L52 72 L59 58 L60 88 L23 86 L32 82Z', 'snow')) +
    p('M40 38 L41 25 L49 29 L60 8 L70 29 L82 23 L79 39 L60 57Z', 'blue', cool, 3) +
    p('M60 12 L67 33 L60 50 L53 32Z', 'ice') +
    p('M60 12 L60 43 L54 31Z M45 30 L54 45 L45 38Z M68 40 L78 28 L76 36Z', '#fff') +
    p('M43 83 L53 70 L60 58 L67 70 L77 83 Q77 95 60 98 Q43 95 43 83Z', 'snow') +
    p('M45 84 Q60 91 75 84 Q73 97 60 97 Q47 97 45 84Z', '#ba3859', cool, 2.4) +
    pair(p('M47 86 L54 87 L51 93Z', '#fff', cool, 1.6)) +
    p('M52 78 Q60 74 68 78 Q68 82 60 85 Q52 82 52 78Z', cool) +
    oval(58, 78.5, 3.1, 1.2, '#b4f6ff') + glint(62, 31, 6)
  return rotate(6 * leap, 76, 98, tail) + move(0, -Math.abs(leap) * 2,
    ruff + move(stride * 4, stride > 0 ? -7 : 0, paw) +
      mirror(move(-stride * 4, stride < 0 ? -7 : 0, paw)) +
      rotate(stride * 3, 60, 72, head))
}

function bee(frame) {
  const flap = beat[frame]
  const wing = p('M40 63 C4 66 -1 24 18 24 Q38 21 40 63Z', 'snow', cool, 3.5) +
    p('M34 54 C8 45 14 25 21 28 Q28 27 34 54Z', '#ffffff') +
    line('M34 57 L16 38', '#85dbea', 2) +
    p('M37 60 C11 49 -1 63 9 74 Q23 84 37 60Z', 'snow', cool, 2.8)
  const body = p('M32 78 Q33 105 60 109 Q87 105 88 78Z', 'sun', dark, 3.4) +
    p('M38 92 Q61 102 82 92 L77 101 Q60 109 43 101Z', dark) +
    p('M53 107 L60 116 L67 107Z', 'rose', dark, 2.2) +
    pair(oval(32, 90, 8, 9, 'plum', dark, 3) + oval(30, 87, 3, 2, '#9181a4'))
  const feeler = line('M45 38 Q48 21 34 17', dark, 4) +
    oval(33, 16, 7, 7, 'plum', dark, 2.6) + oval(31, 14, 2.6, 2.7, '#fff')
  const head = p('M22 63 Q23 29 60 29 Q97 29 98 63 Q101 91 60 91 Q19 91 22 63Z', 'sun', dark, 3.9) +
    p('M24 64 Q30 82 60 82 Q90 82 96 64 Q98 90 60 89 Q22 90 24 64Z', '#ef8511') +
    pair(p('M35 39 Q40 34 50 32 L45 49 L35 52Z', 'plum') +
      p('M24 54 L31 46 L29 63 L22 67Z', 'plum') +
      p('M24 57 Q36 43 56 49 L60 60 L56 70 Q27 79 24 57Z', 'plum', dark, 2.1) +
      glowEye(43, 60, 'ice') +
      p('M32 54 Q35 48 51 48 L54 54 Q37 49 32 54Z', '#736792') +
      oval(34, 74, 6, 3, '#ff6953')) +
    p('M51 73 Q60 77 69 73 Q65 84 60 84 Q55 84 51 73Z', '#e94238', dark, 2.2) +
    p('M50 48 L60 35 L70 48 L60 61Z', 'sun', '#96431b', 1.9) +
    glint(60, 45, 7)
  return move(0, -[2, 4, 3, 1][frame],
    pair(rotate(flap > 0 ? 23 : (flap * 10), 39, 58, wing)) +
    rotate(step[frame] * 5, 60, 62, body + pair(rotate(flap * 7, 45, 38, feeler)) + head))
}

function shadow(frame) {
  const drift = beat[frame]
  const wisp = p('M20 76 C-4 71 22 55 8 46 C32 57 10 65 20 76Z', 'lagoon', cool, 2.6) +
    p('M15 71 Q12 66 17 61Z', '#fff')
  const cloak = p('M37 69 Q26 100 11 96 Q15 114 44 107 Q52 106 46 115 Q77 117 82 105 Q99 112 107 98 Q92 98 82 70Z', 'plum', cool, 3.8) +
    p('M33 94 Q31 101 22 102 Q28 105 43 100 L63 93 L52 106 L67 102 L63 110 Q78 107 81 96 Q89 104 97 103 Q85 96 83 85Z', '#746ca9') +
    p('M43 83 L60 103 L77 83Z', 'scarf', cool, 2.5) +
    p('M52 88 L60 99 L68 88Z', 'sun', cool, 1.7)
  const hood = p('M25 77 Q12 50 34 29 Q49 14 83 10 Q74 22 94 36 Q107 51 95 80 Q87 90 60 91 Q34 91 25 77Z', 'night', cool, 3.9) +
    p('M25 49 Q27 23 78 13 Q56 21 53 30 Q29 38 25 49Z', '#9d94d8') +
    p('M57 23 L72 16 L62 27 L86 30 L88 36 L56 34Z', '#25233d') +
    p('M24 41 Q55 15 97 38 L100 52 Q56 40 21 56Z', 'scarf', cool, 3) +
    p('M27 41 Q52 25 88 37 Q55 32 26 47Z', '#ff8b59') +
    p('M30 71 Q31 41 60 44 Q89 41 90 71 Q90 86 60 87 Q30 86 30 71Z', '#10132a', cool) +
    pair(p('M59 46 L44 38 L45 48 L25 46 Q23 76 44 82 L51 76 L60 87 L63 58Z', 'snow', cool, 3.3) +
      p('M32 54 L55 63 Q45 81 32 54Z', 'lagoon', cool, 2.6) +
      line('M38 60 L49 65', '#cffffd', 2) +
      p('M34 69 L44 73 L40 75Z', '#d72044')) +
    p('M53 60 L60 56 L67 60 L60 86Z', 'snow') +
    p('M53 47 L60 34 L67 47 L60 57Z', 'rose', cool, 2.5) +
    glint(59, 45, 4.8)
  const ribbon = p('M83 48 Q103 24 114 30 L107 39 L115 45 Q99 41 92 54Z', 'scarf', cool, 3)
  return move(0, -[3, 4, 3, 0][frame],
    move(0, drift * 7, wisp) + mirror(move(0, -drift * 7, wisp)) +
    rotate(step[frame] * 4, 60, 86, cloak) +
    rotate(drift * 8, 86, 44, ribbon) + rotate(-drift * 3, 60, 72, hood))
}

module.exports = { monsters: [beetle, hothead, bat, wolf, bee, shadow] }
