const { ink, p, line, oval, move, rotate, glint } = require('./ink')

function bomb() {
  return line('M66 35 Q69 9 90 24', ink, 10) +
    line('M66 35 Q69 9 90 24', '#ffc36b', 5.2) +
    line('M71 19 L73 24 M81 17 L80 22', '#af5824', 2.1) +
    rotate(18, 65, 33,
      p('M50 28 H80 V46 H50Z', 'gold', ink, 3.8) +
      p('M48 24 H82 V32 H48Z', 'sun', ink, 3) +
      line('M54 27 H63', '#ffface', 2.6)) +
    oval(53, 74, 40, 40, 'night', ink, 4) +
    p('M16 75 Q31 100 62 94 Q82 91 91 73 Q89 110 53 112 Q19 111 16 75Z', '#201b37') +
    line('M24 61 Q30 46 48 43', '#c0d5fc', 5) +
    oval(22, 69, 2.6, 3.5, '#ecf7ff') +
    line('M72 101 Q83 95 86 85', '#9b84dc', 2.9) +
    rotate(12, 57, 75, p('M43 82 C27 75 33 51 56 51 C79 51 85 75 69 82 L69 90 H43Z', 'fur', ink, 2.5) +
      oval(46, 71, 5.5, 7, ink) + oval(66, 71, 5.5, 7, ink) +
      p('M56 74 L52 80 H60Z', ink) + line('M51 86 V89 M61 86 V89', ink, 3)) +
    p('M92 7 L97 20 L111 13 L105 27 L116 35 L101 36 L101 50 L92 39 L78 46 L82 32 L72 23 L87 23Z', 'sun', '#9a371e', 2.8) +
    glint(94, 29, 12, '#fffee1')
}

function cherry() {
  const fruit = oval(0, 0, 26, 25, 'rose', ink, 3.9) +
    p('M-23 4 Q1 24 23 -2 Q20 21 2 23 Q-18 22 -23 4Z', '#bf1040') +
    line('M-17 -6 Q-16 -12 -10 -14', '#fff4c9', 5) +
    oval(-18, 1, 2.6, 2.2, '#ffddd0') +
    line('M-2 -16 Q2 -12 9 -16', '#ab1437', 3.1) +
    line('M8 18 Q17 14 18 10', '#ff728a', 3)
  const stems = 'M39 63 Q72 36 67 14 Q63 45 82 73'
  return move(35, 78, fruit) +
    move(81, 88, fruit) +
    line(stems, ink, 10) + line(stems, '#82bb25', 5.4) +
    p('M67 27 Q72 5 89 12 Q101 15 110 10 Q103 43 67 27Z', 'leaf', ink, 3.3) +
    line('M71 25 L96 20', '#349137', 2.6) +
    p('M63 27 Q40 40 17 22 Q29 21 37 13 Q49 6 63 27Z', 'jade', ink, 3.4) +
    line('M34 22 Q48 18 59 25', '#99f95e', 2.4) +
    glint(94, 83, 8)
}

function heart() {
  return p('M60 33 C37 5 6 21 7 49 Q7 77 60 111 Q113 77 113 49 C114 21 83 5 60 33Z', 'sun', ink, 4.3) +
    p('M60 42 C40 17 14 27 15 50 Q15 75 60 102 Q105 75 105 50 C106 27 80 17 60 42Z', 'rose', '#ae2b23', 3) +
    p('M18 52 Q47 86 102 49 Q103 71 60 100 Q22 76 18 52Z', '#dd113f') +
    p('M38 78 Q70 94 95 64 Q84 84 60 99Z', '#ab1738') +
    line('M24 48 Q26 35 40 36', '#fffeec', 6) +
    oval(26, 57, 2.6, 3.4, '#fff4d9') +
    line('M79 37 Q87 33 93 39', '#ffb59e', 3.6) +
    glint(88, 54, 14, '#fffeea') + glint(72, 64, 5, '#fff') +
    line('M20 28 Q27 21 38 23', '#fffeb8', 2.8)
}

function shoes() {
  const wing = p('M45 68 Q15 65 9 38 L18 42 L14 28 L25 33 L23 16 Q48 23 53 53Z', 'snow', ink) +
    line('M18 42 L34 53 M25 33 L39 48', '#61bddf', 2.7) +
    line('M28 23 L35 29', '#fff', 3.4)
  const shoe = p('M22 91 Q13 83 25 67 L40 43 L57 51 L69 74 Q106 72 107 91 L99 98 H29Z', 'scarf', ink, 4) +
    p('M25 65 Q39 70 44 80 L73 76 L86 83 L72 94 L24 93Z', 'sun', '#a02926', 2.7) +
    p('M71 94 Q75 80 90 76 Q106 78 108 92Z', 'fur', ink, 2.7) +
    p('M18 86 Q63 94 109 87 L107 97 Q85 107 17 98Z', 'snow', ink, 3.8) +
    line('M26 95 H34 M40 96 H48 M54 97 H62 M68 97 H76', '#439ec4', 2.3) +
    p('M32 40 Q49 41 61 50 L57 59 Q46 52 28 50Z', 'sun', ink, 2.9) +
    line('M60 59 L49 66 M64 67 L56 73', '#fff7dc', 4.5)
  return rotate(-11, 60, 62,
    shoe + wing + oval(38, 65, 12, 12, 'gold', ink, 2.9) +
    oval(38, 65, 7, 7, 'lagoon', '#a3441e', 2) + glint(36, 63, 5))
}

module.exports = { props: [bomb, cherry, heart, shoes] }
