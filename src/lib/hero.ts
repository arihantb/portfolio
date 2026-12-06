/**
 * The adventurer, drawn on a 36×36 grid (exact 2× pixel scale at 72px desktop)
 * from layered parts so every tier shares the same body and animations.
 * Colours are hue-shifted PICO-8+ keys from sprites.ts PALETTE.
 *
 * Frames per tier: idle0, idle1 (breathing), blink, walk0–3, windup, slash,
 * follow (sword attack), sit0, sit1 (resting by the fire).
 */

/** Logical grid step used by Journey.tsx for box/road sizing (48px mobile, 72px desktop). */
export const HERO_SIZE = 24;

const CANVAS = 36;

type Grid = string[][];
type Part = string[];

const blank = (): Grid => Array.from({ length: CANVAS }, () => Array(CANVAS).fill("."));

const stamp = (grid: Grid, part: Part, x: number, y: number) =>
  part.forEach((row, dy) =>
    [...row].forEach((char, dx) => {
      const gx = x + dx;
      const gy = y + dy;
      if (char !== "." && gy >= 0 && gy < CANVAS && gx >= 0 && gx < CANVAS) grid[gy][gx] = char;
    })
  );

const pixels = (grid: Grid, list: [number, number, string][]) =>
  list.forEach(([x, y, c]) => stamp(grid, [c], x, y));

/* ----------------------------------------------------------------- parts */

// Heads are 12×12, placed at x=12..23, y=7..18 so the 3× opening face zoom
// frames the portrait edge-to-edge on the start screen.
const heads = {
  villager: [
    "..zzOOOOzz..",
    ".zOOYYOOcOz.",
    "zOYYOOOOOOcz",
    "zOYzOczOOzOz",
    "zOSSSSSSSShz",
    "zSWkSSSSWkSz",
    "zSnkSSSSnkSh",
    "zSPSSSSSSPSz",
    ".zSSfhhfSSz.",
    "..zSSffSSz..",
    "...zhhhhz...",
    "....zzzz....",
  ],
  // Stage 2: vibrant crimson headband with highlight & dark trim.
  swordsman: [
    "..zzOOOOzz..",
    ".zOOYYOOcOz.",
    "URpRRRRRRRvU",
    "URRRRRRRRRvU",
    "zOSSSSSSSShz",
    "zSWkSSSSWkSz",
    "zSnkSSSSnkSh",
    "zSPSSSSSSPSz",
    ".zSSfhhfSSz.",
    "..zSSffSSz..",
    "...zhhhhz...",
    "....zzzz....",
  ],
  // Stage 3: polished medieval steel nasal helm with brow band & nose guard.
  soldier: [
    "..ddIIIIVd..",
    ".dIIwwIIlVd.",
    "dIIwllllllVd",
    "dIddddddddVd",
    "dISSSIlSSSVd",
    "dIWkSIlWkSVd",
    "dInkSIlnkSVd",
    "dISPSSfSPSVd",
    ".dSSfhhfSSd.",
    "..xSSffSSx..",
    "...xhhhhx...",
    "....xxxx....",
  ],
  // Stage 4: heroic plumed great helm with glowing golden visor eyes.
  knight: [
    "..ddIIIIVd..",
    ".dIIwwIIlVd.",
    "dIIwllllllVd",
    "dIwlIIIIllVd",
    "dIYYYYYYYYVd",
    "dIkkykkykkVd",
    "dIkkYkkYkkVd",
    "dIlIIddIilVd",
    "dIllIddIllVd",
    ".dIllllIlVd.",
    "..ddVVVVdd..",
    "...dddddd...",
  ],
};

/** Eyes closed: swaps the eye pixels on rows 5 & 6 to warm closed eyelids. */
const blinkOf = (head: Part): Part =>
  head.map((row, i) =>
    i === 5
      ? row.replace(/Wk/g, "SS")
      : i === 6
      ? row.replace(/nk/g, "hh")
      : row
  );

// Torsos are 12×10, placed at x=12..23, y=19..28.
const torsos = {
  villager: [
    ".xbbSSSSbbx.",
    "xebbSSfSbbex",
    "xeebbbbbbbbx",
    "xebbbbbbbbrx",
    "xebbbbbbbbrx",
    "xxxxxxxxxxxx",
    "xbbxYYYYxbbx",
    "xebbxOOxbbrx",
    ".xbbbbbbbbr.",
    "..xrrrrrrx..",
  ],
  // Stage 1: diagonal stitched leather satchel strap across the tunic.
  apprentice: [
    ".xbbSSSSbex.",
    "xebbSSfSeYrx",
    "xeebbbbeYbbx",
    "xebbbbeYbbrx",
    "xebbbeYbbbrx",
    "xxxxxeYxxxxx",
    "xbbxYYYYxbbx",
    "xebbYOOxbbrx",
    ".xbbYbbbbbr.",
    "..xrrrrrrx..",
  ],
  swordsman: [
    ".QGGwwwwGGQ.",
    "QGGjGwwGGggQ",
    "QGGjGGGGGGgQ",
    "QGGjGGGGGGgQ",
    "QGGGGGGGGGgQ",
    "xbbxxxxxxbbx",
    "xbbxYYYYxbbx",
    "QGGgxOOxGggQ",
    ".QGGGGGGGGq.",
    "..QqqqqqqQ..",
  ],
  soldier: [
    ".dIIwwwwIId.",
    "dIiiBBBBaand",
    "dIiBByYBBand",
    "dIBBYYYYBand",
    "dIBBByYBBand",
    "xbbxxxxxxbbx",
    "xbbxYYYYxbbx",
    "dIBBaOOaBnnd",
    ".dIBBBBBnnd.",
    "..dnnnnnnd..",
  ],
  knight: [
    ".dIIwwwwIId.",
    "dIIwwIIlIlVd",
    "dIwwIwwIllVd",
    "dIIwIIIIllVd",
    "dIIlIIIIllVd",
    "dYYYYYYYYYYd",
    "dOOxYYYYxOOd",
    "dURpRRRRRvUd",
    ".URRRRRRRvU.",
    "..UvvvvvvU..",
  ],
};

interface Tier {
  head: Part;
  torso: Part;
  sleeveLight: string;
  sleeve: string;
  sleeveShade: string;
  outline: string;
  hand: string;
  handShade: string;
  pantsLight: string;
  pants: string;
  pantsShade: string;
  bootLight: string;
  boot: string;
  bootShade: string;
  /** Curved steel shoulder plates drawn over the top of each arm. */
  pauldron?: Part;
  /** Stitched leather book-satchel on the hip. */
  satchel?: boolean;
  /** Carries the flambeau in the left hand until the shield takes that hand. */
  torch?: boolean;
  sword: boolean;
  shield?: "round" | "kite";
  cape?: boolean;
  plume?: boolean;
  eyes: boolean;
}

const soldierPauldron: Part = [
  ".ddd.",
  "dIwlV",
  "dIlVV",
  ".ddd.",
];

const knightPauldron: Part = [
  ".ddd.",
  "dIwwV",
  "dIwlV",
  "dYOVd",
];

const tiers: Tier[] = [
  {
    head: heads.villager,
    torso: torsos.villager,
    sleeveLight: "e",
    sleeve: "b",
    sleeveShade: "r",
    outline: "x",
    hand: "S",
    handShade: "f",
    pantsLight: "V",
    pants: "d",
    pantsShade: "n",
    bootLight: "e",
    boot: "b",
    bootShade: "r",
    sword: false,
    eyes: true,
    torch: true,
  },
  {
    head: heads.villager,
    torso: torsos.apprentice,
    sleeveLight: "e",
    sleeve: "b",
    sleeveShade: "r",
    outline: "x",
    hand: "S",
    handShade: "f",
    pantsLight: "V",
    pants: "d",
    pantsShade: "n",
    bootLight: "e",
    boot: "b",
    bootShade: "r",
    sword: false,
    eyes: true,
    satchel: true,
    torch: true,
  },
  {
    head: heads.swordsman,
    torso: torsos.swordsman,
    sleeveLight: "j",
    sleeve: "G",
    sleeveShade: "g",
    outline: "Q",
    hand: "S",
    handShade: "f",
    pantsLight: "V",
    pants: "d",
    pantsShade: "n",
    bootLight: "e",
    boot: "b",
    bootShade: "r",
    sword: true,
    eyes: true,
    torch: true,
  },
  {
    head: heads.soldier,
    torso: torsos.soldier,
    sleeveLight: "I",
    sleeve: "l",
    sleeveShade: "V",
    outline: "d",
    hand: "S",
    handShade: "f",
    pantsLight: "V",
    pants: "d",
    pantsShade: "n",
    bootLight: "e",
    boot: "b",
    bootShade: "r",
    sword: true,
    shield: "round",
    eyes: true,
    pauldron: soldierPauldron,
  },
  {
    head: heads.knight,
    torso: torsos.knight,
    sleeveLight: "I",
    sleeve: "l",
    sleeveShade: "V",
    outline: "d",
    hand: "I",
    handShade: "l",
    pantsLight: "I",
    pants: "l",
    pantsShade: "V",
    bootLight: "I",
    boot: "l",
    bootShade: "d",
    sword: true,
    shield: "kite",
    cape: true,
    plume: true,
    eyes: false,
    pauldron: knightPauldron,
  },
];

const arm = (t: Tier, up = false): Part => {
  const o = t.outline;
  const sleeve = [
    o + t.sleeveLight + t.sleeve + o,
    o + t.sleeveLight + t.sleeve + o,
    o + t.sleeve + t.sleeveShade + o,
    o + t.sleeve + t.sleeveShade + o,
    o + t.sleeveShade + t.sleeveShade + o,
  ];
  const hand = [
    o + t.hand + t.handShade + o,
    "." + t.hand + t.handShade + ".",
  ];
  return up ? [[...hand].reverse()[0], [...hand].reverse()[1], ...sleeve] : [...sleeve, ...hand];
};

/** One leg: `lift` raises the foot for the walk cycle. Feet point slightly outward. */
const leg = (grid: Grid, t: Tier, x: number, lift: number, side: "left" | "right") => {
  const o = t.outline;
  for (let y = 28; y <= 31 - lift; y++) {
    stamp(grid, [o + t.pantsLight + t.pants + t.pantsShade + o], x, y);
  }
  const by = 32 - lift;
  stamp(grid, ["x" + t.bootLight + t.boot + t.bootShade + "x"], x, by);
  if (side === "left") {
    stamp(grid, ["x" + t.bootLight + t.boot + t.boot + t.bootShade + "x"], x - 1, by + 1);
    stamp(grid, [".xxxxx"], x - 1, by + 2);
  } else {
    stamp(grid, ["x" + t.boot + t.boot + t.bootShade + t.bootShade + "x"], x, by + 1);
    stamp(grid, ["xxxxx."], x, by + 2);
  }
};

const shield = (grid: Grid, t: Tier, dy: number) => {
  if (t.shield === "round") {
    stamp(
      grid,
      [
        "..ddddd..",
        ".dIIlIId.",
        "dIpRRRvId",
        "dIRYYRvId",
        "dIRyYOvId",
        "dIRYYRvId",
        "dIvRRvvId",
        ".dIVVVVd.",
        "..ddddd..",
      ],
      3,
      19 + dy
    );
  }
  if (t.shield === "kite") {
    stamp(
      grid,
      [
        ".ddddddd.",
        "dIIIIIIId",
        "dIiBBBanV",
        "dIBByYBnV",
        "dIBYYYYnV",
        "dIBBYOBnV",
        "dIBBBYBnV",
        ".dIBBanV.",
        ".dIBBanV.",
        "..dIBnV..",
        "...dIV...",
        "....d....",
      ],
      2,
      18 + dy
    );
  }
};

const swordUp = (grid: Grid, dy: number) =>
  stamp(
    grid,
    [
      "..d..",
      ".dwd.",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      ".dwId",
      "zYOYz",
      ".zOz.",
      "..b..",
      "..r..",
      ".zYz.",
    ],
    26,
    6 + dy
  );

const torchFlames = [
  [
    "..y..",
    ".yYO.",
    "OYwYO",
    "ROwOR",
    ".RRR.",
  ],
  [
    "...y.",
    "..yYO",
    "OYwYO",
    "RROOR",
    ".RRR.",
  ],
];

const capeSprite = (flap: boolean): Part => [
  ".UppRRRRRRRRRRvvU.",
  "UppRRRRRRRRRRRRvvU",
  "UpRRRRRRRRRRRRRRvU",
  "URRRRRRRRRRRRRRRvU",
  "UvRRRRRRRRRRRRRRvU",
  "UvRRRRRRRRRRRRRvvU",
  "UvvRRRRRRRRRRRRvvU",
  "UvvRRRRRRRRRRRvvvU",
  "UuvvRRRRRRRRRRvvvU",
  "UuvvRRRRRRRRRvvvvU",
  "UuuvvRRRRRRRvvvvvU",
  flap ? "Uu.uvvRRRRRvvvu.uU" : ".UuvvvRRRRRvvvvU..",
  flap ? "U...uuvvvvvu...uU." : "..UuuuvvvvvuuuU...",
];

const plumeSprite = [
  "..UUUU..",
  ".UpRRRU.",
  "UppRRvvU",
  "URRRvvvU",
  ".UvvvUU.",
];

const body = (
  t: Tier,
  o: {
    flame?: number;
    dy?: number;
    lift?: [number, number];
    armSwing?: number;
    blink?: boolean;
    plumeSway?: number;
    capeFlap?: boolean;
    noRightArm?: boolean;
    noSword?: boolean;
  }
) => {
  const g = blank();
  const dy = o.dy ?? 0;
  const [liftL, liftR] = o.lift ?? [0, 0];
  const swing = o.armSwing ?? 0;

  // Behind the body: flowing knight cape.
  if (t.cape) stamp(g, capeSprite(!!o.capeFlap), 9, 19 + dy);

  // Legs & boots.
  leg(g, t, 12, liftL, "left");
  leg(g, t, 19, liftR, "right");

  // Torso & arms.
  stamp(g, t.torso, 12, 19 + dy);
  stamp(g, arm(t), 8, 19 + dy + swing);
  if (!o.noRightArm) stamp(g, arm(t), 24, 19 + dy - swing);

  // Pauldrons over shoulders.
  if (t.pauldron) {
    stamp(g, t.pauldron, 7, 18 + dy);
    stamp(
      g,
      t.pauldron.map((row) => [...row].reverse().join("")),
      24,
      18 + dy
    );
  }

  // Upright sword in right hand.
  if (t.sword && !o.noSword) swordUp(g, dy - swing);

  // Shield on left arm.
  shield(g, t, dy + swing);

  // Apprentice's stitched book-satchel on left hip.
  if (t.satchel) {
    stamp(
      g,
      [
        "xxxxx",
        "xeeex",
        "xbYbx",
        "xr$rx",
        "xrrrx",
        ".xxx.",
      ],
      7,
      24 + dy + swing
    );
  }

  // Flambeau in left hand (tiers 0–2).
  if (t.torch) {
    const hy = 18 + dy + swing;
    stamp(g, [".ddd.", "..b..", "..b..", "..r..", "..r..", "..x.."], 4, hy + 1);
    stamp(g, torchFlames[o.flame ?? 0], 4, hy - 4);
  }

  // Head & Knight's plume.
  const head = o.blink && t.eyes ? blinkOf(t.head) : t.head;
  if (t.plume) stamp(g, plumeSprite, 14 + (o.plumeSway ?? 0), 2 + dy);
  stamp(g, head, 12, 7 + dy);
  return g;
};

/** Sword attack: right arm & sword redrawn dynamically for windup, slash, and follow-through. */
const attack = (t: Tier, phase: "windup" | "slash" | "follow") => {
  const g = body(t, { noRightArm: true, noSword: true, dy: phase === "slash" ? 1 : 0 });
  if (phase === "windup") {
    stamp(g, arm(t, true), 24, 12);
    // Sword raised high overhead, gripped cleanly in the raised right hand.
    stamp(
      g,
      [
        ".d..",
        "dwd.",
        "dwId",
        "dwId",
        "dwId",
        "dwId",
        "dwId",
        "dwId",
        "dwId",
        "YOY.",
        ".b..",
        ".r..",
      ],
      25,
      3
    );
  } else if (phase === "slash") {
    // Extended arm thrust right + horizontal gleaming blade.
    const o = t.outline;
    stamp(
      g,
      [
        o + o + o + o + o,
        t.sleeveLight + t.sleeve + t.sleeve + t.hand + t.hand,
        t.sleeve + t.sleeveShade + t.sleeveShade + t.handShade + o,
        o + o + o + o + ".",
      ],
      24,
      21
    );
    pixels(g, [
      [29, 20, "Y"],
      [29, 21, "O"],
      [29, 22, "O"],
      [29, 23, "Y"],
      [30, 21, "w"],
      [31, 21, "w"],
      [32, 21, "w"],
      [33, 21, "w"],
      [34, 21, "w"],
      [35, 21, "W"],
      [30, 22, "I"],
      [31, 22, "I"],
      [32, 22, "l"],
      [33, 22, "l"],
      [34, 22, "V"],
    ]);
  } else {
    // Follow-through: arm down, blade swept diagonally low-right.
    stamp(g, arm(t), 24, 20);
    pixels(g, [
      [27, 25, "Y"],
      [28, 25, "O"],
      [27, 26, "O"],
      [28, 26, "w"],
      [29, 27, "w"],
      [30, 28, "w"],
      [31, 29, "w"],
      [32, 30, "w"],
      [33, 31, "W"],
      [29, 26, "I"],
      [30, 27, "I"],
      [31, 28, "l"],
      [32, 29, "l"],
      [33, 30, "V"],
    ]);
  }
  return g;
};

/** Sitting cross-legged by the campfire: sword planted upright, shield propped beside him. */
const sit = (t: Tier, breath: number) => {
  const g = blank();
  // Sword planted into the ground on the right.
  if (t.sword) {
    stamp(
      g,
      [
        ".zYz.",
        "..b..",
        "..r..",
        "zYOYz",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        ".dwId",
        "..dd.",
      ],
      27,
      19
    );
  }
  // Draped cape pooled behind him.
  if (t.cape) {
    stamp(
      g,
      [
        ".UppRRRRRRRRRRvvU.",
        "UppRRRRRRRRRRRRvvU",
        "UpRRRRRRRRRRRRRRvU",
        "UvRRRRRRRRRRRRRRvU",
        "UvvRRRRRRRRRRRRvvU",
        "UuvvRRRRRRRRRRvvvU",
        ".UuuuvvvvvvvvuuuU.",
      ],
      9,
      25 + breath
    );
  }
  // Crossed legs & boots on the ground (rows 30..34).
  const p = t.pants;
  const ps = t.pantsShade;
  const pl = t.pantsLight;
  stamp(
    g,
    [
      "xx" + pl.repeat(6) + p.repeat(6) + "xx",
      "x" + p.repeat(14) + "x",
      "x" + ps.repeat(14) + "x",
      ".xxxxxxxxxxxxxx.",
    ],
    10,
    30
  );
  // Tucked boots on left and right.
  stamp(g, ["x" + t.bootLight + t.boot + "x", "x" + t.boot + t.bootShade + "x", ".xx."], 7, 31);
  stamp(g, ["x" + t.boot + t.bootShade + "x", "x" + t.bootShade + t.bootShade + "x", ".xx."], 25, 31);

  // Torso & relaxed arms resting on knees.
  stamp(g, t.torso, 12, 22 + breath);
  const o = t.outline;
  const sitArm = [
    o + t.sleeveLight + t.sleeve + o,
    o + t.sleeve + t.sleeveShade + o,
    o + t.sleeve + t.sleeveShade + o,
    o + t.hand + t.handShade + o,
  ];
  stamp(g, sitArm, 8, 24 + breath);
  stamp(g, sitArm, 24, 24 + breath);
  if (t.pauldron) {
    stamp(g, t.pauldron, 7, 21 + breath);
    stamp(
      g,
      t.pauldron.map((row) => [...row].reverse().join("")),
      24,
      21 + breath
    );
  }

  // Shield propped against the left side.
  if (t.shield === "round") {
    stamp(
      g,
      [
        "..ddddd..",
        ".dIIlIId.",
        "dIpRRRvId",
        "dIRYYRvId",
        "dIRyYOvId",
        "dIvRRvvId",
        ".dIVVVVd.",
        "..ddddd..",
      ],
      0,
      26
    );
  }
  if (t.shield === "kite") {
    stamp(
      g,
      [
        ".ddddddd.",
        "dIIIIIIId",
        "dIiBBBanV",
        "dIBByYBnV",
        "dIBYYYYnV",
        "dIBBYOBnV",
        ".dIBBanV.",
        "..dIBnV..",
        "...dIV...",
      ],
      0,
      25
    );
  }

  if (t.plume) stamp(g, plumeSprite, 14, 5 + breath);
  stamp(g, t.head, 12, 10 + breath);
  return g;
};

const toRows = (g: Grid) => g.map((row) => row.join(""));

export type HeroFrame =
  | "idle0"
  | "idle1"
  | "blink"
  | "walk0"
  | "walk1"
  | "walk2"
  | "walk3"
  | "windup"
  | "slash"
  | "follow"
  | "sit0"
  | "sit1";

const frames = (t: Tier): Record<HeroFrame, string[]> => ({
  idle0: toRows(body(t, {})),
  idle1: toRows(body(t, { dy: 1, plumeSway: 1, flame: 1 })),
  blink: toRows(body(t, { blink: true, flame: 1 })),
  walk0: toRows(body(t, { dy: 1, armSwing: 0, capeFlap: false })),
  walk1: toRows(body(t, { lift: [2, 0], armSwing: 1, plumeSway: -1, capeFlap: true, flame: 1 })),
  walk2: toRows(body(t, { dy: 1, armSwing: 0, capeFlap: false })),
  walk3: toRows(body(t, { lift: [0, 2], armSwing: -1, plumeSway: 1, capeFlap: true, flame: 1 })),
  windup: toRows(attack(t, "windup")),
  slash: toRows(attack(t, "slash")),
  follow: toRows(attack(t, "follow")),
  sit0: toRows(sit(t, 0)),
  sit1: toRows(sit(t, 1)),
});

/** hero[tier][frame] → rows */
export const hero: Record<HeroFrame, string[]>[] = tiers.map(frames);
