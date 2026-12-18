const { BARRIER, MONSTER, LEVELS } = require('./config')

const TILE = { '.': BARRIER.NULL, o: BARRIER.BOX, '#': BARRIER.STONE, t: BARRIER.SMALLTREE }
const FOE = {
  G: MONSTER.BUG, R: MONSTER.RED, P: MONSTER.PURPLE,
  W: MONSTER.WOLF, B: MONSTER.BEE, S: MONSTER.SHADOW,
}

// One column per floor, played from left to right. The first line is the spawn
// order. Only the eight interior rows are shown. Keep both outer rows open for
// incoming monsters, long shots and a route around the bottom of the board.
function stage(source) {
  const [queues, ...rows] = source.trim().split('\n').map(line => line.trim().split(/\s+/))
  return queues.map((queue, index) => ({
    monsters: queue,
    rows: ['........', ...rows.map(row => row[index]), '........'],
  }))
}

const CAMPAIGN = [
  // 1–8: Open lanes for the first shots. Split the garden at 4, then test both sides at 8.
  [LEVELS[0]], // The scripted tutorial uses the original XML layout.
  // 2
  stage(`
    GGGGGG
    ..o...o#
    t....o..
    .o#.....
    ....o...
    ..o...o.
    .#...oo.
    .#.....#
    o..o.#..
  `),
  // 3
  stage(`
    GRGGG
    .o....o.
    ..o..o..
    ........
    .o.oo.o.
    ........
    ..#..#..
    .o.oo.o.
    ...tt...
  `),
  // 4
  stage(`
    GPGG      GGRGP
    ..t..t..  ..o..o..
    o..oo..o  .t....t.
    ........  .o....o.
    .oo..oo.  ...o....
    ........  .o....o.
    .o....o.  ....o...
    ..#oo#..  .t....t.
    .o....o.  .oo..oo.
  `),
  // 5
  stage(`
    GWGGG
    .o....o.
    ..#..#..
    ...o....
    .o..o.o.
    ........
    ..o..o..
    .#....#.
    .o.oo.o.
  `),
  // 6
  stage(`
    RGPGWG
    ..o.....
    ....o.#.
    .o..#...
    ..o..o..
    .#.....o
    ...o..#.
    #....o..
    .oo.o...
  `),
  // 7
  stage(`
    PGGRGRG
    ..#..#..
    .o....o.
    ..o..o..
    ....o...
    .oo...o.
    ..#..#..
    o..oo..o
    ...#....
  `),
  // 8
  stage(`
    RGPGG     GPWRGG
    .o..o...  ..o..o..
    ..t..t..  .#....#.
    ...o...o  ...oo...
    .o...o..  .o....o.
    .......#  #.o..o.#
    ..o..o..  ........
    .oo##oo.  .oo..oo.
    ..o..o..  ...##...
  `),

  // 9–16: Long bee patrols contrast with short ambush routes. First three-floor run.
  // 9
  stage(`
    BRGGBG
    .o.##.o.
    ........
    o.o..o.#
    ...o....
    .o....o.
    ..o..o..
    ........
    .o#oo#o.
  `),
  // 10
  stage(`
    GPGBRGP
    ...oo...
    .o....o.
    ..t..t..
    o......o
    ...o....
    ..o..o..
    .t.oo.t.
    .o....o.
  `),
  // 11
  stage(`
    GBRGPRG
    ..o.o.o.
    .t......
    .o.o.o..
    ......o.
    ..o..o.o
    .t......
    .o.o.o..
    ......t.
  `),
  // 12
  stage(`
    GBGGG     BPGRBG
    .o....o.  .o.oo.o.
    ..oo....  ..t..t..
    ..t...o.  ........
    ....o.t.  ..o..o..
    #.......  o..o...o
    .o...o..  .......t
    ..o..t..  .o..o.o.
    ...oo.o.  ..tt....
  `),
  // 13
  stage(`
    GWGRPGGR
    .#....#.
    ..o..o..
    .o.#o.o.
    ........
    #..o..o#
    .o...#..
    ..o...o.
    .#.oo.#.
  `),
  // 14
  stage(`
    WBGPGWRG
    ..o..o..
    .#o..o#.
    ...oo...
    .o......
    .oo..o..
    .#....#.
    .o.oo.o.
    ..#..#..
  `),
  // 15
  stage(`
    GSGPGRB
    .o....o.
    ....o...
    .#....#.
    ..oo..o.
    .o.....#
    ....o...
    ..#..o..
    oo..#..o
  `),
  // 16
  stage(`
    GRGPG     PWGBG     RSGPBGR
    .o.##.o.  ..o..o..  .#.oo.#.
    .o....o.  t..##..t  ..o..o..
    o...o...  .o....o.  o......o
    ..o..o..  ...o....  ..#..#..
    #......#  ..o..o..  .o.o..o.
    ..o..o..  ........  ...o....
    .o....o.  .o.##.o.  ..o..o..
    .#.oo.#.  ..o..o..  .o.##.o.
  `),

  // 17–24: Shift between side channels and the central approach.
  // 17
  stage(`
    RGGRPPRG
    ..t..t..
    .o....o.
    .o.oo.o.
    ........
    ..o..o..
    .#....#.
    .o.oo.o.
    ..t..t..
  `),
  // 18
  stage(`
    WGGBPRGG
    .o.#..o.
    ...#..o.
    .o.o....
    .#..oo..
    ..o...#.
    ..o...o.
    .#..o...
    .o..t.o.
  `),
  // 19
  stage(`
    BPGGBPGRG
    .too....
    ......o.
    .o..o..t
    ..o..o..
    .t.....o
    ....o.o.
    .o..o...
    ..tt.oo.
  `),
  // 20
  stage(`
    BGPGGR    RBGWPGG
    .o....o.  ..o..o..
    ..oooo..  .t....t.
    ........  ........
    o......o  .oo..oo.
    ..o..o..  .o....o.
    .t....t.  ...oo...
    .o.oo.o.  .t....t.
    ........  .o....o.
  `),
  // 21
  stage(`
    GWRGPBGWRG
    .#.o..o.
    .o...#..
    ...#..o.
    .#..o..o
    ..o..#..
    .o......
    ...o.#o.
    oo..#..o
  `),
  // 22
  stage(`
    PGWGBRRPG
    .o....o.
    .#....#.
    ..o..o..
    o..oo..o
    ........
    ..o..o..
    .#....#.
    .o.oo.o.
  `),
  // 23
  stage(`
    SRGPGRBSGG
    .o#..#o.
    ..o..o..
    .o....o.
    ..#o....
    .o...o#.
    .#....o.
    ....o...
    .oo.#.oo
  `),
  // 24
  stage(`
    GGGPRG    SWPGRBG
    .o.o.o..  .o...oo.
    ..#...o.  ..#..#..
    .o.o#...  #..o....
    .......o  .o....o.
    .#...o..  .o....o.
    ..o...#.  ....o..#
    ....o.o.  ..#..#..
    .o.#.o..  .oo...o.
  `),

  // 25–32: Staggered ramps give way to a wide row of breakable cover.
  // 25
  stage(`
    GGBRGPBR
    .to..ot.
    ..#..#..
    o......o
    .o.oo.o.
    .o....o.
    ........
    o.o..o.o
    .t....t.
  `),
  // 26
  stage(`
    SSRGGBRGP
    ..o.o...
    o...#..o
    .o#...o.
    ...o....
    .o....#.
    ..#.o...
    .o..#..o
    ..o..oo.
  `),
  // 27
  stage(`
    BPRBGGPRG
    #.o..o.#
    ...oo...
    .t....t.
    .o..o.o.
    ..o.....
    .o....o.
    ..o..o..
    o..tt..o
  `),
  // 28
  stage(`
    BGPGRB    RPBGBRG
    ..o.....  ......o.
    .t...o.o  .o..o.t.
    .o..o..t  t.....o.
    ........  ..o..o..
    .oo...o.  #..o...#
    .t..o...  ..o..o..
    ...o...o  .o....o.
    .o.#..o.  .t.oo.t.
  `),
  // 29
  stage(`
    GWPPGRWGBR
    .#....#.
    .o.oo.o.
    ..o..o..
    .o....o.
    ..o..o..
    o......o
    .o....o.
    ...oo...
  `),
  // 30
  stage(`
    WGRGGBPPWR
    ..o..o..
    o.#..#.o
    ..oo.o..
    ..o..o..
    .#....#.
    .oooooo.
    .o....o.
    ...##...
  `),
  // 31
  stage(`
    GPGRRBGSG
    ..o..o..
    o..#...o
    ##....o.
    ....o...
    .o....##
    ..o..o..
    o..#...o
    .o...oo.
  `),
  // 32
  stage(`
    GPGRG     BPGWRG    RSGPWRBG
    .o...o..  ..#o....  .o....o.
    ...o..#.  .o....o.  ...oo...
    #.o...o.  ...o.o.#  #......#
    .o..o...  .#.o....  ..o..o..
    .......o  .o....o.  .o....o.
    ..o..o..  ....o.#.  .#.oo.#.
    o.#...o.  ..o...o.  ..o..o..
    ...o.#..  o..#o...  o......o
  `),

  // 33–40: Push through the double rows or circle the pillars.
  // 33
  stage(`
    GPBRGRPG
    .o....o.
    .oo..oo.
    .t.oo.t.
    .o....o.
    .o....o.
    ...oo...
    ..o..o..
    #.o..o.#
  `),
  // 34
  stage(`
    BRGSBRGGP
    ..oo..t.
    #.....o.
    .o..o...
    ..#...o.
    ..o..o..
    t...t...
    .o....oo
    .o..o.#.
  `),
  // 35
  stage(`
    BBPRGBPRGG
    .o...o..
    ..t.o...
    ...o..o.
    #.o..#..
    .o....o.
    ....t..t
    ..o..o..
    o..o..o.
  `),
  // 36
  stage(`
    PGGBRB    RBGGRBPG
    .t....t.  ...oo...
    .o.oo.o.  .o....o.
    #......#  .o.oo.o.
    ..o..o..  .t....t.
    ........  o..o...#
    o..oo..o  ........
    .o....o.  .oo..oo.
    ...tt...  .t....t.
  `),
  // 37
  stage(`
    WGRGBWPGGR
    o..#..o.
    .o...o..
    ..o..#.o
    .#..o...
    ..o...#.
    o.....o.
    .#..oo..
    .o.#...o
  `),
  // 38
  stage(`
    RGWPGPBRGG
    .o....o.
    .#o..o#.
    ..o..o..
    ..#..#..
    ...o....
    o.o..o.o
    .o....o.
    .#.oo.#.
  `),
  // 39
  stage(`
    SRGSPGRBRG
    .#....#.
    .o.oo.o.
    ..#..#..
    o.o..o.o
    ...o....
    .#....#.
    .o.oo.o.
    ..#..#..
  `),
  // 40
  stage(`
    GPGSRBG   SWGPRGRB
    ..o..o..  .o.##.o.
    .o....o.  o..oo..o
    ..oooo..  ..o..o..
    ........  ........
    .o....o.  .o....o.
    ..#..#..  ..o..o..
    .o....o.  o..oo..o
    ..oooo..  .#.##.#.
  `),

  // 41–48: Paired forts open onto different firing angles on the next floor.
  // 41
  stage(`
    GPGGGRRBP
    .o.o.oo.
    .t....t.
    .o..o.o.
    ...o....
    ##....##
    ..o..o..
    .o....o.
    .o.tt.o.
  `),
  // 42
  stage(`
    RSBGPPGGRS
    .o..o...
    #o..t.o.
    ..o...o.
    ..t..o..
    .o.....#
    .o...o..
    ...o.#o.
    ..o....o
  `),
  // 43
  stage(`
    BGPGRB    BRPBGGRG
    .t....t.  ..o..o..
    .#....#.  ..o..o..
    .o.oo.o.  ...oo...
    o..o...o  #......#
    ...o....  .oo..oo.
    .o....o.  .o....o.
    .t.oo.t.  ........
    ..o..o..  .t.oo.t.
  `),
  // 44
  stage(`
    BRGPBRG   GWBGBRPP
    .t.oo.t.  .o....o.
    ..o..o..  .o.o#.o.
    o......o  .o....o.
    ...tt...  .t.oo.t.
    .o....o.  ...o....
    .o.oo.o.  o.o..o.o
    .#....#.  .t....t.
    ..o..o..  .o.oo.o.
  `),
  // 45
  stage(`
    GGBPWGRGWPR
    .o....o.
    .o....o.
    ..#o.#..
    ..o..o..
    .o....o.
    ..o..o..
    .#.oo.#.
    .o....o.
  `),
  // 46
  stage(`
    PWGGRBPG
    .o.#..o.
    .o.#..o.
    ...o.o..
    o.....o.
    ..o..#..
    ..o..o..
    #.o..o.#
    .o..o.o.
  `),
  // 47
  stage(`
    SRPGBRWGRPG
    .#.o..#.
    .o....o.
    o..##..o
    ..o.....
    .o...o..
    ..o...o.
    ..#..#..
    .oo..oo.
  `),
  // 48
  stage(`
    PGGBRG    SWBRGP    RSPGBGRW
    ..o..o..  ..o..o..  .#.oo.#.
    .#....#.  .o#..#o.  .o....o.
    .o....o.  ........  o.o..o.o
    .o.oo.o.  o.o..o.o  ........
    ........  .#....#.  ..o..o..
    ...oo...  .o.oo.o.  .o....o.
    #......#  .....o..  .#.oo.#.
    ..o..o..  #......#  o..##..o
  `),

  // 49–56: Offset passages and one-sided cover. Save a lane for the next wave.
  // 49
  stage(`
    RGGPPGRGB
    .too..o.
    ..o...t.
    .....o..
    o.o..#..
    #.o..o.o
    ...o.o..
    .o....o.
    .ot.o..#
  `),
  // 50
  stage(`
    PRBGBSR   SGRPBBGR
    ...o..t.  .o...t.o
    .o....o.  .oo..o..
    .t.oo.o.  .......t
    .o...o..  o.t....o
    .......#  #..o..#.
    o...o..o  .o...o..
    .o..t...  .o..o..o
    .too..o.  ...ot...
  `),
  // 51
  stage(`
    BRGBRPGPBGR
    .tt.o...
    .oo...o.
    ...o..t.
    o.....o.
    .oo...o.
    .tt.o...
    .oo...o.
    ...o..t.
  `),
  // 52
  stage(`
    BRGPGGB   PGGBRRBS
    .o..oo.t  .....ot.
    .t......  .o.o..o.
    ot.oo.o.  .o.#....
    .o....o.  .t.#..o.
    ..o..ot.  .o....o.
    .o......  ...oo.t.
    ...ooo..  .ooo....
    .tt...ot  .t...o.o
  `),
  // 53
  stage(`
    WBRPWGGRPP
    .#..oo..
    .#o....o
    ...#..o.
    .o.#.o..
    o......#
    .o..oo.#
    ..o...o.
    .oo..#..
  `),
  // 54
  stage(`
    GRWGGPBRWRG
    .o....#.
    ..#..oo.
    #...#...
    o.o...o.
    ..o..o..
    ...o.#..
    .o#...o#
    ..o.oo..
  `),
  // 55
  stage(`
    GRBSPWPRGGR
    oo.#..o.
    ..o...o.
    o..#oo..
    .o.#....
    .o....o.
    .#.o...o
    ...o..#.
    .oo..o#.
  `),
  // 56
  stage(`
    GSBRPG    WGPGPRS   SBPRGWGR
    .o.oo..#  .o..o.o.  o...#..o
    #....o..  ..#..o..  .o..#..o
    .o##..o.  o....##.  .#..o...
    ....o..o  .#.o....  ..o...o.
    .o....oo  ..o..#o.  ..o..o..
    .o..o..#  o.....o.  #......#
    ..#..o..  .o#..o..  .o.oo.o.
    .o...#o.  ..o.o.#.  .oo##...
  `),

  // 57–64: Alternating bottlenecks and open lines, ending with a three-room siege.
  // 57
  stage(`
    GGRRBGGPBP
    .o.tt.o.
    .o....o.
    .o..o...
    o..o...o
    ..o..o..
    .tt...o.
    ...o.ot.
    .o.oo.o.
  `),
  // 58
  stage(`
    RSGBRPGSRBP
    ..o#...o
    .o.#.o..
    .t....o.
    ooo.o..#
    .#.....o
    .#o.oo..
    .o...#..
    .o..o.o.
  `),
  // 59
  stage(`
    BGPRBGGPBR
    .oott...
    ....o.o.
    .o..o.to
    .o..t...
    .t.....o
    ...o.o..
    oo.t...o
    ..oo..tt
  `),
  // 60
  stage(`
    BPBGRGR   RBGPBBPRS
    .o...o.o  ...oo.tt
    .o.t.o..  .to....o
    o..t.#..  .o...o.o
    ...o..o.  ..o..#..
    .o....o.  oo.o..t.
    ..t...o.  .....oo.
    .oo.ot..  .ot....o
    ....o.oo  .ott.o..
  `),
  // 61
  stage(`
    WBGGPWRPRGG
    .o#...o.
    ..o.#..o
    .o..#...
    .o....o.
    ..oo..#.
    #....o#.
    ooo..o..
    #.o...o.
  `),
  // 62
  stage(`
    GWRGRPB   WGBPWGPRB
    #o....o.  .o..o..#
    .o..#.o.  .#...oo.
    .o.o#...  .#...#..
    ..o...o#  .o.o...o
    .#...oo.  o....o..
    .o......  ..oo..#.
    ...o..#.  .o....o.
    .o.#..o.  .oo.##o.
  `),
  // 63
  stage(`
    RGRSPWGPRBG
    .o..##..
    .o....o.
    ..oo..o.
    #....o..
    #.o...#.
    ..o..o..
    o....#o.
    .o.oo#o.
  `),
  // 64
  stage(`
    PGGBSR    WRGBPGR   SRBPWRGB
    .o....o.  ..o..o..  ...oo.#.
    ..o..o..  .o....o.  ..o.....
    ..o..o..  o..oo..o  ...##.o.
    .#....#.  ........  o.o..o.o
    .#....#.  ..o..o..  ...o....
    .o.oo.o.  .o....o.  .....o..
    ........  ........  .o.oo.o.
    o.o..o.o  o.o##o.o  #..##..#
  `),

  // 65–72: Side pockets let the hero turn and fire across the arena.
  // 65
  stage(`
    RPPBGGGRRG
    .oo..ot.
    .t....o.
    ..o.#.o.
    .oo.#...
    .##...oo
    .o..oo..
    .o....#.
    ...o..o.
  `),
  // 66
  stage(`
    GGPGSRB   RBSGGRPSR
    #.o.oo..  ..oo..o.
    .o...t.o  .o..t..o
    .#...o..  .o..o.#.
    .o.o...t  .#o...o.
    .o....o.  .#...o..
    ..t.o...  ..o#..o.
    o..o..#o  .o...oo.
    .o....o.  oo.#..o.
  `),
  // 67
  stage(`
    PBGPRGBBPGR
    .t.o.oo.
    .o.#....
    .o....#.
    ..oo..o.
    t.o....o
    ....o.o.
    .oo...o.
    #.o..ot.
  `),
  // 68
  stage(`
    BBGPRGB   BGBRGPPBR
    .t.o..ot  ...oo...
    .o.o....  .oo..oo.
    .o.t.o..  .....t..
    .t....ot  .oo..oo.
    ...o....  ...o...#
    .o....o.  .t.oo.t.
    #..oo.o.  .o....o.
    ..oo..t.  .oottoo.
  `),
  // 69
  stage(`
    PWGRGGBWPRGR
    ..oo..o.
    .o#...o.
    ..#.o#o.
    o.#..o..
    ..o..o..
    .o....o.
    .#...#o.
    .o.oo#o.
  `),
  // 70
  stage(`
    WGRGBPWGPRR
    .#o...oo
    .#..#..o
    oo..o...
    .o....o.
    ..o..#..
    #...o#.o
    o..o...o
    o.o..o..
  `),
  // 71
  stage(`
    SGRWGBRSPBGP
    .o.#..o.
    .o.#o.o.
    .o......
    o#.oo.o#
    .o....o.
    ..o..#o.
    .o..o.#.
    .o..o.o.
  `),
  // 72
  stage(`
    SGPBGR    PPBRGWG   BRWGSRBG
    .o.o..o.  ..o#..o.  .o..#..o
    ..o..#o.  o....oo.  .oo.#.o.
    .....#..  .oo.o...  ...oo...
    .o..o..o  .t......  #.o...o#
    o......#  .o.o..o.  ..o...o.
    .oo..o..  ....#..o  .o.##...
    ...o..o.  .o..#o..  .o...oo.
    ..o.#.o.  .o.oo.o.  ..o...o.
  `),

  // 73–80: Tighter central passages between blocks of crates.
  // 73
  stage(`
    GGGPRRPGPBG
    .to..ot.
    .o....o.
    .o.oo.o.
    .t....t.
    .oo..oo.
    ........
    o..oo..o
    ..t..t..
  `),
  // 74
  stage(`
    RGGPBSRGPRR
    o......o
    ..o..o..
    #.t..t.#
    ...oo...
    .o....o.
    ..o..o..
    .#oooo#.
    ..o..o..
  `),
  // 75
  stage(`
    BRGGPBP   PBBGPRGRS
    .oo..too  .o..oo.t
    .t..o...  ..t...o.
    .o..#o..  ...o....
    ..o....o  t.o...o.
    ..t..o..  .o...o..
    .o.o..t.  ..t..o..
    .o.....o  .o....oo
    ...oo.ot  .otoo...
  `),
  // 76
  stage(`
    PPRGBRB   BRSPPGRBR
    ..t..t..  .oo..oo.
    o.o..o.o  .t....t.
    .o....o.  .o....o.
    .o.oo.o.  ..oooo..
    ........  .o....o.
    ..o..o..  ........
    .o.oo.o.  .o....o.
    .t....t.  ...tt...
  `),
  // 77
  stage(`
    WBRGPGWPRBR
    .o..o.o.
    .#.o....
    .o.#.o.#
    .o...o..
    .....#.o
    o#o..#..
    .o..o.o.
    ...o..o#
  `),
  // 78
  stage(`
    GPRWWBPGGRWR
    #...o..o
    .oo.#...
    ...o..#.
    .#.o..o.
    .#.o..o.
    .o...o#.
    ..o#..oo
    .o.#o...
  `),
  // 79
  stage(`
    SPGRWBGPRSRG
    .#o..o#.
    .o....o.
    .o.oo.o.
    ..o..o..
    o......o
    .#.oo.#.
    .#....#.
    .oo..oo.
  `),
  // 80
  stage(`
    PGGBRG    RBPGWGS   WRBGSPRP
    .o..o..o  o...#..o  .o....o.
    .o..#..o  .o....o.  .o.##.o.
    ..o.#...  .o.oo.o.  ........
    o.#..o..  .....o..  o.o..o.o
    .o....o.  .o....o.  .o....o.
    ....#..o  .#....#.  ...##...
    ..o.o.o.  ..oooo..  .o....o.
    oo....#.  .oo..oo.  .oooooo.
  `),

  // 81–88: Approach from one flank, leave by the other.
  // 81
  stage(`
    GPPGGRBRBR
    .oo...o.
    .t...ot.
    .o..o.o.
    .o....o.
    .too..o.
    ..o..o..
    .o..ot..
    .ot..o.o
  `),
  // 82
  stage(`
    RBGPSRGP  PGSRBRGPG
    o...o..t  .o.o..o.
    ..o..o.#  ...o..ot
    .o#..o..  .o.#o...
    ..oo.o.o  .o...o..
    .#...#..  ..o...o.
    .o.oo..t  #....oo.
    .o....o.  .o.to..#
    ..t..oo.  .o..o.o.
  `),
  // 83
  stage(`
    BPGGPBRBPGRG
    .too.o..
    .o...o.t
    .#.o...o
    .o...too
    .o.....o
    .o.oo..o
    ..o..t.t
    .to...o.
  `),
  // 84
  stage(`
    BGBRPRBG  PBRBRPGSRB
    ooo..tt.  ..o..t.o
    .o..o..o  .oo.ot..
    ..t...o.  .t...o..
    ..o..ot.  o..o..t.
    .....o..  .o.o.oo.
    .ooo...o  .o....o.
    .t......  ..tto..o
    .oo..oo.  o..o..ot
  `),
  // 85
  stage(`
    WGBWPRPGRWBG
    .o..o.#.
    .o..o.#.
    ..#o..o.
    #.o..o..
    ..o.....
    .o....o.
    o..##..o
    ..o..oo.
  `),
  // 86
  stage(`
    GGPSWGPRPWRG
    o..oo..#
    .#....o.
    .#o..#..
    .#o..o..
    ...o...o
    ..o..oo.
    .o..o...
    .o..o#..
  `),
  // 87
  stage(`
    SRBGWPRGSPBR
    .o.#..oo
    #..#..o.
    .oo#....
    ...o..o.
    ..o...#.
    .#..o.#.
    .o...oo.
    .oo..o.#
  `),
  // 88
  stage(`
    PGGBGRS   RBGWPGR   SRGWPBRP
    .oo..oo.  o....o..  .o..#..o
    ...oo...  .o.#.oo.  .o..#..o
    ........  .o.#o.#.  .o#..o..
    .o.##.o.  .#....o.  ..o...o.
    .o....o.  .#.o..o.  .o....o.
    ..o..o..  .o.o..#.  .oo.##..
    .#....#.  ...o.#..  .#....oo
    o..oo..o  oo..o.o.  .o.oo..#
  `),

  // 89–96: Staggered cover and additional short relays between longer battles.
  // 89
  stage(`
    GGGBPRBGRPP
    .oo..ot.
    ....to.o
    .o.o...o
    .o..o...
    ..o..t..
    .o...oo.
    ot.#....
    .o..oo.t
  `),
  // 90
  stage(`
    SBPGRPRGBSR
    .t..o.o.
    .oo...o.
    .#...##.
    ..o.o...
    .o....o.
    oo.oo.oo
    ...oo...
    .o.tt.o.
  `),
  // 91
  stage(`
    BBPRGPG   RBPBGBSRPG
    .oo.oo..  ..to..o.
    .t....ot  to...o..
    .o.oo..t  ..o.oot.
    .t..o...  .oo..o..
    .o....o.  .o....o.
    .o#..#o.  .t.o..t.
    ...oo..o  ..o.o.o.
    o..tt...  ..o.o.ot
  `),
  // 92
  stage(`
    PBPGGBRB  GBRSBRPBR
    ...oo..o  .o.oo.o.
    .o....o.  .tt..tt.
    .o.t..t.  ..o..o..
    o..t.oo.  .oo..oo.
    .....o..  .o....o.
    #.oo.o.#  ...oo...
    .o......  o#....#o
    .o....to  .o....o.
  `),
  // 93
  stage(`
    WGPRWGGBRPWR
    ...o..o.
    .o...#o.
    oo...o..
    .oo.o#..
    .#....o.
    ..oo..o.
    #..o..oo
    .o.#...o
  `),
  // 94
  stage(`
    BGRPWPG   RWPGBPWGRR
    .o..o.o.  .o....o.
    .o..#...  ..##..o.
    o.#..o.o  .o..o.o.
    ..o..#oo  .o......
    .#o....o  .#.o..o.
    .#..oo..  ..o..o##
    .o...#..  .o....o.
    .o.o.oo.  .oo.#.o.
  `),
  // 95
  stage(`
    SRWGPRBSPGRW
    .ooo...#
    ..o...oo
    .#o.o#o#
    o....#o.
    .o.o....
    .o...ooo
    .#..#...
    .oo..oo.
  `),
  // 96
  stage(`
    GRBPGGS   GWBPPRG   SBRPRWGP
    .o.oo...  .o..ooo.  o......o
    .#..o..#  .#....#.  ..o..o..
    .o..o..o  .o....o.  .oo..oo.
    ..o...o.  o..o..o.  ...oo...
    o.#..#..  .oo...#.  .o....o.
    .oo..o.o  .#...oo.  #.o..o.#
    ...o...#  .o..o..#  ........
    .#o..oo.  .o..o.o.  o..oo..o
  `),

  // 97–104: Two three-floor runs, with a quieter first wave in each.
  // 97
  stage(`
    BRGPGBRPGRP
    o...o..o
    ..o.o.ot
    .#..o.#.
    .o....o.
    .o.o..o.
    ..o..o..
    .#o..ot.
    .o....o.
  `),
  // 98
  stage(`
    SRGGPRB   PRSBGGBRSR
    .tt..oo.  .o.o..o.
    .oo..o.o  .o...#o.
    ..o..#..  ..to..o.
    o...o...  ...o....
    #.o...o.  .o....oo
    .o....o.  .o..o...
    .o.t..t.  .oo..ot.
    .oo.oo..  #..o...#
  `),
  // 99
  stage(`
    BBRPBGPRBPGG
    .o.o.o.o
    ..o....o
    .o..tt..
    .o..oo..
    o.....ot
    .oo....o
    ...tt.o.
    .o.oo.o.
  `),
  // 100
  stage(`
    BRGPPGB   PRGBBRG   WBRPSRBG
    .ot..o.t  .oo..oo.  .oo.oo..
    ..o...o.  ...tt..o  .o....o.
    #...o.o.  .o....o.  .#..#.o.
    .oo..o..  .ot..to.  .o..o...
    ..o..t..  .o....o.  .o....o.
    o....t.o  ..ooo...  .#o...o#
    .o..o..o  .o....o.  ...o..oo
    .t.oo.o.  .o.tt.o.  .oo..ott
  `),
  // 101
  stage(`
    WBRGPPWGRRBG
    .oo..o.#
    ...o.#o.
    .#.oo#o.
    .o.o....
    .o...o.#
    o..oo#.o
    .o....o.
    .#.oo.o.
  `),
  // 102
  stage(`
    WGGPWRB   WRSBGRPWBPR
    .o.#.o..  .oo..o.o
    .o.#..oo  .o..#..#
    ..o..o..  .#....oo
    .o#..#o.  .o.o.o..
    ..o..o..  #oo...o.
    .#..o..#  .o....o.
    .o....oo  .#o.oo..
    ..o...o.  .o..#o..
  `),
  // 103
  stage(`
    SRWGBRPSRGPW
    ..oo..o.
    .o..#.oo
    .o..#...
    ....o.o.
    ..oo..o.
    .#...#o.
    .oo..#..
    o..oo..o
  `),
  // 104
  stage(`
    GGBPGSR   PBWGRRG   RSWGBPRW
    ..oo..o.  .o.#.o.o  .o.oo.o.
    .o...#o.  ..o...#o  .#....#.
    .o.oo#..  .o..o...  .oo..oo.
    .o.#..o.  .o#..o.o  o......o
    ..o...o.  ...o..o.  ..o..o..
    .#..o...  ..#...o.  .#.##.#.
    .oo..o..  .oo.#.o.  .o....o.
    o..o..o.  .oo..o..  .oo..oo.
  `),

  // 105–112: Denser flanks, then straight lanes through the centre.
  // 105
  stage(`
    GBRPGGBRGPBB
    .ot.oo..
    ..o...o.
    .o..o.oo
    .o.o#...
    .to...o.
    .o..o.#.
    ..o..oo.
    .oo.#..o
  `),
  // 106
  stage(`
    RRPGSGB   SBRPGPRSBG
    .o.oo..o  .oo..o.#
    .t..o...  ..o..o.t
    .t..o.oo  .#...o.o
    .o..t...  .o.o..o.
    .o....o.  #.o.....
    .oo.to.o  ..o..#..
    ...o...o  .o..oo.o
    o#..oo.#  .o.t..o.
  `),
  // 107
  stage(`
    BBPGBRRPBGRP
    .o..o.ot
    .ot...o.
    .o...o..
    #.oo...o
    #.....ot
    .o..o..o
    .ott..oo
    .o..o.ot
  `),
  // 108
  stage(`
    PGGBRPB   BPRBGBPG  SRBPGWRB
    .o...o.o  .to..oo.  ..too...
    .o.t.o.t  .o....o.  .o....o.
    o..o....  .o.o..t.  ....o.o.
    .t.o.ooo  .o.oo.o.  .ot.o...
    .......t  .o....o.  .o...ot.
    .o...o.o  ..tt..o.  .o....oo
    .o.t.o..  .oo..oo.  ..o..o..
    .o.o.o..  .t....t.  .o.oo.o.
  `),
  // 109
  stage(`
    WGBWPRRGBWPR
    .oo...oo
    .o..o#..
    .o...o..
    .#o..o.#
    ...o....
    .o....o.
    o.#..o..
    o...oo.o
  `),
  // 110
  stage(`
    GPBWGRPR  WRPBPGWRRP
    .#o..o.o  .o.o...o
    .o..#..o  .o.#.oo.
    .o..#...  .#...o..
    ...o..o.  .#.oo...
    .oo...o.  .o....o.
    .o.##...  o.o.o.#.
    .o....oo  ..o.#.oo
    #..oo..#  .o..o.o.
  `),
  // 111
  stage(`
    RSPGWRPBSGRW
    ..o..oo.
    .o#....o
    .o..o#o.
    .o..#...
    .o....o.
    ..o#..o.
    .#.o.oo.
    o..o..o#
  `),
  // 112
  stage(`
    GBRPSGB   WRPGWRG   SBPWRRGS
    .oo..o.#  ..o.o.o.  .o....o.
    .o....o.  .#..o.o.  .o....o.
    .#ooo...  .#....oo  .o....o.
    o.....o.  .o.o..o.  .#.oo.#.
    ..o..#o.  ..o..#..  .o....o.
    ..o..o..  #..#..o.  .oo..oo.
    .#...oo.  .o...oo.  .o....o.
    .oo..o.#  .oo..#o.  .o.##.o.
  `),

  // 113–120: A swarm, three garden floors, winter crossfire and the final gauntlet.
  // 113
  stage(`
    GGGGPRGGRPPG
    .to..o.t
    .oo..o..
    ....t..o
    .o.o..o.
    t.o.....
    ..o..o.t
    .oo...o.
    .o.t.oo.
  `),
  // 114
  stage(`
    BRSGRPGP  RPGWSBPRGB
    .o..o.oo  .o..o...
    .o.o....  .oo.#.o.
    .#..oo..  ...o#.o.
    ..o...o.  .o..o...
    o.o..o..  ..o..oo.
    .o....o.  .#.....o
    .#.ot.oo  ooo..#.o
    .o..o.ot  ...oo..o
  `),
  // 115
  stage(`
    BPGRPBBRBPGR
    .o.to..o
    to.o....
    ...o..ot
    .o..to..
    .o.....o
    .o.ot..o
    ...oo..t
    .oo..to.
  `),
  // 116
  stage(`
    BGGPRBB   RPBBRGPG  BGSPPRBW
    .to..o.t  .o..o..t  .oo...o.
    .o..o.o.  .ot..o.o  .o..t.o.
    .o....o.  t.o..o..  ..o.o.o.
    .ot..to.  ...o..oo  ..o.#..o
    .o.o..o.  .t....o.  .#...o..
    .t....t.  ..o..o..  .o.o..o.
    .oo.ooo.  .oooo..t  ..o..ot.
    .o....o.  .o....o.  .oo..t.o
  `),
  // 117
  stage(`
    WBRGPWGRPBGW
    .o.o..o.
    .o.o.#o.
    .o.#o.o.
    .#....o.
    ..o..o.#
    .oo..o.#
    .o......
    #..oo..o
  `),
  // 118
  stage(`
    GWPRBWGP  WGRPWBGRPWR
    .o..oo..  .o.oo..o
    .o.#..o.  .#..#..o
    .o.#.o..  .o..o.o.
    .o...o.o  ..o..o..
    ..o...o.  .#....o.
    #.o.o...  .o.oo.#.
    .oo#..#.  .o..o.o.
    .oo..oo.  oo..#.o.
  `),
  // 119
  stage(`
    SRWGPBRSPWGR
    o..oo...
    .#....oo
    .o.o.oo.
    .o.o..o.
    .#....o.
    ..o#....
    .o...o.#
    .ooo..oo
  `),
  // 120
  stage(`
    RGPGBRS   WBRPGWRB  SRWBPRGS
    .oo..oo.  .o....o.  .oo..oo.
    ..#..#..  .o.oo.o.  .o....o.
    .o....o.  .#....#.  ........
    .o.oo.o.  .oo..oo.  .o.oo.o.
    .o....o.  ........  .o....o.
    ..o..o..  ..o..o..  .o.##.o.
    ..#..#..  .o.oo.o.  .oooooo.
    .oooooo.  .o....o.  ...oo...
  `),
]

const CAMPAIGN_LENGTH = CAMPAIGN.length

function floorCount(level) {
  const floors = CAMPAIGN[level - 1]
  return floors ? floors.length : 1
}

// Decode fresh arrays so pushing crates or consuming a queue can never alter a retry.
function campaignFloor(level, floorIndex = 0) {
  if (!Number.isInteger(level) || !Number.isInteger(floorIndex)) return null
  const floors = CAMPAIGN[level - 1]
  const floor = floors && floors[floorIndex]
  if (!floor) return null
  if (level === 1) {
    return { map: floor.map.map(row => row.slice()), monsters: floor.monsters.slice() }
  }
  return {
    map: floor.rows.map(row => Array.from(row, tile => TILE[tile])),
    monsters: Array.from(floor.monsters, foe => FOE[foe]),
  }
}

module.exports = { CAMPAIGN_LENGTH, floorCount, campaignFloor }
