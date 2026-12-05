/**
 * The adventurer, drawn on a 24×24 grid from layered parts so every tier shares
 * the same body and animations. Colours are PICO-8 keys from sprites.ts PALETTE.
 *
 * Frames per tier: idle0, idle1 (breathing), blink, walk0–3, windup, slash,
 * follow (sword attack), sit0, sit1 (resting by the fire).
 */

export const HERO_SIZE = 24;

type Grid = string[][];
type Part = string[];

// Parts are designed on a 20×20 body plan, placed into the 24×24 canvas with
// room left for the plume above and sword swings to the right.
const OX = 2;
const OY = 4;

const blank = (): Grid => Array.from({ length: HERO_SIZE }, () => Array(HERO_SIZE).fill("."));

const stamp = (grid: Grid, part: Part, x: number, y: number) =>
  part.forEach((row, dy) =>
    [...row].forEach((char, dx) => {
      const gx = x + dx + OX;
      const gy = y + dy + OY;
      if (char !== "." && gy >= 0 && gy < HERO_SIZE && gx >= 0 && gx < HERO_SIZE) grid[gy][gx] = char;
    })
  );

const pixels = (grid: Grid, list: [number, number, string][]) =>
  list.forEach(([x, y, c]) => stamp(grid, [c], x, y));

/* ----------------------------------------------------------------- parts */

const heads = {
  villager: [
    "..OOOO..",
    ".OYOOOO.",
    "OYObOObO",
    "OSSSSSSb",
    "SSkSSkSS",
    "SPSSSSPS",
    ".SSbbSS.",
    "..SSSS..",
  ],
  // Stage 2: a red headband.
  swordsman: [
    "..OOOO..",
    ".OYOOOO.",
    "RPRRRRRu",
    "OSSSSSSb",
    "SSkSSkSS",
    "SPSSSSPS",
    ".SSbbSS.",
    "..SSSS..",
  ],
  // Stage 3: an open steel helmet with a nose guard.
  soldier: [
    "..wlll..",
    ".wllllld",
    "wllllldd",
    "lSSlSSSd",
    "lSkSSkSd",
    "lSPSSPSd",
    ".SSbbSS.",
    "..SSSS..",
  ],
  // Stage 4: a closed great helm, lit from the left, glowing eyes in the visor.
  knight: [
    ".wwlll..",
    ".wlllldd",
    "wwllllld",
    "wllllldd",
    "lkYkkYkd",
    "llllkldd",
    ".llllld.",
    "..dddd..",
  ],
};

/** Eyes closed: same head with the eye row swapped. */
const blinkOf = (head: Part) => head.map((row) => row.replace(/k/g, "b"));

const torsos = {
  // Stage 1: a satchel strap across the tunic.
  apprentice: [
    "bbbSSbYu",
    "bObbbYbu",
    "bObbYbuu",
    "YYYYYYYY",
    "bbbYbbbu",
    ".bbYbuu.",
  ],
  villager: [
    "bbbSSbbu",
    "bObbbbbu",
    "bObbbbuu",
    "YYYYYYYY",
    "bbbbbbbu",
    ".bbbbuu.",
  ],
  swordsman: [
    "GGwwwwGg",
    "GwGGGGgg",
    "GwGGGGgg",
    "bbbYYbbb",
    "GGGGGGgg",
    ".GGGGgg.",
  ],
  soldier: [
    "lwwwwwld",
    "lBBBBBnd",
    "lBwYYBnd",
    "bbbYYbbb",
    "lBBBBnnd",
    ".lBBnnd.",
  ],
  knight: [
    "wwllllld",
    "wllwwlld",
    "wlllllld",
    "kkYkkYkk",
    "lRPRRRud",
    ".RRRRuu.",
  ],
};

interface Tier {
  head: Part;
  torso: Part;
  sleeve: string;
  sleeveShade: string;
  hand: string;
  pants: string;
  pantsShade: string;
  boot: string;
  bootShade: string;
  /** Shoulder plates, drawn over the top of each arm. */
  pauldron?: [string, string];
  /** A satchel of books on the hip. */
  satchel?: boolean;
  /** Carries the flambeau in the free (left) hand until the shield takes that hand. */
  torch?: boolean;
  sword: boolean;
  shield?: "round" | "kite";
  cape?: boolean;
  plume?: boolean;
  eyes: boolean;
}

const tiers: Tier[] = [
  { head: heads.villager, torso: torsos.villager, sleeve: "b", sleeveShade: "u", hand: "S", pants: "d", pantsShade: "n", boot: "b", bootShade: "u", sword: false, eyes: true, torch: true },
  { head: heads.villager, torso: torsos.apprentice, sleeve: "b", sleeveShade: "u", hand: "S", pants: "d", pantsShade: "n", boot: "b", bootShade: "u", sword: false, eyes: true, satchel: true, torch: true },
  { head: heads.swordsman, torso: torsos.swordsman, sleeve: "G", sleeveShade: "g", hand: "S", pants: "d", pantsShade: "n", boot: "b", bootShade: "u", sword: true, eyes: true, torch: true },
  { head: heads.soldier, torso: torsos.soldier, sleeve: "l", sleeveShade: "d", hand: "S", pants: "d", pantsShade: "n", boot: "b", bootShade: "u", sword: true, shield: "round", eyes: true, pauldron: ["wll", "ldd"] },
  { head: heads.knight, torso: torsos.knight, sleeve: "l", sleeveShade: "d", hand: "w", pants: "l", pantsShade: "d", boot: "d", bootShade: "n", sword: true, shield: "kite", cape: true, plume: true, eyes: false, pauldron: ["wwl", "lld"] },
];

const arm = (t: Tier, up = false): Part => {
  const sleeve = [t.sleeve + t.sleeveShade, t.sleeve + t.sleeveShade, t.sleeve + t.sleeveShade, t.sleeve + t.sleeveShade];
  const hand = t.hand.repeat(2);
  return up ? [hand, ...sleeve] : [...sleeve, hand];
};

/** One leg: `lift` raises the foot for the walk cycle. Feet point outward. */
const leg = (grid: Grid, t: Tier, x: number, lift: number, side: "left" | "right") => {
  for (let y = 15; y <= 17 - lift; y++) stamp(grid, [t.pants + t.pantsShade], x, y);
  stamp(grid, [t.boot + t.bootShade], x, 18 - lift);
  stamp(grid, [side === "left" ? t.boot + t.boot + t.bootShade : t.boot + t.bootShade + t.bootShade], side === "left" ? x - 1 : x, 19 - lift);
};

const shield = (grid: Grid, t: Tier, dy: number) => {
  if (t.shield === "round")
    stamp(grid, [".PRR.", "PRYRu", "RYYYu", "RRYRu", ".Ruu."], 1, 10 + dy);
  if (t.shield === "kite")
    stamp(grid, ["wBBBBn", "BBYYBn", "BYYYYn", "BBYYBn", ".BYYn.", ".BBnn.", "..Bn.."], 0, 9 + dy);
};

const swordUp = (grid: Grid, dy: number) =>
  stamp(grid, [".w.", ".wl", ".wl", ".wl", ".wl", ".wl", ".wl", ".wl", "YOY", ".b.", ".b.", ".Y."], 15, 1 + dy);

/** Draws the upright figure. Tiers: villager, apprentice (satchel), swordsman, soldier, knight. */
const torchFlames = [
  [".Y.", "OYO", "ROR", ".R."],
  ["..Y", ".YO", "RYR", ".R."],
];

const body = (t: Tier, o: { flame?: number; dy?: number; lift?: [number, number]; armSwing?: number; blink?: boolean; plumeSway?: number; capeFlap?: boolean; noRightArm?: boolean; noSword?: boolean }) => {
  const g = blank();
  const dy = o.dy ?? 0;
  const [liftL, liftR] = o.lift ?? [0, 0];
  const swing = o.armSwing ?? 0;

  // Behind the body: cape.
  if (t.cape) {
    stamp(g, ["PRRRRRRRRu", "PRRRRRRRRu", "uRRRRRRRRu", "uRRRRRRRuu", "uRRRRRRRuu", "uuRRRRRuuu", o.capeFlap ? "u.uRRRRu.u" : ".uuRRRRuu."], 5, 9 + dy);
  }

  leg(g, t, 7, liftL, "left");
  leg(g, t, 11, liftR, "right");
  stamp(g, t.torso, 6, 9 + dy);
  stamp(g, arm(t), 4, 9 + dy + swing);
  if (!o.noRightArm) stamp(g, arm(t), 14, 9 + dy - swing);
  if (t.pauldron) {
    stamp(g, t.pauldron, 3, 8 + dy);
    stamp(g, t.pauldron.map((row) => [...row].reverse().join("")), 14, 8 + dy);
  }
  if (t.sword && !o.noSword) swordUp(g, dy - swing);
  shield(g, t, dy + swing);
  if (t.satchel) stamp(g, ["bO", "Ou", "uu"], 3, 13 + dy + swing);
  if (t.torch) {
    // The flambeau, held upright in the left hand: handle beside the arm, flame above.
    const hy = 8 + dy + swing;
    stamp(g, ["b", "b", "u", "u", "u"], 3, hy + 1);
    stamp(g, torchFlames[o.flame ?? 0], 2, hy - 3);
  }

  const head = o.blink && t.eyes ? blinkOf(t.head) : t.head;
  if (t.plume) stamp(g, ["RR", "RRR"], 9 + (o.plumeSway ?? 0), -1 + dy);
  stamp(g, head, 6, 1 + dy);
  return g;
};

/** Sword attack: the right arm and sword are drawn separately for each phase. */
const attack = (t: Tier, phase: "windup" | "slash" | "follow") => {
  const g = body(t, { noRightArm: true, noSword: true, dy: phase === "slash" ? 1 : 0 });
  if (phase === "windup") {
    stamp(g, arm(t, true), 14, 3);
    pixels(g, [[16, 3, "b"], [16, 2, "b"], [15, 1, "Y"], [16, 1, "O"], [17, 1, "Y"], [16, 0, "w"], [16, -1, "w"], [16, -2, "w"], [16, -3, "w"], [17, 0, "l"], [17, -1, "l"], [17, -2, "l"]]);
  } else if (phase === "slash") {
    stamp(g, [t.sleeve.repeat(3) + t.hand], 14, 11);
    pixels(g, [[18, 10, "Y"], [18, 11, "O"], [18, 12, "Y"], [19, 11, "w"], [20, 11, "w"], [21, 11, "w"], [19, 12, "l"], [20, 12, "l"]]);
  } else {
    stamp(g, arm(t), 14, 10);
    pixels(g, [[16, 14, "Y"], [17, 15, "w"], [18, 16, "w"], [19, 17, "w"], [20, 18, "w"], [18, 15, "l"], [19, 16, "l"]]);
  }
  return g;
};

/** Sitting cross-legged by the fire: sword planted, shield leaning. */
const sit = (t: Tier, breath: number) => {
  const g = blank();
  if (t.sword) pixels(g, [[17, 8, "Y"], [16, 9, "Y"], [17, 9, "O"], [18, 9, "Y"], [17, 10, "b"], ...Array.from({ length: 9 }, (_, i) => [17, 11 + i, i % 2 ? "l" : "w"] as [number, number, string])]);
  if (t.cape) stamp(g, ["RRRRRRRRRR", "uRRRRRRRRu", "uuRRRRRRuu", "uuuRRRRuuu"], 5, 12 + breath);
  stamp(g, [t.pants.repeat(10), t.pants.repeat(10)], 5, 17);
  stamp(g, [t.boot.repeat(2)], 3, 18);
  stamp(g, [t.boot.repeat(2)], 15, 18);
  stamp(g, t.torso, 6, 12 + breath);
  stamp(g, [t.sleeve + t.sleeveShade, t.sleeve + t.sleeveShade, t.hand.repeat(2)], 4, 13 + breath);
  stamp(g, [t.sleeve + t.sleeveShade, t.sleeve + t.sleeveShade, t.hand.repeat(2)], 14, 13 + breath);
  if (t.shield === "round") stamp(g, [".RRR.", "RRYRR", "RYYYu", "RRYRu", ".Ruu."], -1, 14);
  if (t.shield === "kite") stamp(g, ["BBBBB", "BYYBn", "YYYYn", "BYYBn", ".BYn.", "..n.."], -2, 13);
  if (t.plume) stamp(g, ["RR", "RRR"], 9, 2 + breath);
  stamp(g, t.head, 6, 4 + breath);
  return g;
};

const toRows = (g: Grid) => g.map((row) => row.join(""));

export type HeroFrame =
  | "idle0" | "idle1" | "blink"
  | "walk0" | "walk1" | "walk2" | "walk3"
  | "windup" | "slash" | "follow"
  | "sit0" | "sit1";

const frames = (t: Tier): Record<HeroFrame, string[]> => ({
  idle0: toRows(body(t, {})),
  idle1: toRows(body(t, { dy: 1, plumeSway: 1, flame: 1 })),
  blink: toRows(body(t, { blink: true, flame: 1 })),
  walk0: toRows(body(t, { dy: 1, armSwing: 0, capeFlap: false })),
  walk1: toRows(body(t, { lift: [1, 0], armSwing: 1, plumeSway: -1, capeFlap: true, flame: 1 })),
  walk2: toRows(body(t, { dy: 1, armSwing: 0, capeFlap: false })),
  walk3: toRows(body(t, { lift: [0, 1], armSwing: -1, plumeSway: 1, capeFlap: true, flame: 1 })),
  windup: toRows(attack(t, "windup")),
  slash: toRows(attack(t, "slash")),
  follow: toRows(attack(t, "follow")),
  sit0: toRows(sit(t, 0)),
  sit1: toRows(sit(t, 1)),
});

/** hero[tier][frame] → rows */
export const hero: Record<HeroFrame, string[]>[] = tiers.map(frames);
