const { ink, p, line, oval, g, move, rotate, mirror, pair, glint } = require('./ink')

function ear(back) {
  return p('M18 40 Q14 21 20 7 Q21 4 26 6 Q40 12 48 27 L42 39Z', 'fur', ink) +
    (back
      ? p('M19 28 Q23 18 38 19 L44 26 L26 34Z', '#e9b575') +
        p('M24 10 Q21 12 21 23 Q24 15 30 14Z', '#fff')
      : p('M23 32 Q20 23 24 13 Q36 19 40 29 L28 37Z', '#ff9a81', '#a74a3b', 2.1) +
        p('M24 28 Q27 20 34 25 L31 29 L36 29 L32 35Z', '#ffd1ab'))
}

function brooch() {
  return pair(
    p('M58 26 Q51 22 44 22 Q44 26 48 27 Q45 31 51 31 Q51 35 59 33Z', 'fur', '#8e491d', 2) +
    line('M49 27 L55 29', '#e6ad5f', 1.5)) +
    oval(60, 28, 8, 8, 'sun', '#823819', 2.2) +
    oval(60, 28, 5.2, 5.2, 'lagoon', ink, 1.5) + oval(59, 26, 2.2, 2, '#fff')
}

function eye(x, y, sx, blink, push) {
  if (blink) return move(x, y, line('M-5 1 Q0 -4 5 1', ink, 3.3))
  return g(`translate(${x} ${y}) scale(${sx} 1)`,
    oval(0, 0, 6, 9.4, 'eye', ink, 1.8) +
    oval(-1.7, -4, 2.9, 3, '#fff') + oval(2.2, 3.3, 1.6, 1.6, '#fff4ce') +
    (push ? line('M-7 -10 L5 -5', ink, 4.2) : ''))
}

function face(side, blink, push, wink) {
  const cheeks = side
    ? 'M49 63 Q45 45 70 40 C95 34 103 41 103 55 L108 58 L105 60 Q115 65 103 71 L106 73 Q89 83 72 80 Q51 80 41 68 L47 67 L42 62Z'
    : 'M25 60 Q23 39 48 40 Q59 43 72 40 Q97 39 95 60 L101 59 L96 66 L102 68 Q92 82 60 81 Q28 82 18 68 L24 66 L19 59Z'
  const blush = oval(32, 65, 6.3, 3.8, '#ffae91') +
    line('M30 64 L29 66 M34 64 L33 66', '#fc776c', 1.1)
  const whiskers = line('M28 65 L15 62 M28 69 L17 72', ink, 2.3)
  return p(cheeks, 'fur', '#813920', 2.5) +
    (side
      ? p('M51 58 Q57 38 92 44 L96 46 L98 44 Q99 45 101 47 Q95 37 70 41 Q51 44 51 58Z', '#ffd59b') +
        move(24, 0, blush) + move(28, 0, whiskers) +
        g('translate(100 65) scale(0.54 0.8) translate(-32 -65)', blush) +
        eye(68, 57, wink ? 1.12 : 1, blink, push) +
        (wink ? line('M90 57 Q95 50 99 57', ink, 3.4) : eye(94, 56, -0.75, blink, push))
      : p('M26 57 Q31 41 47 46 L45 43 Q52 48 61 48 L58 45 Q73 48 76 44 Q89 43 94 57 Q95 40 72 41 Q60 44 48 41 Q28 39 26 57Z', '#ffd59b') +
        pair(blush + whiskers + eye(42, 57, 1, blink, push))) +
    move(side ? 83 : 60, side ? 62 : 63,
      oval(-0.4, 3, 12, 7.8, '#fffdf1') +
      (wink ? p('M-7 4 Q0 21 7 4Z', '#9c2932', ink, 2) +
        p('M-4 8 Q0 6 4 8 Q0 15 -4 8Z', '#ff8371')
        : push ? oval(0, 6, 3.5, 4.1, '#aa3541', ink, 1.8)
        : p('M-4 4 Q0 16 4 4Z', '#fd7666', ink, 2)) +
      line('M-8 3 Q-5 8 0 2 Q5 8 8 3', ink, 2.3) +
      p('M-3 -1 Q0 -3 3 -1 Q2 1 0 2 Q-2 1 -3 -1', '#b74837', ink, 1.5))
}

function hood(side, back, blink, push, wink) {
  const helm = 'M17 66 C6 38 24 15 55 14 C84 12 102 26 105 48 C109 68 94 84 60 84 Q27 84 17 66Z'
  const hoodLight = p('M18 45 Q25 20 56 18 Q80 16 92 31 Q65 19 33 33Z', '#ffef74') +
    rotate(-29, 37, 26, oval(37, 26, 7, 2.8, '#fffccc')) + oval(28, 33, 2.2, 2.2, '#ffffcd')
  const shell = p(helm, 'gold', ink) +
    p('M17 58 Q29 78 58 74 Q99 74 104 46 Q108 84 59 82 Q19 81 17 58Z', '#df6712') + hoodLight
  const button = oval(30, 62, 8, 9, 'sun', '#a85218', 2) +
    oval(30, 62, 4, 4.5, 'boot', '#80361d', 1.4) + oval(29, 60, 1.5, 1.5, '#fff5b9')
  if (back) {
    return pair(ear(true)) + shell +
      line('M55 16 C42 25 43 48 48 66 M64 16 Q85 35 74 65', '#e3931c', 1.8) +
      line('M52 27 L51 30 M50 36 L50 39 M50 44 L50 47 M51 51 L52 55', '#fffc8b', 1.6) +
      p('M15 52 Q59 66 105 52 L104 61 Q59 77 17 61Z', 'hide', '#9b4719', 2.4) +
      p('M45 58 Q46 56 49 56 L71 56 Q75 56 75 60 L75 68 Q75 71 71 71 L49 71 Q45 71 45 68Z', 'sun', ink, 2) +
      line('M51 62 H69 V66 H51Z M58 64 H66', '#a34723', 2) +
      oval(32, 61, 2, 2, '#884024') + oval(39, 63, 2, 2, '#884024')
  }
  if (side) {
    return move(-6, 5, mirror(ear(false))) + move(3, 0, shell) +
      line('M53 17 C37 23 29 39 30 54', '#da811c', 2.3) +
      move(15, -1, ear(false)) +
      p('M22 56 L33 53 L37 76 L26 70Z', 'hide', '#974819', 2) + button +
      p('M48 57 Q46 33 75 32 Q97 31 107 43 L103 53 Q87 43 48 57Z', '#fdad16', '#a44b1f', 2.3) +
      face(true, blink, push, wink) +
      g('translate(81 28) scale(0.88 1) translate(-60 -28)', brooch())
  }
  return pair(ear(false)) + shell +
    p('M19 51 Q23 27 60 31 Q97 27 101 51 L95 62 L25 62Z', '#fda111', '#aa5418', 2.6) +
    face(false, blink, push) + brooch()
}

function backpack(side) {
  if (side) {
    return p('M41 73 C15 68 15 79 15 96 Q15 104 34 103 L45 99Z', 'hide', ink) +
      p('M17 82 L33 80 L33 93 Q34 99 20 99 Q17 99 17 96Z', 'boot', ink, 2.3) +
      p('M14 80 Q17 74 33 76 L35 86 Q25 92 15 88Z', 'sun', ink, 2.5) +
      oval(25, 87, 3, 3, '#ffec8d', ink, 1.6)
  }
  return p('M40 84 Q39 76 60 76 Q81 76 80 84 L83 100 Q84 110 60 109 Q36 110 37 100Z', 'hide', ink) +
    p('M36 87 Q36 80 41 79 Q60 74 79 79 Q84 80 84 87 L84 93 Q60 102 36 93Z', 'sun', '#8d421a', 2.7) +
    rotate(-7, 60, 90, p('M45 83 H75 V100 H45Z', 'fur', ink, 2.1) +
      line('M46 84 L60 94 L74 84', '#b25b38', 1.9) +
      p('M60 91 C54 86 51 94 60 97 C69 94 66 86 60 91Z', 'scarf', '#b5222f', 1.2))
}

function scarf(side, stride, push) {
  const cloth = p('M50 83 C33 68 24 85 5 68 L9 80 L4 85 C19 98 29 84 52 94Z', 'scarf', ink) +
    p('M9 84 Q15 88 29 85 Q17 92 9 84Z', '#ce1736') +
    line('M12 76 Q17 80 25 80', '#ffae82', 2.2)
  return rotate(push ? 18 : stride * 14, 48, 86, side ? move(0, -5, cloth) : cloth)
}

function boot(x, y, flip, angle) {
  const art = p('M-8 -15 L8 -15 L9 -9 Q18 -7 14 -1 Q12 2 -7 0 Q-10 0 -9 -6Z', 'boot', ink, 3.4) +
    line('M-6 -4 L12 -4', '#f8b03d', 2.6) +
    p('M-10 -16 H9 V-10 H-10Z', 'hide', ink, 2.2) + oval(8, -7, 2.8, 1.5, '#ffe9aa')
  return move(x, y, rotate(angle, 0, -6, flip ? g('scale(-1 1)', art) : art))
}

function paw(x, y, scale = 1, angle = 0) {
  return g(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`,
    p('M-7 3 Q-13 0 -10 -4 Q-9 -6 -6 -5 Q-5 -10 0 -9 Q5 -10 6 -6 Q10 -6 9 0 Q9 9 0 9 Q-6 9 -7 3Z', 'fur', ink, 3) +
    line('M-5 -5 V-2 M2 -7 V-4', '#ce9473', 1.7))
}

function pushPaw() {
  return paw(0, 0, 1.25) + oval(0, 2, 5.8, 4.5, '#fd8d82') +
    oval(-5, -4, 1.8, 2.5, '#ffb2a2') + oval(0, -5, 2, 2.4, '#ffb2a2') + oval(5, -4, 1.8, 2.5, '#ffb2a2')
}

function courier(direction, pose) {
  const side = direction === 'left' || direction === 'right'
  const back = direction === 'up'
  const stride = [0, 1, -1, 0, 0][pose]
  const pushing = pose === 3
  const bob = stride ? -2 : 0
  const lean = pushing ? (side ? 5 : back ? -4 : 4) : 0
  const tail = rotate(10 * stride, 45, 102,
    p('M49 101 Q31 105 28 92 C24 75 5 83 9 95 Q14 113 49 109Z', 'fur', ink) +
    line('M18 89 Q15 91 17 95', '#fff', 3.5))
  const leg = stride ? 6 : 0
  const boots = side
    ? boot(stride ? 57 + stride * 14 : 47, 114 - (stride < 0 ? leg : 0), false, -stride * 17) +
      boot(stride ? 56 - stride * 18 : 67, 114 - (stride > 0 ? leg : 0), false, stride * 17)
    : boot(46, 115 - (stride > 0 ? leg : 0), true, stride * 5) +
      boot(74, 115 - (stride < 0 ? leg : 0), false, stride * 5)
  let body = (back ? mirror(tail) : tail) + boots +
    move(0, bob,
      p('M42 74 Q35 87 36 101 Q60 110 84 101 Q85 89 78 74Z', 'lagoon', ink) +
      line('M39 98 Q60 103 81 98', '#fcdf57', 2.4) +
      p('M36 97 L69 78 L77 83 L42 104Z', 'boot', ink, 2.2) +
      (side ? backpack(true) : '') +
      (back ? '' : side ? scarf(true, stride, pushing) : mirror(scarf(false, stride, pushing))) +
      p('M33 72 Q59 67 87 72 L88 86 Q79 90 61 94 Q40 90 32 84Z', 'scarf', ink) +
      line('M38 81 Q59 88 81 81', '#ff9666', 2.6))
  if (back && pushing) {
    body += pair(p('M43 87 L18 52 L10 60 L29 97Z', 'lagoon', ink) + paw(15, 56, 1.05))
  } else if (!side && !pushing) {
    body += paw(33, 93 + bob + stride * 6, 0.92, -25) + paw(87, 93 + bob - stride * 6, 0.92, 25)
  }
  body += rotate(stride * 2.8 + (pushing && side ? 7 : back && pose === 4 ? -4 : 0), 60, 67,
    move(side ? lean : 0, bob + (side ? 0 : lean), hood(side, back, pose === 4, pushing)))
  if (back) {
    body += move(0, bob, scarf(false, pose === 4 ? 0.6 : stride, pushing) + backpack(false))
  } else if (side) {
    body += pushing
      ? p('M52 87 L102 77 L105 93 L60 102 Q49 102 52 87Z', 'lagoon', ink) +
        p('M83 81 L95 79 L98 96 L86 98Z', 'sun', ink, 2) + paw(104, 83, 1.2, 28) +
        glint(108, 64, 7) + glint(113, 74, 3)
      : move(stride * 11, bob,
        p('M44 84 Q51 79 62 88 L62 97 L44 97Z', 'lagoon', ink, 2.5) + paw(55, 95, 0.95, stride * 17))
  } else if (pushing) {
    body += pair(move(39, 94, pushPaw()))
  } else {
    body += oval(60, 89 + bob, 5.7, 5.5, 'gold', ink, 2) + line(`M57 ${90 + bob} h6`, ink, 1.5)
  }
  return g('translate(3.1 3.54) scale(0.948 0.97)', direction === 'left' ? mirror(body) : body)
}

// Title screen only. A longer scarf and separate, airborne limbs give the leap
// a distinct silhouette even when the menu is on a narrow phone.
function title() {
  const cape = p('M42 70 C26 72 15 69 6 48 L5 61 L1 66 Q14 86 42 79Z', 'scarf', ink, 2.9) +
    p('M2 65 Q11 78 27 77 Q12 75 8 58 L7 63Z', '#ff764b') +
    line('M11 63 Q13 68 20 71', '#ffb985', 1.8) +
    p('M20 80 Q11 87 4 83 L10 77 L8 72 Q12 76 20 76Z', 'scarf', ink, 2.3)
  const tail = p('M45 94 Q19 97 16 88 C9 79 0 88 5 97 Q15 111 46 100Z', 'fur', ink, 2.8) +
    p('M7 97 Q14 103 34 100 Q17 105 7 97Z', '#eaa974') +
    oval(10, 90, 2.6, 2.2, '#fff')
  const bag = g('translate(31 81) rotate(19) scale(0.82 0.87) translate(-60 -91)', backpack(false))
  const legs = p('M28 92 L27 108 L50 108 L54 116 L73 112 L62 97Z', 'lagoon', ink) +
    boot(27, 110, true, -34) + boot(66, 119, false, -35)
  const chest = p('M44 64 Q33 80 31 91 Q41 103 62 103 Q66 90 79 77 L69 65Z', 'lagoon', ink, 3.1) +
    line('M35 89 Q43 97 59 99', '#fce161', 2.5) +
    p('M46 74 L56 73 L42 98 L35 94Z', 'boot', ink, 2.1) +
    p('M45 78 L50 81 L46 88 L41 85Z', 'gold', ink, 1.3)
  const scarf = p('M38 62 Q58 75 77 64 L82 76 Q66 86 57 84 Q40 79 37 73Z', 'scarf', ink, 3) +
    line('M41 72 Q52 79 63 79', '#ff8d55', 2.2) +
    oval(65, 82, 6, 6, 'gold', ink, 2) + line('M62 83 L68 83', ink, 1.3)
  const arm = p('M51 80 Q47 91 60 94 L83 95 L88 81Z', 'lagoon', ink, 3) +
    p('M73 81 L82 81 L80 96 L71 95Z', 'gold', ink, 2.6) +
    line('M53 87 Q57 92 67 91', '#4dfff7', 1.8) + paw(88, 85, 1.16, 29)
  const farArm = p('M65 85 L73 70 L110 53 L118 65 L81 83Z', 'lagoon', ink, 3) +
    p('M98 59 L105 53 L114 69 L106 74Z', 'gold', ink, 2.3) +
    g('translate(118 56) rotate(18) scale(1.06)', pushPaw())
  const head = g('translate(61 38) rotate(-11) scale(0.9) translate(-60 -42)',
    hood(true, false, false, false, true) +
    line('M31 29 Q22 39 23 51', '#fffa9e', 2.2) +
    line('M39 25 L36 28 M33 32 L32 35 M30 39 L29 42 M29 46 L29 49', '#faed9c', 1.3) +
    glint(78, 24, 4.6) + glint(71, 60, 2) +
    line('M53 65 L55 62 M57 66 L59 63', '#f59973', 1))
  return g('translate(3 6) scale(0.86)', rotate(18, 30, 96, move(-1, -1, tail)) +
    legs + chest + rotate(16, 40, 70, move(-3, -5, cape)) +
    bag + move(0, 2, scarf) + farArm + head + move(2, 4, arm))
}

module.exports = { courier, title }
