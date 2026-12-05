/**
 * Pixel art as text rows. Each character is one pixel; "." is transparent.
 * Colours are the PICO-8 palette.
 */

export type Sprite = string[] | string[][];

export const PALETTE: Record<string, string> = {
  k: "#000000",
  n: "#1d2b53",
  u: "#7e2553",
  g: "#008751",
  b: "#ab5236",
  d: "#5f574f",
  l: "#c2c3c7",
  w: "#fff1e8",
  R: "#ff004d",
  O: "#ffa300",
  Y: "#ffec27",
  G: "#00e436",
  B: "#29adff",
  V: "#83769c",
  P: "#ff77a8",
  S: "#ffccaa",
  // Castle stone (doorway arches): mortar, stone, lit stone edge.
  m: "#141a2a",
  s: "#3b4560",
  t: "#4f5a78",
  // Deep grass shade.
  q: "#005a36",
};

/** Retro computer with a blinking prompt. */
export const computer: Sprite = [
  [
    "................",
    ".wwwwwwwwwwwwww.",
    ".wkkkkkkkkkkkkw.",
    ".wkGkkkkkkkkkkw.",
    ".wkkGkkkkkkkkkw.",
    ".wkGkkGGGkkkkkw.",
    ".wkkkkkkkkkkkkw.",
    ".wkkkkkkkkkkRkw.",
    ".wwwwwwwwwwwwww.",
    ".......ww.......",
    ".....wwwwww.....",
    "................",
    ".llllllllllllll.",
    ".lwlwlwlwlwlwll.",
    ".llllllllllllll.",
    "................",
  ],
  [
    "................",
    ".wwwwwwwwwwwwww.",
    ".wkkkkkkkkkkkkw.",
    ".wkGkkkkkkkkkkw.",
    ".wkkGkkkkkkkkkw.",
    ".wkGkkkkkkkkkkw.",
    ".wkkkkkkkkkkkkw.",
    ".wkkkkkkkkkkkkw.",
    ".wwwwwwwwwwwwww.",
    ".......ww.......",
    ".....wwwwww.....",
    "................",
    ".llllllllllllll.",
    ".lwlwlwlwlwlwll.",
    ".llllllllllllll.",
    "................",
  ],
];

export const heart: Sprite = [
  ".RR.RR.",
  "RRRRRRR",
  "RRRRRRR",
  ".RRRRR.",
  "..RRR..",
  "...R...",
];

export const trophy: Sprite = [
  "YYYYYYYYYY",
  "YwYYYYYY.Y",
  "Y.YYYYYY.Y",
  ".YYYYYYYY.",
  "..YYYYYY..",
  "...YYYY...",
  "....YY....",
  "....YY....",
  "...OOOO...",
  "..OOOOOO..",
  "..OOOOOO..",
];

export const cube: Sprite = [
  "RRR.YYY.BBB",
  "RRR.YYY.BBB",
  "RRR.YYY.BBB",
  "...........",
  "GGG.www.OOO",
  "GGG.www.OOO",
  "GGG.www.OOO",
  "...........",
  "YYY.RRR.GGG",
  "YYY.RRR.GGG",
  "YYY.RRR.GGG",
];

export const page: Sprite = [
  "wwwwwww...",
  "w.....ww..",
  "w.ll..w.w.",
  "w.....wwww",
  "w.llllll.w",
  "w........w",
  "w.lllll..w",
  "w........w",
  "w.YYYYYY.w",
  "w.YYYY...w",
  "w........w",
  "wwwwwwwwww",
];

export const brain: Sprite = [
  "...PPPPPP...",
  "..PPuPPPuPP.",
  ".PPuPPPPPuPP",
  "PPPPuPPPuPPP",
  "PuPPPPuPPPuP",
  "PPPuPPPPPPPP",
  ".PPPPuPPuPP.",
  "..PPPPPPPP..",
  "....PPP.....",
  "....PP......",
];

export const microphone: Sprite = [
  "...wwww...",
  "..wllllw..",
  "..wllllw..",
  "..wllllw..",
  "..wllllw..",
  "w.wllllw.w",
  "w..wwww..w",
  ".w......w.",
  "..wwwwww..",
  "....ww....",
  "..wwwwww..",
];

export const weather: Sprite = [
  ".......Y....",
  "....Y.YYY.Y.",
  "......YYYYY.",
  "...ww.YYYYYY",
  "..wwww.YYY..",
  ".wwwwwwwY.Y.",
  "wwwwwwwwww..",
  "wwwwwwwwww..",
  ".llllllll...",
];

export const envelope: Sprite = [
  "wwwwwwwwwwww",
  "wPw......wPw",
  "w.wPw..wPw.w",
  "w...wPPw...w",
  "w..........w",
  "w..........w",
  "wwwwwwwwwwww",
];

/** Carried on the head after it is collected. */
export const trophySmall: Sprite = [
  "YYYYYYY",
  "YwYYYYY",
  ".YYYYY.",
  "..YYY..",
  "...Y...",
  ".OOOOO.",
];

/**
 * Doors for the projects: an arched stone doorway with a plank door, two riveted iron
 * bands and a ring knob. "C" is the door's colour, "D" its shade and "E" its highlight.
 * 3px per pixel on desktop, like the knight, so a doorway is a head taller than him.
 */
export const door: { closed: string[]; open: string[] } = {
  closed: [
    ".......kkkkkk.......",
    ".....kkmmttmmkk.....",
    "...kkttsmssmsttkk...",
    "..kkmmskkkkkksmmkk..",
    "..ktsmkDDDDDDkmstk..",
    ".ktsskDDDECDDDksstk.",
    ".kmmkDECDECDECDkmmk.",
    "ktskDDECDECDECDDkstk",
    "ktskDDECDECDECDDkstk",
    "kmmkDDECDECDECDDkmmk",
    "kttkCDECDECDECDEkttk",
    "ksskCDECDECDECDEkssk",
    "ksskdlldlldlldllkssk",
    "kmmkddddddddddddkmmk",
    "kttkCDECDECDECDEkttk",
    "ksskCDECDECDECDEkssk",
    "ksskCDECDECDEYDEkssk",
    "kmmkCDECDECDOCOEkmmk",
    "kttkCDECDECDEYDEkttk",
    "ksskCDECDECDECDEkssk",
    "ksskCDECDECDECDEkssk",
    "kmmkCDECDECDECDEkmmk",
    "kttkdlldlldlldllkttk",
    "ksskddddddddddddkssk",
    "ksskCDECDECDECDEkssk",
    "kmmkCDECDECDECDEkmmk",
    "kttkCDECDECDECDEkttk",
    "ksskCDECDECDECDEkssk",
    "kttttttttttttttttttk",
    "ksssstsssstsssstsssk",
  ],
  open: [
    ".......kkkkkk.......",
    ".....kkmmttmmkk.....",
    "...kkttsmssmsttkk...",
    "..kkmmskkkkkksmmkk..",
    "..ktsmkkkkkkkkmstk..",
    ".ktsskkkkkkkkkksstk.",
    ".kmmkkkkkkkkkkkkmmk.",
    "ktskCkkkkkkkkkkkkstk",
    "ktskCkkkkkkkkkkkkstk",
    "kmmkCkkkkkkkkkkkkmmk",
    "kttkCkkkkkkkkkkkkttk",
    "ksskCkkkkkkkkkkkkssk",
    "ksskCkkkkkkkkkkkkssk",
    "kmmkCkkkkkkkkkkkkmmk",
    "kttkCkkkkkkkkkkkkttk",
    "ksskCkkkkkkkkkkkkssk",
    "ksskCkkkkkkkkkkkkssk",
    "kmmkCkkkkkkkkkkkkmmk",
    "kttkCkkkkkkkkkkkkttk",
    "ksskCkkkkkkkkkkkkssk",
    "ksskCkkkkkkkkkkkkssk",
    "kmmkCkkkkkkkkkkkkmmk",
    "kttkCkkkkkkkkkkkkttk",
    "ksskCkkkkkkkkkkkkssk",
    "ksskCkkkkkkkkkkkkssk",
    "kmmkCkkkkkkkkkkkkmmk",
    "kttkCkkkkkkkkkkkkttk",
    "ksskCkkkkkkkkkkkkssk",
    "kttttttttttttttttttk",
    "ksssstsssstsssstsssk",
  ],
};

/* ------------------------------------------------------------ the bosses */

/** Shifts everything above `cut` down one pixel: a breathing / bobbing frame. */
const bob = (rows: string[], cut: number) => [".".repeat(rows[0].length), ...rows.slice(0, cut - 1), ...rows.slice(cut)];

/** Easy: a glossy green slime that squashes and stretches. */
export const slime: Sprite = [
  [
    "................",
    "......GGGG......",
    "....GGGGGGGG....",
    "...GwwGGGGGGG...",
    "..GwwGGGGGGGGG..",
    "..GwGGGGGGGGGGg.",
    ".GGGwwGGGwwGGGg.",
    ".GGGwkGGGwkGGGg.",
    ".GGGGGGGGGGGGgg.",
    "GGGGGGkkkkGGGggg",
    "GGGGGGGGGGGGgggg",
    ".ggGGGGGGGGgggg.",
    "..gggggggggggg..",
  ],
  [
    "................",
    "................",
    "................",
    ".....GGGGGG.....",
    "...GwwGGGGGGG...",
    "..GwGGGGGGGGGGg.",
    ".GGGwwGGGwwGGGgg",
    "GGGGwkGGGwkGGGgg",
    "GGGGGGGGGGGGGggg",
    "GGGGGGkkkkGGgggg",
    "GGGGGGGGGGGggggg",
    "ggGGGGGGGGGggggg",
    ".gggggggggggggg.",
  ],
];

/** Medium: a goblin with a knotted club, glowing eyes, fangs and a leather vest. */
const goblinRest = [
  "............bbu.",
  "...........bdbbu",
  "..........bdbbu.",
  ".OO..YOOOO..bu..",
  "..OOOOOOOOOObu..",
  "...ObbOOObbOb...",
  "...ORYOOORYO.b..",
  "...OOOObOOOO.b..",
  "...ObwbbbwbO.b..",
  "....OOOOOOOO.b..",
  "...uuuuuuuu.Ob..",
  "..OuPuuuuuuO....",
  "..O.bbbYbb......",
  "....bbbbbu......",
  "....OO..Ob......",
  "...bOO..OOb.....",
];
export const goblin: Sprite = [goblinRest, bob(goblinRest, 14)];

/** Hard: a horned red dragon with a scaled belly, wings beating. */
export const dragon: Sprite = [
  [
    "...ww.............uu....",
    "..wRRw...........uRuu...",
    ".RRPRRR.........uRRRuu..",
    "RYkRRRRR.......uRRRRRuu.",
    "wRRRRRRRu.....uRRuRRRRu.",
    ".wRRRRRRRu...uRRu.uRRRu.",
    "....uRRRRRu.uRRu...uRRu.",
    ".....uRRRRRRRRu.....uu..",
    ".....RRRRRRRRRRRR.......",
    "....RRROYOYORRRRRR......",
    "....RROYOYOYRRRRRRu.....",
    ".....ROYOYORRRRRRRRu....",
    ".....uRRRRRRRuuRRRRRu...",
    "......RRu..RRu...uRRRu..",
    ".....RRRu.RRRu.....uRRu.",
    ".....uuu..uuu.......uuR.",
  ],
  [
    "...ww...................",
    "..wRRw..................",
    ".RRPRRR.................",
    "RYkRRRRR................",
    "wRRRRRRRu...............",
    ".wRRRRRRRu..............",
    "....uRRRRRu.............",
    ".....uRRRRRRRRuuuu......",
    ".....RRRRRRRRRRRRRuuu...",
    "....RRROYOYORRRRuRRRRu..",
    "....RROYOYOYRRRuRRRRRRu.",
    ".....ROYOYORRRuRRRRuuRRu",
    ".....uRRRRRRRuuRRRRRu...",
    "......RRu..RRu...uRRRu..",
    ".....RRRu.RRRu.....uRRu.",
    ".....uuu..uuu.......uuR.",
  ],
];

/** A sword swipe drawn between the knight and the monster on each hit. */
export const slash: Sprite = [
  "....ww",
  "...ww.",
  "..ww..",
  ".ww...",
  "ww....",
];

/* -------------------------------------------------------- the save point */

export const campfire: Sprite = [
  [
    ".....R......",
    "....RR..R...",
    "...RORR.RR..",
    "...ROOR.OR..",
    "..RROYORORR.",
    "..ROYYYOOR..",
    "...ROYYOR...",
    ".bbbbbbbbbb.",
    "bbdbbbbdbbbb",
    ".dd.....dd..",
  ],
  [
    "......R.....",
    "...R..RR....",
    "..RR.RROR...",
    "..RO.ROOR...",
    ".RRORORORR..",
    "..ROOYYYOR..",
    "...ROYYOR...",
    ".bbbbbbbbbb.",
    "bbbbdbbbbdbb",
    "..dd....dd..",
  ],
  [
    "....R....R..",
    "....RR..RR..",
    "...RRORRORR.",
    "...ROOROOR..",
    "..RROYYYORR.",
    "..ROYYYYOR..",
    "...ROYYOR...",
    ".bbbbbbbbbb.",
    "bbdbbbbbdbbb",
    ".dd.....dd..",
  ],
];

/** Carrier pigeon with a letter, two wing frames. */
export const pigeon: Sprite = [
  [
    "..ww......",
    "...www....",
    "....wwww.Y",
    ".llwwwwwwk",
    "lllwwwww..",
    "...PwP....",
  ],
  [
    "..........",
    "..........",
    "....wwww.Y",
    ".llwwwwwwk",
    "lllwwwww..",
    "..wwwP....",
  ],
];

/* ------------------------------------------------------- pickups and props */

/** Stage 1: a satchel of books. */
export const satchelItem: Sprite = [
  "..bbbb..",
  ".b....b.",
  "bbbbbbbb",
  "bObbbbOu",
  "bOYYOOOu",
  "bOOOOOOu",
  "buuuuuuu",
];

/** Stage 2: a sword. */
export const swordItem: Sprite = [
  ".......w",
  "......wl",
  ".....wl.",
  "....wl..",
  ".Y.wl...",
  "..Yl....",
  ".bOY....",
  "b..Y....",
];

/** Stage 3: a shield. */
export const shieldItem: Sprite = [
  "wBBBBBn",
  "BBYYYBn",
  "BYYYYYn",
  "BBYYYBn",
  ".BBYBn.",
  ".BBBnn.",
  "..BBn..",
  "...n...",
];

/** Stage 4: a breastplate. */
export const armourItem: Sprite = [
  "wl....ld",
  "wllllldd",
  "wlwlllld",
  "lllwllld",
  ".llllld.",
  ".lllldd.",
  "..dddd..",
];

/** The save point's shelf for trophies. */
export const shelf: Sprite = [
  "OOOOOOOOOOOOOOOOOOOOOOOO",
  "bbbbbbbbbbbbbbbbbbbbbbbb",
  "uuuuuuuuuuuuuuuuuuuuuuuu",
  "..bu................bu..",
  "..bu................bu..",
  "...u.................u..",
];

/** Road tiles (8×8, drawn at 2× by the road layer). */
export const cobbleTile = [
  "dllldlll",
  "dlwldlwl",
  "dllldlll",
  "dddddddd",
  "lldlllld",
  "wldlwlld",
  "lldlllld",
  "dddddddd",
];

export const dirtTile = [
  "bbbbubbb",
  "bObbbbbb",
  "bbbbbbub",
  "ubbbObbb",
  "bbbbbbbb",
  "bbubbbOb",
  "bbbbbbbb",
  "Obbbbubb",
];

/** Grass, for the last stretch of path and the camp clearing (tiled at 2px per pixel). */
export const grassTile = [
  "gggggqgg",
  "gGgggggg",
  "gGqggggG",
  "ggggggqG",
  "ggqggggg",
  "gggggGgg",
  "Gggggqgg",
  "Gqgggggg",
];

/** The flambeau, carried on the head once the shield needs his left hand. */
export const torchSmall: Sprite = [
  [".Y.", "OYO", "ROR", ".b.", ".b.", ".u."],
  ["..Y", ".YO", "RYR", ".b.", ".b.", ".u."],
];

/** The campfire before it is lit: just the logs. */
export const campfireUnlit: Sprite = [
  "............",
  "............",
  "............",
  "............",
  "............",
  "............",
  "............",
  ".bbbbbbbbbb.",
  "bbdbbbbdbbbb",
  ".dd.....dd..",
];

/** A flambeau in a wall sconce, hung between the doors. */
export const sconce: Sprite = [
  [
    "...Y...",
    "..YY...",
    "..YOY..",
    ".OYwYO.",
    ".ROYOR.",
    "..RRR..",
    ".ddddd.",
    ".bOObb.",
    "..bOb..",
    "..bbb..",
    "...b...",
    "..ddd..",
    "..dld..",
    "..ddd..",
  ],
  [
    "...Y...",
    "...YY..",
    "..YOY..",
    ".OYwYO.",
    ".RYOOR.",
    "..RRR..",
    ".ddddd.",
    ".bOObb.",
    "..bOb..",
    "..bbb..",
    "...b...",
    "..ddd..",
    "..dld..",
    "..ddd..",
  ],
];

/** A healing potion, left where a beaten boss stood. */
export const potion: Sprite = [
  "..ddd..",
  "..lwl..",
  "..lwl..",
  ".lRRRl.",
  "lRPRRRl",
  "lRRRRRl",
  "lRRRRRu",
  ".uuuuu.",
];
