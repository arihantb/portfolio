import React, { memo, RefObject, useEffect, useRef, useState } from "react";
import { getHud, subscribeHud, updateHud } from "../lib/hud";
import { prefersReducedMotion, storyOff } from "../lib/motion";
import { hero, HeroFrame, HERO_SIZE } from "../lib/hero";
import { sfx } from "../lib/sfx";
import { cobbleTile, dirtTile, grassTile, PALETTE, pigeon, slash, torchSmall, trophySmall } from "../lib/sprites";
import { PixelArt, pixelPaths } from "./PixelArt";

/**
 * The adventurer and the road.
 *
 * The road is a polyline through elements marked data-road="<order>" (container
 * coordinates). Corners turn down-then-across, or across-then-down where the anchor
 * has data-turn="h"; the road only ever heads down the page.
 * Elements that are also data-stop="<name>" are places that matter:
 *   start, roadStart (where the drawn road begins), stage1–4 (pickups and tier
 *   upgrades), trophy, hall (in front of the doors),
 *   fight0–2 (bosses, see data-boss) and rest (the campfire).
 *
 * One rule keeps the adventurer on screen: he stays at the height he started at.
 *   - Vertical road: the page scrolls normally and he walks with it.
 *   - Horizontal road, the opening zoom, and each fight are "gates": the page holds
 *     still and scrolling input drives the gate's progress instead (both directions).
 * Leaving a door also holds the page until he is back on the road.
 */

export interface DoorRequest {
  index: number;
  door: HTMLElement;
  setOpen: (index: number | null) => void;
  onEntered: () => void;
  onExited: () => void;
}

export const journey: {
  enterDoor: ((request: DoorRequest) => void) | null;
  sendPigeon: (() => void) | null;
  /** Play the gate the page is resting on (↓ / ↑ keys, the start prompt). */
  keyStep: ((dir: 1 | -1) => boolean) | null;
  /** The "start quest" button. */
  start: (() => void) | null;
  /** Starts the story over from the top. */
  restart: (() => void) | null;
  /** Jump directly to a section (0..5), sprinting the knight there at high speed. */
  jumpTo: ((section: number) => void) | null;
  /** Keep a programmatic scroll from jumping over an unplayed gate. */
  clampScroll: ((from: number, to: number) => number) | null;
} = { enterDoor: null, sendPigeon: null, keyStep: null, start: null, restart: null, jumpTo: null, clampScroll: null };

const FACE_ZOOM = 3;
const ZOOM_LENGTH = 360; // px of scrolling the opening zoom takes
/** How far the road reaches above where he lands from the box, fading out (px). */
const ROAD_TAIL = 64;
/** Length of the branch drawn into the hall road at the T-junction (px). */
const HALL_BRANCH = 240;
/** How far above the camp the road starts turning to grass (px). */
const GRASS_FROM = 260;
const FIGHT_LENGTH = 700; // px of scrolling each fight takes
const CAMP_STEP = 300; // px of scrolling to light the fire, and again to shelve the trophy
const REST_LENGTH = 600; // px of story to sit down by the fire
/** Health regained per second once he rests by the fire (and fast rate on menu jump). */
const HEAL_RATE = 0.16;
const FAST_HEAL_RATE = 1.6;
/** The camera never moves faster than this, so a change of pane is a glide, not a jump (px/s). */
const CAMERA_MAX_SPEED = 1800;
const KNIGHT_DAMAGE = [0.15, 0.25, 0.45]; // health lost to each boss
/** What he shouts as each boss comes into view. */
const BATTLE_CRIES = ["En garde, slime!", "Stand and fight, goblin!", "Your reign ends, wyrm!"];
/** Steady speeds when he moves by himself (↓ / ↑, walking up to a boss), in px/s: the same
    walking pace everywhere; fights and the opening zoom have their own fixed pace. */
const PACE = { walk: 420, fight: 560, zoom: 320 };
/** The camp scenes play slowly, whatever the input, so each line can be read (px/s). */
const CAMP_PACE: Record<string, number> = { "camp-light": 110, "camp-shelf": 110, rest: 100 };
const LEVEL_UP: [string, number, string][] = [
  ["stage1", 1, "+ satchel"],
  ["stage2", 2, "+ sword"],
  ["stage3", 3, "+ shield"],
  ["stage4", 4, "+ armour"],
];
/** Things the knight says, keyed by where on the road he says them. */
const LINES: [string, string][] = [
  ["stage4", "A knight at last."],
  ["trophy", "An ICSE paper! Mine now."],
  ["hall", "Five doors... pick one?"],
  ["fight0-won", "Easy ones: done."],
  ["fight1-won", "Medium, cleared."],
  ["fight2-won", "The dragon yields!"],
  ["camp", "A good spot to rest. Let me light a fire."],
  ["lit", "There. A warm fire."],
  ["shelved", "And the trophy, on the shelf."],
];
/** Lines said only the first time he gets there. */
const SAID_ONCE = new Set(["stage4", "trophy", "hall"]);
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

interface Point {
  x: number;
  y: number;
}
interface Anchor extends Point {
  order: number;
  stop?: string;
  /** "h": reach this anchor by going across first, then down. */
  turn?: string;
}
/** `once`: a scene that only ever plays forwards and then stays done (lighting the fire, shelving
    the trophy) until a restart. */
type Gate = { kind: "gate"; id: string; s: number; length: number; d0: number; d1: number; fight?: number; once?: boolean };
/** `pan`: the page scrolls but he stands still (the view moves to centre a section). */
type Item = { kind: "scroll"; s0: number; s1: number; d0: number; d1: number; pan?: boolean } | Gate;
type Mode = "path" | "door" | "inside";
interface InsideDoor {
  index: number;
  door: HTMLElement;
  setOpen: (i: number | null) => void;
  onExited: () => void;
}

/** An 8×8 pixel tile as an SVG pattern, 2px per pixel. */
/** Where an element sits once everything has settled: its box on screen, minus the slide of
    any section still revealing itself (".step" content slides into place as it scrolls into
    view). Its own positioning transforms (centring with translate) still count. */
const settledRect = (element: Element) => {
  const r = element.getBoundingClientRect();
  let dx = 0;
  let dy = 0;
  for (let e: Element | null = element; e; e = e.parentElement) {
    if (!e.classList.contains("step")) continue;
    const t = getComputedStyle(e).transform;
    if (t === "none") continue;
    const m = new DOMMatrixReadOnly(t);
    dx += m.m41;
    dy += m.m42;
  }
  return { left: r.left - dx, top: r.top - dy, width: r.width, height: r.height };
};

const Tile = ({ id, rows }: { id: string; rows: string[] }) => (
  <pattern id={id} width={rows[0].length * 2} height={rows.length * 2} patternUnits="userSpaceOnUse">
    <g transform="scale(2)">
      {pixelPaths(rows).map((path) => (
        <path key={path.fill} d={path.d} fill={path.fill} />
      ))}
    </g>
  </pattern>
);

/** The road's tiles, fades and masks: static, so never re-rendered with the knight's frames. */
const RoadDefs = memo(function RoadDefs() {
  return (
    <defs>
      <Tile id="road-cobble" rows={cobbleTile} />
      <Tile id="road-dirt" rows={dirtTile} />
      <Tile id="road-grass" rows={grassTile} />
      <linearGradient id="road-tail" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0.2" stopColor="#000" stopOpacity="1" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
});

/** The road's drawn stretches: filled in by the layout pass, so React never touches them. */
const RoadLayers = memo(function RoadLayers() {
  return (
    <g data-pan>
      <g data-grass />
      <g data-tiles />
      <g data-cobbles />
    </g>
  );
});

export const Journey = ({ container }: { container: RefObject<HTMLDivElement> }) => {
  const sprite = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [tier, setTier] = useState(0);
  const [frame, setFrame] = useState<HeroFrame>("idle0");
  const [hasTrophy, setHasTrophy] = useState(false);
  const [torchHead, setTorchHead] = useState(false);
  /** "+ sword", "+ health" …: plain text that floats up above his head. */
  const [floats, setFloats] = useState<{ id: number; text: string }[]>([]);
  const [health, setHealth] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);
  /** One bubble at a time: spoken lines, and "+ sword"-style pick-ups (kind "gain"). */
  const [speech, setSpeech] = useState<{ text: string; key: number; kind?: "gain" } | null>(null);
  const [pigeons, setPigeons] = useState<{ id: number; x: number; y: number }[]>([]);
  const [godMode, setGodMode] = useState(getHud().godMode);
  const [sparkle, setSparkle] = useState(0);
  const [dmgPop, setDmgPop] = useState<{ id: number; text: string; crit: boolean } | null>(null);

  useEffect(() => subscribeHud((st) => setGodMode(st.godMode)), []);
  /** No story (skipped, or reduced motion): no adventurer and no road; the page is a plain CV.
      Fixed for the life of the page (switching modes remounts it). */
  const [cv] = useState(storyOff);

  useEffect(() => {
    const reduced = storyOff(); // (reduced motion, or the visitor skipped the story)
    const progress = new Map<string, number>(); // gate id → 0…1
    const p = (id: string) => progress.get(id) ?? 0;

    const s = {
      x: 0,
      y: 0,
      size: 72,
      zoom: FACE_ZOOM,
      tier: 0,
      trophy: false,
      lastMove: 0,
      fightAt: 0,
      fightPhase: "knight" as "knight" | "boss",
      shownAt: 0,
      mode: "path" as Mode,
      dim: 1,
      lastInput: 0,
      layoutAt: -Infinity,
      onRoad: false,
      torchHead: false,
      campLightOn: false,
      /** The story has been played once, start to finish: from now on he just walks the road. */
      complete: false,
      boxSize: 0,
      /** The camp scene has begun (it plays by itself), and he is healing (from sitting down on). */
      campStarted: false,
      healing: false,
      /** The "start quest" button has been pressed (the page is frozen until then). */
      started: false,
      rowStartD: undefined as number | undefined,
      trophyTaken: false,
      y0: 0,
      campLit: false,
      campShelved: false,
      layoutOk: false,
      roadX: NaN,
      roadY: NaN,
      healthShown: null as number | null,
      /** His health between fights: fights lower it, the campfire raises it, nothing else. */
      hp: 1,
      /** Health at the start of each fight in progress (null when not fighting). */
      fightStart: [null, null, null] as (number | null)[],
      /** Health when he sat down by the fire (null when not resting). */
      fightDone: [false, false, false],
      ambushed: new Set<number>(),
      said: new Set<string>(),
      speechTimer: 0,
      speechAt: null as number | null, // road distance where the current line was said
      lastD: 0,
      forward: false,
      doorPos: { x: 0, y: 0 } as Point,
      doorAbort: 0,
      insideDoor: null as InsideDoor | null,
      locked: false,
      jumping: false,
      fastCamp: false,
      // Latest layout, shared with the input handlers.
      track: [] as Item[],
      points: [] as Point[],
      stops: {} as Record<string, number>,
      stopPoint: {} as Record<string, Point>,
      pathPoint: { x: 0, y: 0 } as Point,
      pathSize: 72,
      origin: { left: 0, top: 0 },
      /** Story position: how far along the road and its scenes he is (px). */
      story: 0,
      /** The camera: the pane it holds, where it is (page scroll), and, before the quest
          starts, how far the reader has scrolled within a start screen taller than the window. */
      pane: 0,
      cam: NaN,
      camV: 0,
      preScroll: NaN,
      /** Before the start: the whole start screen has been seen (its bottom is on screen). */
      preAtEnd: true,
      /** Before the start: scrolling down past the end of the start screen, so far. */
      pull: 0,
      /** How hard the reader is scrolling: recent scroll input, decaying (see scrollWalk). */
      push: 0,
      pushAt: 0,
      /** How fast his legs go: 1 walking, more when he runs. */
      stride: 1,
      // Positions cached by the layout pass (container coordinates), so the frame needn't measure.
      panes: [] as { top: number; bottom: number }[],
      arenaPane: -1,
      pageTop: 0,
      maxScroll: 0,
      bossAt: [] as { cx: number; bottom: number; w: number }[],
      carcassAt: [] as { cx: number; cy: number; w: number }[],
      campPieces: [] as { el: HTMLElement; left: number; top: number; right: number; bottom: number }[],
    };
    let raf = 0;
    let last = performance.now();
    let roadD = "";

    /** Set up below: the campfire scene. */
    let playCamp: (fast?: boolean) => void = () => {};
    /** Set up below: walks him up to a boss that has just come into view. */
    let approachBoss: (m: number, boss: HTMLElement) => void = () => {};

    /* --------------------------------------------------------- layout */

    const layout = () => {
      const root = container.current;
      if (!root) return false;
      const origin = root.getBoundingClientRect();
      s.pathSize = root.clientWidth >= 640 ? 72 : 48;
      s.origin = { left: origin.left, top: origin.top };

      // Measured where they settle, so reveal animations never move the road.
      const anchors: Anchor[] = [...document.querySelectorAll<HTMLElement>("[data-road]")]
        .map((element) => {
          const r = settledRect(element);
          return {
            order: Number(element.dataset.road),
            stop: element.dataset.stop,
            turn: element.dataset.turn,
            x: Math.round(r.left + r.width / 2 - origin.left),
            y: Math.round(r.top + r.height / 2 - origin.top),
          };
        })
        .sort((a, b) => a.order - b.order);
      // The "player 1" box is where the face zoom happens; the walk itself begins on the road.
      const box = anchors.find((a) => a.stop === "start");
      // In the box he is drawn at the box's own size (which scales with the screen).
      const boxEl = document.querySelector<HTMLElement>("[data-stop='start']");
      if (boxEl) s.boxSize = boxEl.offsetWidth;
      const first = anchors.findIndex((a) => a.stop === "roadStart");
      if (!box || first < 0) return false;
      const route = anchors.slice(first);

      // Orthogonal road: down first, then across (or across first where data-turn="h").
      const points: (Point & { stop?: string })[] = [route[0]];
      for (let i = 1; i < route.length; i++) {
        const a = points[points.length - 1];
        const b = route[i];
        if (Math.abs(a.x - b.x) > 1 && Math.abs(a.y - b.y) > 1) {
          points.push(b.turn === "h" ? { x: b.x, y: a.y } : { x: a.x, y: b.y });
        }
        points.push(b);
      }

      const y0 = route[0].y; // the adventurer's height on screen once on the road, in container terms
      s.y0 = y0;
      const track: Item[] = [{ kind: "gate", id: "zoom", s: 0, length: ZOOM_LENGTH, d0: 0, d1: 0 }];
      const stops: Record<string, number> = { roadStart: 0 };
      const stopPoint: Record<string, Point> = { start: box, roadStart: route[0] };
      let distance = 0;
      const arena = document.querySelector("[data-stop='fight0']")?.closest(".frame");
      const arenaBox = arena ? settledRect(arena) : null;
      s.rowStartD = undefined;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
        if (Math.abs(b.x - a.x) <= 1) {
          track.push({ kind: "scroll", s0: a.y, s1: b.y, d0: distance, d1: distance + length });
        } else {
          const prev = points[i - 2];
          const startsRow = !prev || Math.abs(prev.x - a.x) <= 1;
          if (startsRow && arenaBox && s.rowStartD === undefined) {
            const top = arenaBox.top - origin.top;
            if (a.y > top && a.y < top + arenaBox.height) s.rowStartD = distance;
          }
          track.push({ kind: "gate", id: `walk-${i}`, s: a.y, length: Math.max(1, length), d0: distance, d1: distance + length });
        }
        distance += length;
        if (b.stop) {
          stops[b.stop] = distance;
          stopPoint[b.stop] = b;
          // Resting by the fire is the last gate: it fills (heals) by itself over time,
          // and scrolling back up drains it smoothly before he gets up.
          // At the campfire, in order: light it, shelve the trophy (both once only), then rest.
          if (b.stop === "rest") {
            const at = { s: b.y, d0: distance, d1: distance };
            track.push({ kind: "gate", id: "camp-light", length: CAMP_STEP, once: true, ...at });
            track.push({ kind: "gate", id: "camp-shelf", length: CAMP_STEP, once: true, ...at });
            track.push({ kind: "gate", id: "rest", length: REST_LENGTH, ...at });
          }
          const fight = b.stop.match(/^fight(\d)$/);
          if (fight) track.push({ kind: "gate", id: b.stop, s: b.y, length: FIGHT_LENGTH, d0: distance, d1: distance, fight: Number(fight[1]) });
        }
      }
      s.points = points;
      s.stops = stops;
      s.stopPoint = stopPoint;

      s.track = track;

      // Cached for the frame (container coordinates): the panes the camera centres, and where
      // the bosses, the fallen and the camp pieces are.
      const local = (r: { left: number; top: number; width: number; height: number }) => ({
        left: r.left - origin.left,
        top: r.top - origin.top,
        width: r.width,
        height: r.height,
      });
      s.pageTop = origin.top + window.scrollY;
      s.maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      s.panes = [...document.querySelectorAll<HTMLElement>(".frame")].map((frame) => {
        const r = local(settledRect(frame));
        return { top: r.top, bottom: r.top + r.height };
      });
      const arenaY = stopPoint.fight0?.y;
      s.arenaPane = arenaY === undefined ? -1 : s.panes.findIndex((q) => arenaY > q.top && arenaY < q.bottom);
      for (let m = 0; m < 3; m++) {
        const boss = document.querySelector(`[data-boss="${m}"]`);
        const carcass = document.querySelector(`[data-carcass="${m}"]`);
        if (boss) {
          const r = local(settledRect(boss));
          s.bossAt[m] = { cx: r.left + r.width / 2, bottom: r.top + r.height, w: r.width };
        }
        if (carcass) {
          const r = local(settledRect(carcass));
          s.carcassAt[m] = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width };
        }
      }
      s.campPieces = [...document.querySelectorAll<HTMLElement>("[data-campfire] .camp-reveal")].map((el) => {
        const r = local(settledRect(el));
        return { el, left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height };
      });

      // Draw the road from where it begins (below the start box): a pebbly dirt verge
      // under cobblestones, one rectangle per straight stretch, tiled with pixel patterns.
      // Static stretches of road elsewhere on the page (the hall road, the camp) use the same
      // tiles; shift their tile grid onto this road's so the two meet without a seam.
      document.querySelectorAll<SVGSVGElement>("svg[data-tile-align]").forEach((strip) => {
        const r = settledRect(strip);
        const left = Math.round(r.left - origin.left);
        const top = Math.round(r.top - origin.top);
        const g = strip.firstElementChild;
        const shift = `translate(${-left} ${-top})`;
        if (!g || g.getAttribute("transform") === shift) return;
        g.setAttribute("transform", shift);
        g.firstElementChild?.setAttribute("x", String(left));
        g.firstElementChild?.setAttribute("y", String(top));
      });

      // The road reaches a little above where he lands from the box, fading out upwards, so
      // he never appears on the very end of it.
      const drawn = points.length ? [{ x: points[0].x, y: points[0].y - ROAD_TAIL }, ...points] : points;
      const key = drawn.map((pt) => `${pt.x},${pt.y}`).join(" ") + `|${stopPoint.rest?.y}`;
      const group = svg.current?.querySelector("[data-tiles]");
      if (key !== roadD && svg.current && group) {
        roadD = key;
        const width = s.pathSize === 72 ? 22 : 16;
        const verge = s.pathSize === 72 ? 10 : 8;
        const rect = (a: Point, b: Point, w: number, fill: string) =>
          `<rect x="${Math.min(a.x, b.x) - w / 2}" y="${Math.min(a.y, b.y) - w / 2}" width="${Math.abs(b.x - a.x) + w}" height="${Math.abs(b.y - a.y) + w}" fill="${fill}"/>`;
        const segments: (readonly [Point, Point])[] = drawn.slice(1).map((b, i) => [drawn[i], b] as const);
        // The T-junction into the hall of doors: a short branch that, like the rest of this road,
        // only shows around the knight; the hall's own road fades in beyond it.
        if (stopPoint.hall) segments.push([stopPoint.hall, { x: stopPoint.hall.x + HALL_BRANCH, y: stopPoint.hall.y }]);
        // Where the road begins and near the camp, each layer fades by dissolving: drawn in thin
        // bands that thin out band by band (an ordered dither). No SVG masks: WebKit (Safari)
        // renders masks inside the road's moving window extremely slowly.
        const ys = (stopPoint.roadStart?.y ?? 0) - ROAD_TAIL;
        const restY = stopPoint.rest?.y ?? ys + 100000;
        const ramp = (y: number, from: number, to: number) => clamp((y - from) / (to - from));
        const fadeIn = (y: number) => (y >= ys ? 1 : 0); // (the top fades under a gradient, drawn last)
        // Near the camp the layers give way in turn, each over a solid layer beneath it, so a gap
        // always shows the next layer down (never black): cobbles over dirt, then dirt over grass.
        const cobbleAt = (y: number) => fadeIn(y) * (1 - ramp(y, restY - 330, restY - 230));
        const dirtAt = (y: number) => fadeIn(y) * (1 - ramp(y, restY - 220, restY - 120));
        const grassAt = (y: number) => (y >= restY - 230 ? 1 : 0);
        const CELL = 6;
        const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
        const layer = (amount: (y: number) => number, w: number, fill: string, list = segments) =>
          list
            .map(([a, b]) => {
              const top = Math.min(a.y, b.y);
              const bottom = Math.max(a.y, b.y);
              if (bottom - top < 1) return amount(top) >= 0.5 ? rect(a, b, w, fill) : ""; // across: all or nothing
              const from = top - w / 2;
              const to = bottom + w / 2;
              if (amount(from) >= 1 && amount(to) >= 1) return rect(a, b, w, fill);
              if (amount(from) <= 0 && amount(to) <= 0) return "";
              // A dissolve: small square cells, kept or dropped by a 4×4 ordered dither.
              let out = "";
              const left = a.x - w / 2;
              for (let y = from, row = 0; y < to; y += CELL, row++) {
                const value = amount(y + CELL / 2);
                if (value <= 0) continue;
                const h = Math.min(CELL, to - y);
                if (value >= 1) {
                  out += `<rect x="${left}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
                  continue;
                }
                for (let x = 0, col = 0; x < w; x += CELL, col++) {
                  if (value > BAYER[(row % 4) * 4 + (col % 4)])
                    out += `<rect x="${left + x}" y="${y}" width="${Math.min(CELL, w - x)}" height="${h}" fill="${fill}"/>`;
                }
              }
              return out;
            })
            .join("");
        group.innerHTML = layer(dirtAt, width + verge, "url(#road-dirt)");
        const grass = svg.current.querySelector("[data-grass]");
        if (grass) grass.innerHTML = layer(grassAt, width + verge, "url(#road-grass)");
        const cobbles = svg.current.querySelector("[data-cobbles]");
        // (the hall branch's cobbles run on past its dirt edge, so its end merges into the hall road)
        const branchEnd = stopPoint.hall ? stopPoint.hall.x + HALL_BRANCH : NaN;
        const cobbleSegments = segments.map(([a, b]) =>
          b.x === branchEnd && stopPoint.hall && a === stopPoint.hall ? ([a, { x: b.x + verge, y: b.y }] as const) : ([a, b] as const)
        );
        if (cobbles) {
          // Where the road begins, it fades in from the dark: one gradient shape over its top
          // (cheap; the page behind it is black there).
          const start = stopPoint.roadStart;
          // (it also covers the road's square end cap, which reaches half a road-width above `ys`)
          const cap = (width + verge) / 2 + 2;
          const tall = ROAD_TAIL + cap;
          svg.current.querySelector("#road-tail stop")?.setAttribute("offset", String(cap / tall));
          const tail = start
            ? `<rect x="${start.x - (width + verge) / 2 - 1}" y="${ys - cap}" width="${width + verge + 2}" height="${tall}" fill="url(#road-tail)"/>`
            : "";
          cobbles.innerHTML = layer(cobbleAt, width, "url(#road-cobble)", cobbleSegments) + tail;
        }
      }
      return true;
    };

    const gates = () => s.track.filter((item): item is Gate => item.kind === "gate");
    /** Scenes that never play backwards: fights (once won, a boss stays dead) and the camp scenes. */
    const oneWay = (g: Gate) => g.once === true || g.fight !== undefined; // a fight won stays won
    const replaysBackwards = (g: Gate) => g.fight === undefined && g.once !== true;

    const lengthOf = (item: Item) => (item.kind === "scroll" ? item.s1 - item.s0 : item.length);

    /** How far along the road a story position puts him. */
    const distanceAt = (at: number) => {
      let left = at;
      let d = 0;
      for (const item of s.track) {
        const length = lengthOf(item);
        if (left >= length) {
          d = item.d1;
          left -= length;
          continue;
        }
        return item.kind === "scroll" ? item.d0 + left : lerp(item.d0, item.d1, length ? left / length : 1);
      }
      return d;
    };

    const pointAt = (d: number): Point => {
      let left = d;
      for (let i = 1; i < s.points.length; i++) {
        const a = s.points[i - 1];
        const b = s.points[i];
        const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
        if (left <= length || i === s.points.length - 1) {
          const t = length ? clamp(left / length) : 0;
          return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
        }
        left -= length;
      }
      return s.points[0] ?? { x: 0, y: 0 };
    };

    /** A pick-up ("+ sword", "+ health") floats up as plain text; an alert ("!") is a bubble. */
    const announce = (text: string, now: number, evenBackwards = false) => {
      if (reduced || s.complete || s.jumping || (!s.forward && !evenBackwards)) return;
      if (text.startsWith("+")) {
        const id = now + Math.random();
        setFloats((list) => [...list, { id, text }]);
        window.setTimeout(() => setFloats((list) => list.filter((f) => f.id !== id)), 2700);
        return;
      }
      s.speechAt = s.lastD;
      setSpeech({ text, key: now, kind: "gain" });
      window.clearTimeout(s.speechTimer);
      s.speechTimer = window.setTimeout(() => setSpeech(null), 1600);
    };

    /** Shows a line once when `active` becomes true; re-arms when it goes false again. */
    const say = (key: string, active: boolean, now: number) => {
      if (!active) {
        if (!SAID_ONCE.has(key)) s.said.delete(key); // these never re-arm (until a restart)
        return;
      }
      if (s.said.has(key)) return;
      s.said.add(key);
      // Lines are only ever spoken on the way forward, never when walking back (and the story's
      // lines only the first time through).
      if (!s.forward || s.complete || s.jumping) return;
      const line = LINES.find(([k]) => k === key)?.[1];
      if (!line || reduced) return;
      s.speechAt = s.lastD;
      setSpeech({ text: line, key: now });
      window.clearTimeout(s.speechTimer);
      s.speechTimer = window.setTimeout(() => setSpeech(null), 2800);
    };

    /* ----------------------------------------------------------- frame */

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = sprite.current;
      // Anchor positions only change with the layout, not with scrolling: re-measure a few
      // times a second rather than every frame.
      if (now - s.layoutAt > 200 || !s.layoutOk) {
        s.layoutOk = layout();
        s.layoutAt = now;
      }
      if (!el || !s.layoutOk) {
        if (s.shownAt) {
          s.shownAt = 0;
          setVisible(false);
        }
        return;
      }
      const firstFrame = !s.shownAt;
      if (firstFrame) {
        s.shownAt = now;
        setVisible(true);
      }

      const d = distanceAt(s.story);
      if (Math.abs(d - s.lastD) > 0.3) s.forward = d > s.lastD;
      s.pathPoint = pointAt(d);

      // Until the face has fully zoomed out he stays in the box; then he teleports onto
      // the road with a flicker ("the quest begins"), and back again if you scroll up.
      const onRoad = reduced || p("zoom") >= 1;
      const teleported = onRoad !== s.onRoad;
      if (teleported) {
        s.onRoad = onRoad;
        // Only the villager flickers (not his speech bubble), and only on arriving at the road.
        const figure = art.current?.parentElement;
        figure?.classList.remove("teleport");
        if (onRoad && figure) {
          void figure.offsetWidth; // restart the animation
          figure.classList.add("teleport");
        }
        if (onRoad && !firstFrame && !reduced && !s.complete && !s.jumping) {
          s.speechAt = d;
          setSpeech({ text: "Let's begin the quest!", key: now });
          window.clearTimeout(s.speechTimer);
          s.speechTimer = window.setTimeout(() => setSpeech(null), 2400);
        }
      }
      const target = !onRoad ? s.stopPoint.start : s.mode === "path" ? s.pathPoint : s.doorPos;
      const follow = firstFrame || teleported || reduced || s.mode !== "path" ? 1 : 1 - Math.exp(-dt * (s.jumping ? 44 : 14));
      const before = { x: s.x, y: s.y };
      s.x += (target.x - s.x) * follow;
      s.y += (target.y - s.y) * follow;
      if (Math.hypot(s.x - before.x, s.y - before.y) > 0.4) s.lastMove = now;

      // Size: big in the "player 1" box, road-size once he leaves it.
      const wide = s.pathSize === 72;
      s.size = onRoad ? s.pathSize : s.boxSize || (wide ? 96 : 72);
      s.zoom = onRoad ? 1 : 1 + Math.round(lerp(FACE_ZOOM - 1, 0, p("zoom")) * 8) / 8;

      // Tier and trophy.
      const reached = (stop: string) => s.stops[stop] !== undefined && d >= s.stops[stop] - 0.5;
      // Once picked up, kept: walking back up never drops anything (until a restart).
      let nextTier = s.tier;
      for (const [stop, t] of LEVEL_UP) if (reached(stop) || s.complete) nextTier = Math.max(nextTier, t);
      if (nextTier !== s.tier) {
        if (nextTier > s.tier) {
          announce(LEVEL_UP[nextTier - 1][2], now);
          if (!s.jumping) {
            if (nextTier === 4) {
              sfx.levelUp();
              setSparkle((k) => k + 1);
            } else {
              sfx.pickup();
            }
          }
        }
        s.tier = nextTier;
        setTier(nextTier);
      }
      // Items lying on the road vanish as he picks them up (and return if he walks back).
      for (const [stop, t] of LEVEL_UP) document.querySelector(`[data-stop='${stop}']`)?.toggleAttribute("data-picked", s.tier >= t);

      // The trophy rides on his head until the campfire, where it goes on the shelf.
      // Sitting by the fire is the rest scene (after the fire is lit and the trophy shelved).
      const atRest = p("rest") > 0 && s.mode === "path";
      // The camp: the cold fire only shows once he is close enough to light it up. The first
      // time he arrives (until a restart) the page holds while he lights it with his flambeau,
      // the shelf appears in the firelight and he puts the trophy on it. That then stays so.
      // Until the fire is lit, the camp (grass, path, cold logs) shows only inside his light.
      const fire = document.querySelector<HTMLElement>("[data-campfire]");
      if (fire && !s.campLit) {
        const close = s.stops.rest !== undefined && d > s.stops.rest - 900;
        if (close || s.campLightOn) {
          s.campLightOn = close;
          // Each piece shows once his light reaches it (a fade, not a moving mask: cheap on phones).
          const reach = wide ? 130 : 96;
          for (const piece of s.campPieces) {
            const dx = Math.max(piece.left - s.x, 0, s.x - piece.right);
            const dy = Math.max(piece.top - s.y, 0, s.y - piece.bottom);
            const lit = close && Math.hypot(dx, dy) < reach;
            if (lit !== piece.el.hasAttribute("data-near")) piece.el.toggleAttribute("data-near", lit);
          }
        }
      }
      // In front of the fire: a line, then, by itself, he lights it, shelves the trophy and sits down.
      say("camp", reached("rest") && !s.campLit, now);
      if (reached("rest") && !s.campStarted && s.mode === "path" && !reduced && !s.jumping) playCamp();
      if (p("camp-light") >= 1 && !s.campLit) {
        s.campLit = true;
        fire?.setAttribute("data-lit", "");
        fire?.setAttribute("data-shelf-on", ""); // the shelf, now in the firelight
        say("lit", true, now);
        sfx.campfire();
      }
      if (p("camp-shelf") >= 1 && !s.campShelved) {
        s.campShelved = true;
        document.querySelector("[data-shelf]")?.setAttribute("data-filled", "");
        say("shelved", true, now);
        sfx.pickup();
      }
      if (reached("trophy")) s.trophyTaken = true;
      const collected = s.trophyTaken || s.campShelved;
      document.querySelector("[data-stop='trophy']")?.toggleAttribute("data-collected", collected);
      const onHead = s.trophyTaken && !s.campShelved;
      const torchHead = s.tier >= 3 && !atRest && onRoad; // put down while he sits by the fire, and not in the box
      if (torchHead !== s.torchHead) {
        s.torchHead = torchHead;
        setTorchHead(torchHead);
      }
      if (onHead !== s.trophy) {
        if (onHead && !s.trophy && !reached("rest")) {
          announce("+ trophy", now);
          if (!s.jumping) {
            sfx.levelUp();
            setSparkle((k) => k + 1);
          }
        }
        s.trophy = onHead;
        setHasTrophy(onHead);
      }

      // Bosses: ambush as he approaches, trade blows, then retreat off the road.
      const attacking = !reduced && now - s.fightAt < 260;
      let liveHp: number | null = null;
      let bossOnRoad = false;
      for (let m = 0; m < 3; m++) {
        const boss = document.querySelector<HTMLElement>(`[data-boss="${m}"]`);
        const stop = s.stops[`fight${m}`];
        if (!boss || stop === undefined) continue;
        const carcass = document.querySelector<HTMLElement>(`[data-carcass="${m}"]`);
        // Once beaten, a boss lies dead where it fell (seen only in his light) and stays dead.
        const at = s.carcassAt[m];
        const fallen = p(`fight${m}`) >= 1;
        // (No story: the LeetCode road looks as the finished story leaves it, every boss beaten.)
        const seen = reduced || (fallen && !!at && Math.hypot(at.cx - s.x, at.cy - s.y) < (wide ? 130 : 96) + at.w / 4);
        if (carcass && seen !== carcass.hasAttribute("data-near")) carcass.toggleAttribute("data-near", seen);
        if (s.complete || reduced) {
          boss.removeAttribute("data-appear");
          document.querySelector(`[data-solved="${m}"]`)?.setAttribute("data-show", "");
          continue;
        }
        // (A fight broken off half-way stays where it was: both keep the health they had, and
        // walking forward again resumes it.)
        const fought = p(`fight${m}`);
        // Health through a fight: it falls as the fight goes on and is settled when it ends.
        // (A fight abandoned half-way, by turning back, never happened.)
        const started = s.fightStart[m];
        if (fought > 0 && fought < 1) {
          if (started === null) s.fightStart[m] = s.hp;
        } else if (started !== null) {
          s.hp = fought >= 1 ? clamp(started - KNIGHT_DAMAGE[m]) : started;
          s.fightStart[m] = null;
        } else if (fought >= 1 && s.fightDone[m] === false) {
          s.hp = clamp(s.hp - KNIGHT_DAMAGE[m]); // won in one jump (e.g. dragging the scrollbar)
        }
        if (fought >= 1 && !s.fightDone[m] && !s.jumping) sfx.bossDown();
        s.fightDone[m] = fought >= 1;
        const fightHp = s.fightStart[m];
        if (fightHp !== null) liveHp = clamp(fightHp - KNIGHT_DAMAGE[m] * fought);
        // One boss at a time: the next only shows once the previous one is beaten.
        // A boss shows only once it is inside the circle of light around him.
        // (Distance both ways, from where it stands on the road to his feet.)
        const bossAt = s.bossAt[m];
        const inLight =
          !!bossAt &&
          Math.hypot(bossAt.cx - s.x, bossAt.bottom - s.y) < (wide ? 130 : 96) + bossAt.w / 4 + (boss.hasAttribute("data-appear") ? 24 : 0); // (no flicker at the edge)
        const near =
          (inLight || d >= stop - 1) &&
          (m === 0 || p(`fight${m - 1}`) >= 1) &&
          (s.forward || (fought > 0 && fought < 1)); // never shown while walking back
        if (near !== boss.hasAttribute("data-appear")) {
          boss.toggleAttribute("data-appear", near);
          if (near && !s.ambushed.has(m) && s.forward && fought <= 0 && !s.jumping) {
            // A battle cry as it comes into view; then he walks up to it and it answers.
            if (!reduced) {
              s.speechAt = stop; // it stays up while he walks to the boss
              setSpeech({ text: BATTLE_CRIES[m], key: now });
              window.clearTimeout(s.speechTimer);
              s.speechTimer = window.setTimeout(() => setSpeech(null), 2600);
            }
            approachBoss(m, boss); // walk up to it; it speaks once he is in front of it
          }
          if (near) s.ambushed.add(m);
          else s.ambushed.delete(m);
        }
        const beaten = fought >= 1;
        if (near && !beaten) bossOnRoad = true;
        boss.toggleAttribute("data-fled", beaten);
        // Once it has fled (the animation done), take it off the page entirely: nothing left to draw.
        if (beaten && !boss.hasAttribute("data-gone") && !boss.dataset.going) {
          boss.dataset.going = "1";
          window.setTimeout(() => {
            delete boss.dataset.going;
            if (boss.hasAttribute("data-fled")) boss.setAttribute("data-gone", "");
          }, 700);
        } else if (!beaten) boss.removeAttribute("data-gone");
        document.querySelector(`[data-solved="${m}"]`)?.toggleAttribute("data-show", beaten);
        boss.style.setProperty("--hp", String(Math.round((1 - fought) * 400) / 400));
        say(`fight${m}-won`, beaten, now);
        const inFight = attacking && fought > 0 && fought < 1 && d >= stop - 1;
        boss.toggleAttribute("data-hit", inFight && s.fightPhase === "knight");
        boss.toggleAttribute("data-attack", inFight && s.fightPhase === "boss");
      }

      // Once he has sat down by the fire he heals over time, wherever he goes from there.
      if (s.healing && s.hp < 1) s.hp = Math.min(1, s.hp + dt * (s.fastCamp ? FAST_HEAL_RATE : HEAL_RATE));
      const health = liveHp ?? s.hp;

      // The health bar appears with the first boss (when its "!" pops up) and stays across the
      // LeetCode road; beyond it, only while he is hurt.
      const inArena =
        s.stops.fight0 !== undefined &&
        (bossOnRoad || d >= s.stops.fight0 - 1 || (health < 1 && d >= s.stops.fight0 - (wide ? 320 : 200))) &&
        (s.stops.arenaEnd === undefined || d <= s.stops.arenaEnd);
      const pastArena = s.stops.arenaEnd !== undefined && d > s.stops.arenaEnd;
      const showHealth = !s.complete && (inArena || (pastArena && health < 1) || (s.healing && health < 1));
      const nextHealth = showHealth ? Math.round(health * 100) / 100 : null;
      // Fully healed: the story is complete (the health bar goes). From now on he just walks the road.
      if (!s.complete && s.healing && s.hp >= 1) {
        s.complete = true;
        s.fastCamp = false;
        s.hp = 1;
        sfx.heal();
        setSparkle((k) => k + 1);
        if (!reduced) {
          s.speechAt = s.lastD;
          setSpeech({ text: "Fully healed. Quest complete!", key: now });
          window.clearTimeout(s.speechTimer);
          s.speechTimer = window.setTimeout(() => setSpeech(null), 3600);
        }
      }
      if (nextHealth !== s.healthShown) {
        s.healthShown = nextHealth;
        setHealth(nextHealth);
      }
      // No camera without the story: the current pane is the one nearest the middle of the screen.
      if (reduced && s.panes.length) {
        const mid = window.scrollY + window.innerHeight / 2 - s.pageTop;
        const gapTo = (q: { top: number; bottom: number }) => (mid < q.top ? q.top - mid : mid > q.bottom ? mid - q.bottom : 0);
        s.pane = s.panes.reduce((best, q, i) => (gapTo(q) < gapTo(s.panes[best]) ? i : best), 0);
      }
      updateHud({ pane: s.pane, tier: s.tier, hp: Math.round(health * 100) / 100, complete: s.complete });

      // Animation state.
      const walking = !reduced && now - s.lastMove < 140;
      let next: HeroFrame;
      if (attacking && s.fightPhase === "knight" && !s.jumping) next = (["windup", "slash", "follow"] as const)[Math.floor(now / 100) % 3];
      else if (walking || s.jumping) next = (["walk0", "walk1", "walk2", "walk3"] as const)[Math.floor(now / (s.jumping ? 55 : Math.max(60, 130 / s.stride))) % 4];
      else if (atRest) next = Math.floor(now / 900) % 2 ? "sit1" : "sit0";
      else if (!reduced && now % 3400 < 140) next = "blink";
      else next = !reduced && Math.floor(now / 650) % 2 ? "idle1" : "idle0";
      setFrame((f) => (f === next ? f : next));

      // Place the sprite; sizes snap to whole multiples of the sprite grid.
      // Whole multiples of the sprite grid; in the box, never larger than the box.
      const size = Math.max(HERO_SIZE, (onRoad ? Math.round : Math.floor)(s.size / HERO_SIZE) * HERO_SIZE);
      const hurt = attacking && s.fightPhase === "boss";
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      // On the road he stands on it (feet on the road line); in the box he is centred.
      const top = onRoad ? s.y - size + size / HERO_SIZE : s.y - size / 2;
      el.style.transform = `translate(${Math.round(s.x - size / 2 + (hurt ? -3 : 0))}px, ${Math.round(top)}px)`;
      el.style.filter = s.dim < 1 ? `brightness(${s.dim})` : hurt ? "sepia(1) saturate(6) hue-rotate(-40deg)" : "";
      el.style.visibility = s.mode === "inside" ? "hidden" : "visible";
      // Near either edge, his bubble opens towards the middle of the page.
      // While a boss is on the road his bubble moves out of the way of the boss's (see CSS).
      el.toggleAttribute("data-boss-near", bossOnRoad);
      el.toggleAttribute("data-edge", !bossOnRoad && s.x > (container.current?.clientWidth ?? 0) - 170);
      el.toggleAttribute("data-edge-left", !bossOnRoad && s.x < 120);
      el.toggleAttribute("data-lit-road", onRoad && !atRest);

      const inner = art.current;
      if (inner) {
        const scaled = size * s.zoom;
        const half = HERO_SIZE / 2;
        const centreY = lerp(half, 9, (s.zoom - 1) / (FACE_ZOOM - 1));
        inner.style.width = `${scaled}px`;
        inner.style.height = `${scaled}px`;
        inner.style.left = `${Math.round(size / 2 - (half * scaled) / HERO_SIZE)}px`;
        inner.style.top = `${Math.round(size / 2 - (centreY * scaled) / HERO_SIZE)}px`;
      }

      // Only the stretch of road around him shows; it fades out in every direction.
      // The road is a small window that travels with him (a cheap, composited transform);
      // the circular fade is a fixed mask on that window. Hidden until the zoom is done.
      if (svg.current) {
        const r = wide ? 130 : 96;
        const box = String(r * 2);
        if (svg.current.getAttribute("width") !== box) {
          svg.current.setAttribute("width", box);
          svg.current.setAttribute("height", box);
        }
        const rx = Math.round(s.x);
        const ry = Math.round(s.y);
        if (rx !== s.roadX || ry !== s.roadY) {
          s.roadX = rx;
          s.roadY = ry;
          svg.current.style.transform = `translate(${rx - r}px, ${ry - r}px)`;
          svg.current.querySelector("[data-pan]")?.setAttribute("transform", `translate(${r - rx} ${r - ry})`);
        }
        svg.current.toggleAttribute("data-on", onRoad);
      }

      // Dialogue: a line disappears once he walks on (or back) from where he said it.
      if (s.speechAt !== null && !s.locked && Math.abs(d - s.speechAt) > (wide ? 170 : 120)) {
        s.speechAt = null;
        setSpeech(null);
      }
      for (const stop of ["stage4", "trophy", "hall"]) say(stop, reached(stop), now);
      s.lastD = d;

      // The camera: it holds the pane closest to him, centred, and glides to the next pane once
      // he is closer to it (never resting between two). A pane taller than the window follows
      // him within its edges. The last pane simply sits as low as the page goes.
      if (s.panes.length && !reduced) {
        const vh = window.innerHeight;
        const gap = (i: number) => {
          const q = s.panes[i];
          return s.y < q.top ? q.top - s.y : s.y > q.bottom ? s.y - q.bottom : 0;
        };
        if (!s.started) s.pane = 0;
        else {
          if (s.pane >= s.panes.length) s.pane = 0;
          let best = s.pane;
          for (let i = 0; i < s.panes.length; i++) if (gap(i) < gap(best)) best = i;
          if (best !== s.pane && (s.jumping ? gap(best) < gap(s.pane) : gap(best) + 24 < gap(s.pane))) s.pane = best;
        }
        const q = s.panes[s.pane];
        const h = q.bottom - q.top;
        const edge = 16;
        let top: number;
        if (!s.started) s.preAtEnd = true;
        if (h <= vh - 8) top = q.top + h / 2 - vh / 2;
        else {
          const lo = q.top - edge;
          const hi = q.bottom + edge - vh;
          if (!s.started) {
            if (Number.isNaN(s.preScroll)) s.preScroll = lo;
            s.preScroll = Math.min(hi, Math.max(lo, s.preScroll));
            s.preAtEnd = s.preScroll >= hi - 1;
            top = s.preScroll;
          } else {
            top = Math.min(hi, Math.max(lo, s.y - vh * 0.55));
            // Keep the knight visibly on screen as he leaves a tall pane (e.g. LeetCode on phones).
            if (s.y - top > vh * 0.78) top = s.y - vh * 0.78;
            if (s.y - top < vh * 0.22) top = s.y - vh * 0.22;
          }
        }
        const target = Math.min(s.maxScroll, Math.max(0, top + s.pageTop));
        // A critically damped spring: it starts gently, never overshoots, and is speed-capped.
        if (Number.isNaN(s.cam)) s.cam = window.scrollY;
        if (firstFrame) {
          s.cam = target;
          s.camV = 0;
        } else {
          const omega = s.jumping ? 15 : 5;
          const maxSpeed = s.jumping ? 14000 : CAMERA_MAX_SPEED;
          s.camV += (omega * omega * (target - s.cam) - 2 * omega * s.camV) * dt;
          s.camV = Math.max(-maxSpeed, Math.min(maxSpeed, s.camV));
          s.cam += s.camV * dt;
          if (Math.abs(target - s.cam) < 0.5 && Math.abs(s.camV) < 5) {
            s.cam = target;
            s.camV = 0;
          }
        }
        const want = Math.round(s.cam);
        if (want !== Math.round(window.scrollY)) instantScroll(want);
      }
    };

    /* ----------------------------------------------------- gate input */

    let lastBeat = -1;
    const setGate = (gate: Gate, value: number) => {
      const before = p(gate.id);
      const next = oneWay(gate) ? Math.max(before, clamp(value)) : clamp(value);
      progress.set(gate.id, next);
      if (gate.fight !== undefined && next !== before) {
        s.fightAt = performance.now();
        const beat = Math.floor(next * 12);
        // Trade blows: mostly the knight, every third beat the boss strikes back.
        s.fightPhase = beat % 3 === 2 ? "boss" : "knight";
        if (beat !== lastBeat && !s.jumping) {
          lastBeat = beat;
          if (s.fightPhase === "knight") {
            sfx.slash();
            const crit = beat % 4 === 0;
            const dmg = crit ? `CRIT -${(gate.fight + 1) * 24}` : `-${(gate.fight + 1) * 12}`;
            const popId = performance.now() + Math.random();
            setDmgPop({ id: popId, text: dmg, crit });
            window.setTimeout(() => setDmgPop((cur) => (cur?.id === popId ? null : cur)), 520);
          } else {
            sfx.hit();
          }
          // Subtle stepped micro-shake on the boss arena when trading blows with the dragon.
          if (gate.fight === 2 && !reduced) {
            const arena = document.querySelector<HTMLElement>(".boss-road");
            if (arena) {
              arena.classList.remove("arena-shake");
              void arena.offsetWidth;
              arena.classList.add("arena-shake");
            }
          }
        }
      }
    };

    const instantScroll = (top: number) => window.scrollTo({ top, behavior: "instant" as ScrollBehavior });

    /* ------------------------------------------------ ↓ / ↑ waypoints */

    // The whole story as one line: scrolling down the page and playing each held scene (zoom,
    // walks across, fights, resting) in order. "Story position" counts both, in px.
    const storyNow = () => s.story;

    /** Story position of the point on the road `d` px along (before any scene held there). */
    const storyAt = (d: number) => {
      let at = 0;
      for (const item of s.track) {
        if (item.kind === "scroll") {
          if (d >= item.d1) at += item.s1 - item.s0;
          else return at + Math.max(0, d - item.d0);
        } else if (item.d1 > item.d0) {
          if (d >= item.d1) at += item.length;
          else return at + (Math.max(0, d - item.d0) / (item.d1 - item.d0)) * item.length;
        } else if (d > item.d0) at += item.length;
        else return at;
      }
      return at;
    };

    /** Puts the story at a position: scrolls the page and sets every held scene to match.
        Walking back, fights are left alone (they never replay backwards; walking back past
        a boss resets its fight, as with scrolling). */
    const seek = (target: number, backwards: boolean) => {
      let left = target; // story still to account for; negative once past the target
      for (const item of s.track) {
        if (item.kind === "gate") {
          const value = clamp(left / item.length);
          if (!(backwards && !replaysBackwards(item)) && value !== p(item.id)) setGate(item, value);
        }
        left -= lengthOf(item);
      }
      s.story = target;
    };

    /** Where ↓ stops, in story order: on the road, each stage, the trophy, the T-junction,
        where the first boss comes into view, then in front of and after each fight, where
        the road turns to grass, and the campfire. */
    const waypoints = (dir: 1 | -1) => {
      const list: { at: number; d: number; fight?: boolean }[] = [{ at: ZOOM_LENGTH, d: 0 }];
      const add = (d: number | undefined, fight = false) => d !== undefined && list.push({ at: storyAt(d) + (fight ? FIGHT_LENGTH : 0), d, fight });
      for (const stop of ["stage1", "stage2", "stage3", "stage4", "trophy", "hall"]) add(s.stops[stop]);
      if (dir > 0) {
        for (let m = 0; m < 3; m++) {
          add(s.stops[`fight${m}`]); // in front of the boss
          add(s.stops[`fight${m}`], true); // the fight itself
        }
      } else {
        // Walking back: where he fought each boss (it lies dead beside the road now).
        for (let m = 2; m >= 0; m--) add(s.stops[`fight${m}`]);
      }
      // The campfire: in front of it, then (forwards, the first time only) light it and shelve
      // the trophy, then rest until healed.
      const rest = s.stops.rest;
      if (rest !== undefined) {
        const front = storyAt(rest);
        list.push({ at: front, d: rest });
        // Then one step: light the fire, shelve the trophy and sit down to rest.
        if (dir > 0 && s.campShelved) list.push({ at: front + 2 * CAMP_STEP + REST_LENGTH, d: rest, fight: true });
      }
      return list.sort((a, b) => a.at - b.at || a.d - b.d);
    };

    /** Distance along the road of the point at x on the stretch running across at height y. */
    const distanceAtX = (x: number, y: number) => {
      let d = 0;
      for (let i = 1; i < s.points.length; i++) {
        const a = s.points[i - 1];
        const b = s.points[i];
        const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
        if (Math.abs(a.y - y) < 2 && Math.abs(b.y - y) < 2 && (x - a.x) * (x - b.x) <= 0) return d + Math.abs(x - a.x);
        d += length;
      }
      return undefined;
    };

    /** Where a track item starts, in story position. */
    const startOf = (target: Item) => {
      let at = 0;
      for (const item of s.track) {
        if (item === target) return at;
        at += item.kind === "scroll" ? item.s1 - item.s0 : item.length;
      }
      return at;
    };

    /** Once the story is complete, ↓ / ↑ go a section at a time: the face in the box, then each
        section with him on its stretch of road and the section in the middle of the screen
        (across a road that runs sideways, the middle of it), then sitting by the fire. */
    const sectionStops = () => {
      const list = [0];
      const total = s.track.reduce((sum, item) => sum + lengthOf(item), 0);
      const roadLength = s.track.length ? s.track[s.track.length - 1].d1 : 0;
      const goblin = s.carcassAt[1];
      const row = s.stopPoint.fight1;
      for (const q of s.panes.slice(1, -1)) {
        if (goblin && row && row.y > q.top && row.y < q.bottom) {
          const d = distanceAtX(goblin.cx - (s.pathSize === 72 ? 70 : 48), row.y);
          if (d !== undefined) {
            list.push(storyAt(d));
            continue;
          }
        }
        // The middle of the stretch of road inside this pane.
        let enter = -1;
        let leave = -1;
        for (let d = 0; d <= roadLength; d += 4) {
          const y = pointAt(d).y;
          if (y >= q.top && y <= q.bottom) {
            if (enter < 0) enter = d;
            leave = d;
          }
        }
        if (enter >= 0) list.push(storyAt((enter + leave) / 2));
      }
      list.push(total);
      return [...new Set(list.map((at) => Math.round(at)))].sort((a, b) => a - b);
    };

    const wide = () => s.pathSize === 72;

    let autoplay = 0;
    let autoTarget: number | null = null;
    let autoTargetD: number | null = null;
    /** Starts the story over: back to the face in the box, full health, nothing fought, and the
        camera glides back up to the start screen. */
    const restart = () => {
      autoplay++;
      autoTarget = null;
      autoTargetD = null;
      s.locked = false;
      s.jumping = false;
      s.fastCamp = false;
      s.story = 0;
      s.pane = 0;
      s.preScroll = NaN;
      progress.clear();
      s.hp = 1;
      s.fightStart = [null, null, null];
      s.fightDone = [false, false, false];
      s.campLit = s.campShelved = s.complete = s.trophyTaken = s.started = s.campStarted = s.healing = false;
      window.dispatchEvent(new Event("journey-restart"));
      s.tier = 0;
      setTier(0);
      s.said.clear();
      document.querySelectorAll("[data-carcass]").forEach((c) => c.removeAttribute("data-near"));
      const fire = document.querySelector("[data-campfire]");
      for (const name of ["data-lit", "data-shelf-on", "data-near"]) fire?.removeAttribute(name);
      document.querySelector("[data-shelf]")?.removeAttribute("data-filled");
      setHasTrophy(false);
      s.trophy = false;
    };
    journey.restart = restart;
    /** "Start quest": unfreezes the page and plays the opening (zoom out, onto the road). */
    journey.start = () => {
      if (s.started) return;
      s.started = true;
      if (reduced) return void document.getElementById("work")?.scrollIntoView();
      walkTo(ZOOM_LENGTH);
    };

    /** The track item at a story position, with where it starts. */
    const itemAt = (at: number) => {
      let start = 0;
      for (const item of s.track) {
        const length = item.kind === "scroll" ? item.s1 - item.s0 : item.length;
        if (at < start + length) return { item, start };
        start += length;
      }
      return { item: s.track[s.track.length - 1], start };
    };

    /** Walks the story to a position at a steady pace (fights back are skipped over at once). */
    /** When the walk under way last stepped. A walk redirected mid-stride (every scroll event
        does that) carries on from there: starting the clock afresh each time would lose the time
        since the last frame, so the faster the input came, the slower he went. */
    let walkStepAt = 0;
    const walkTo = (target: number, done?: () => void, overridePace?: number, run = 1) => {
      const token = ++autoplay;
      const underway = autoTarget !== null;
      autoTarget = target;
      let at = storyNow();
      let last = underway ? walkStepAt : performance.now();
      const step = () => {
        if (token !== autoplay) return;
        const now = performance.now();
        const dt = Math.min(0.05, (now - last) / 1000);
        last = walkStepAt = now;
        const back = target < at;
        const { item, start } = itemAt(back ? at - 0.01 : at);
        if (back && item?.kind === "gate" && !replaysBackwards(item)) at = start; // these don't replay
        if (!back && item?.kind === "gate" && oneWay(item) && p(item.id) > 0) at = Math.min(target, Math.max(at, start + p(item.id) * item.length)); // resume (or skip, if done)
        const slow = !overridePace && item?.kind === "gate" && !back && !s.complete ? CAMP_PACE[item.id] : undefined; // the camp, the first time through
        const base = overridePace ?? slow ?? (item?.kind === "gate" ? (item.fight !== undefined ? PACE.fight : item.id === "zoom" ? PACE.zoom : PACE.walk) : PACE.walk);
        // Scrolled hard, he runs, but only where he would walk: fights, the opening zoom and the
        // camp keep their own pace, so nothing is skipped.
        const running = run > 1 && base === PACE.walk && !overridePace && !slow;
        const pace = running ? base * run : base;
        s.stride = running ? run : 1;
        at = back ? Math.max(target, at - pace * dt) : Math.min(target, at + pace * dt);
        seek(at, back);
        s.lastInput = now;
        if (at !== target) requestAnimationFrame(step);
        else {
          s.stride = 1;
          autoTarget = null;
          autoTargetD = null;
          done?.();
        }
      };
      step();
    };

    /** Jump directly to a section (0..5), sprinting the knight along the road at high speed. */
    journey.jumpTo = (section: number) => {
      if (reduced) {
        document.querySelectorAll<HTMLElement>(".frame")[section]?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
        return;
      }
      const go = () => {
        s.layoutOk = layout();
        if (!s.track.length) return;
        // Leave any open door cleanly before jumping.
        ++s.doorAbort;
        if (s.insideDoor) {
          s.insideDoor.setOpen(null);
          s.insideDoor.onExited();
          s.insideDoor = null;
        }
        s.mode = "path";
        s.dim = 1;
        s.locked = false;
        s.fastCamp = false;
        setSpeech(null);

        const stopBySection = [undefined, "stage1", "trophy", "hall", "fight0", "rest"] as const;
        const stopName = stopBySection[section];
        const total = s.track.reduce((sum, item) => sum + lengthOf(item), 0);
        let target = 0;
        if (section > 0) {
          const d = stopName ? s.stops[stopName] : undefined;
          target =
            section >= 5 && s.complete
              ? total
              : d !== undefined
              ? storyAt(d)
              : section >= 5
              ? total
              : ZOOM_LENGTH;
          if (!s.started) {
            s.started = true;
            window.dispatchEvent(new Event("journey-start"));
          }
        } else if (!s.started) {
          s.preScroll = 0;
          return;
        }

        const finish = () => {
          s.jumping = false;
          if (section === 5 && !s.complete) playCamp(true);
        };
        const dist = Math.abs(target - storyNow());
        if (dist < 1) {
          finish();
          return;
        }
        const fastPace = Math.max(8000, dist / 0.35);
        s.jumping = true;
        autoTargetD = null;
        walkTo(target, finish, fastPace);
      };

      if (!s.layoutOk) s.layoutOk = layout();
      if (!s.track.length) {
        // Start screen still booting: finish revealing it so road anchors mount, then jump.
        window.dispatchEvent(new Event("journey-start"));
        requestAnimationFrame(() => requestAnimationFrame(go));
        return;
      }
      go();
    };

    journey.keyStep = (dir) => {
      if (reduced) return false;
      if (s.locked || autoTarget !== null || !s.started || s.mode !== "path" || !s.track.length) return true; // one at a time; nothing before the start
      const now = autoTarget ?? storyNow();
      if (s.complete) {
        const stops = sectionStops();
        const target = dir > 0 ? stops.find((at) => at > now + 1) : [...stops].reverse().find((at) => at < now - 1);
        if (target !== undefined) walkTo(target);
        return true;
      }
      // Sitting by the fire, ↑ first stands him up.
      if (dir < 0 && p("rest") > 0 && s.stops.rest !== undefined && autoTarget === null) {
        autoTargetD = s.stops.rest;
        walkTo(storyAt(s.stops.rest) + 2 * CAMP_STEP);
        return true;
      }
      const list = waypoints(dir);
      // Back: the nearest waypoint actually behind him on the road (fights don't replay).
      const here = autoTargetD ?? s.lastD;
      const next =
        dir > 0
          ? list.find((w) => w.at > now + 1)
          : [...list].reverse().find((w) => !w.fight && (w.d < here - 2 || (w.d === 0 && here > 0.5 && now > ZOOM_LENGTH + 1)));
      const target = next ? next.at : dir < 0 ? 0 : null;
      if (target === null) return true; // nothing further: stay put, but don't scroll the page
      autoTargetD = next ? next.d : 0;
      walkTo(target);
      return true;
    };

    /** At the campfire, once: the page holds while he lights the fire and shelves the trophy
        (each with its line), then he sits down and starts healing, and input is free again.
        When reached via the hamburger menu (`fast = true`), the whole campfire sequence runs
        rapidly so he shelves the trophy, sits down, and restores full health right away. */
    playCamp = (fast = false) => {
      const rest = s.stops.rest;
      if (rest === undefined) return;
      s.campStarted = true;
      s.fastCamp = fast;
      s.locked = true;
      const front = storyAt(rest);
      const stepPace = fast ? 1200 : undefined;
      const restPace = fast ? 2400 : undefined;
      walkTo(
        front + 2 * CAMP_STEP + 1,
        () => {
          s.healing = true;
          s.locked = false;
          walkTo(front + 2 * CAMP_STEP + REST_LENGTH, undefined, restPace);
        },
        stepPace
      );
    };

    /** A boss has just come into view ahead: he walks up to it (input held), then it speaks. */
    approachBoss = (m: number, boss: HTMLElement) => {
      const stop = s.stops[`fight${m}`];
      const talk = () => {
        boss.setAttribute("data-talk", "");
        window.setTimeout(() => boss.removeAttribute("data-talk"), 2800);
      };
      if (stop === undefined || reduced || s.lastD >= stop - 1) return talk();
      s.locked = true;
      autoTargetD = null;
      walkTo(storyAt(stop), () => {
        s.locked = false;
        talk();
      });
    };

    journey.clampScroll = (_from, to) => to;

    /* ----------------------------------------------------------- doors */

    const tween = async (to: Point, speed: number, token: number) => {
      const from = { ...s.doorPos };
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const duration = reduced ? 0 : (distance / speed) * 1000;
      const start = performance.now();
      while (token === s.doorAbort) {
        const t = duration ? clamp((performance.now() - start) / duration) : 1;
        s.doorPos = { x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t) };
        if (t >= 1) return true;
        await new Promise(requestAnimationFrame);
      }
      return false;
    };

    const fade = async (to: number, token: number) => {
      const steps = reduced ? 1 : 4;
      const from = s.dim;
      for (let i = 1; i <= steps && token === s.doorAbort; i++) {
        s.dim = lerp(from, to, i / steps);
        await sleep(reduced ? 0 : 90);
      }
      return token === s.doorAbort;
    };

    const floorY = () => s.stopPoint.hall?.y ?? s.doorPos.y;

    /** Out of the door, down to the floor, and (optionally) back along it to the road. */
    const walkOut = async (door: InsideDoor, token: number, toRoad: boolean) => {
      door.setOpen(door.index);
      await sleep(reduced ? 0 : 160);
      if (!(await fade(1, token))) return false;
      if (!(await tween({ x: s.doorPos.x, y: floorY() }, 240, token))) return false;
      door.setOpen(null);
      door.onExited();
      if (toRoad) {
        if (!(await tween({ x: s.pathPoint.x, y: floorY() }, 320, token))) return false;
        if (!(await tween(s.pathPoint, 320, token))) return false;
      }
      return true;
    };

    /** Any attempt to scroll while he's inside a door: hold the page and bring him back. */
    const exitDoor = async () => {
      const door = s.insideDoor;
      if (s.mode !== "inside" || !door || s.locked) return;
      s.locked = true;
      s.insideDoor = null;
      s.mode = "door";
      const token = ++s.doorAbort;
      await walkOut(door, token, true);
      s.mode = "path";
      s.dim = 1;
      s.locked = false;
    };

    journey.enterDoor = async ({ index, door, setOpen, onEntered, onExited }) => {
      if (!s.stopPoint.hall || s.locked) return onEntered();
      const token = ++s.doorAbort;
      const doorRect = door.getBoundingClientRect();
      const here = container.current?.getBoundingClientRect() ?? { left: s.origin.left, top: s.origin.top }; // (the camera may have moved)
      const doorX = doorRect.left + doorRect.width / 2 - here.left;
      const doorY = doorRect.bottom - here.top - 4; // his feet at the threshold

      if (s.mode === "path") s.doorPos = { x: s.x, y: s.y };
      const previous = s.insideDoor;
      s.insideDoor = null;
      s.mode = "door";

      if (previous) {
        if (!(await walkOut(previous, token, false))) return;
      } else if (!(await tween({ x: s.doorPos.x, y: floorY() }, 300, token))) return; // onto the hall floor
      if (!(await tween({ x: doorX, y: floorY() }, 320, token))) return;
      setOpen(index);
      sfx.door();
      await sleep(reduced ? 0 : 220);
      if (!(await tween({ x: doorX, y: doorY }, 160, token))) return;
      if (!(await fade(0, token))) return;
      setOpen(null);
      s.mode = "inside";
      s.insideDoor = { index, door, setOpen, onExited };
      onEntered();
    };

    /* ----------------------------------------------------------- input */

    const normalise = (event: WheelEvent) =>
      event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * window.innerHeight : event.deltaY;

    /** Scrolling doesn't move the page directly: it tells him where to head, and he walks there.
        A gentle scroll walks him; scrolling hard (a fast trackpad swipe, a spun wheel, a flick)
        breaks him into a run, up to RUN_MAX times his pace, and lets him head further ahead. */
    const RUN_MAX = 2.75;
    const scrollWalk = (delta: number) => {
      if (!s.track.length) return;
      // How hard: the scroll asked for over roughly the last quarter of a second.
      const t = performance.now();
      s.push = s.push * Math.exp(-(t - s.pushAt) / 250) + Math.abs(delta);
      s.pushAt = t;
      const run = Math.min(RUN_MAX, Math.max(1, 1 + (s.push - 300) / 400));
      const now = storyNow();
      const total = s.track.reduce((sum, item) => sum + (item.kind === "scroll" ? item.s1 - item.s0 : item.length), 0);
      const base = autoTarget ?? now;
      const reach = 360 * run;
      const target = Math.max(0, Math.min(total, now + reach, Math.max(now - reach, base + delta)));
      autoTargetD = null;
      if (Math.abs(target - now) > 0.5) walkTo(target, undefined, undefined, run);
    };

    /** The quest starts the way the start button starts it. */
    const startQuest = () => {
      if (s.started || !s.track.length || !journey.start) return;
      window.dispatchEvent(new Event("journey-start")); // (the start screen shows its button as running)
      journey.start();
    };

    /** Before the start, scrolling moves through a start screen taller than the window; scrolling
        on down past its end starts the quest, rather than doing nothing. */
    const PULL_TO_START = 160;
    const preStart = (delta: number) => {
      s.preScroll += delta;
      if (delta <= 0 || !s.preAtEnd) return void (s.pull = 0);
      s.pull += delta;
      if (s.pull > PULL_TO_START) {
        s.pull = 0;
        startQuest();
      }
    };

    /** Scroll input once the story is under way. */
    const onScrollInput = (delta: number) => {
      if (s.locked || s.jumping || s.mode === "door") return;
      if (s.mode === "inside") return void exitDoor();
      scrollWalk(delta);
    };

    const onWheel = (event: WheelEvent) => {
      if (reduced) return;
      if (event.target instanceof Element && event.target.closest("[data-nav-menu]")) return;
      event.preventDefault();
      if (!s.started) return preStart(normalise(event));
      onScrollInput(normalise(event));
    };

    // Touch: the finger drags him along, and a flick carries on after it lifts, as a native
    // fling would. The flick's speed comes from the last tenth of a second of the drag.
    let touchY = 0;
    let touchOnMenu = false;
    let samples: { t: number; y: number }[] = [];
    const TOUCH_GAIN = 1.5;
    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? 0;
      touchOnMenu = event.target instanceof Element && !!event.target.closest("[data-nav-menu]");
      samples = [{ t: performance.now(), y: touchY }];
    };
    const onTouchMove = (event: TouchEvent) => {
      if (touchOnMenu) return;
      const yNow = event.touches[0]?.clientY ?? 0;
      const delta = touchY - yNow;
      touchY = yNow;
      const t = performance.now();
      samples.push({ t, y: yNow });
      samples = samples.filter((sample) => t - sample.t < 100);
      if (reduced) return;
      event.preventDefault();
      if (!s.started) return preStart(delta);
      onScrollInput(delta * TOUCH_GAIN);
    };
    const onTouchEnd = () => {
      if (reduced || touchOnMenu || samples.length < 2) return;
      const first = samples[0];
      const last = samples[samples.length - 1];
      samples = [];
      if (performance.now() - last.t > 60) return; // (the finger stopped before lifting: no flick)
      const velocity = (first.y - last.y) / Math.max(16, last.t - first.t); // px per ms, + is down the page
      if (Math.abs(velocity) < 0.3) return;
      const fling = velocity * 320; // how far a native fling at that speed roughly coasts
      if (!s.started) return preStart(fling);
      onScrollInput(fling * TOUCH_GAIN);
    };

    // Konami code easter egg: ↑ ↑ ↓ ↓ ← → ← → b a → Verified Hero golden aura!
    const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let konamiIdx = 0;

    // Capture phase: runs before the section-jump keys (which handle ↓ / ↑ gates themselves).
    const onKey = (event: KeyboardEvent) => {
      if (getHud().terminalOpen) return;
      const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (k === KONAMI[konamiIdx]) {
        konamiIdx++;
        if (konamiIdx === KONAMI.length) {
          konamiIdx = 0;
          const nextGod = !getHud().godMode;
          updateHud({ godMode: nextGod });
          sfx.konami();
          setSparkle((n) => n + 1);
          setSpeech({
            text: nextGod ? "sudo chmod +x /dev/godmode!" : "godmode disabled.",
            key: performance.now(),
            kind: "gain",
          });
          window.clearTimeout(s.speechTimer);
          s.speechTimer = window.setTimeout(() => setSpeech(null), 2800);
        }
      } else {
        konamiIdx = k === KONAMI[0] ? 1 : 0;
      }

      if (!SCROLL_KEYS.has(event.key)) return;
      if (reduced) return;
      if (event.target instanceof Element && event.target.closest("button, a, input, textarea") && (event.key === " " || event.key === "Enter")) return;
      const down = event.key === "ArrowDown" || event.key === "PageDown" || (event.key === " " && !event.shiftKey);
      if (!s.started) {
        event.preventDefault();
        event.stopImmediatePropagation();
        // ↓, Page Down and Space go on through the start screen, then start the quest.
        if (!down) return;
        if (s.preAtEnd) startQuest();
        else s.preScroll += window.innerHeight * 0.6;
        return;
      }
      // Home and End: the start, and the save point (as the status bar's first and last buttons).
      if ((event.key === "Home" || event.key === "End") && s.mode === "path" && !s.locked) {
        event.preventDefault();
        event.stopImmediatePropagation();
        journey.jumpTo?.(event.key === "Home" ? 0 : 5);
        return;
      }
      if (s.locked || s.mode !== "path") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (s.mode === "inside") exitDoor();
        return;
      }
      const dir = event.key === "PageDown" || (event.key === " " && !event.shiftKey) ? 1 : event.key === "PageUp" || (event.key === " " && event.shiftKey) ? -1 : 0;
      if (dir && journey.keyStep?.(dir)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    let pigeonId = 0;
    journey.sendPigeon = () => {
      if (reduced) return;
      const id = ++pigeonId;
      sfx.pigeon();
      setPigeons((list) => [...list, { id, x: s.x, y: s.y - s.size * 0.8 }]);
      setSpeech({ text: "Pigeon away!", key: performance.now() });
      window.clearTimeout(s.speechTimer);
      s.speechTimer = window.setTimeout(() => setSpeech(null), 2200);
      window.setTimeout(() => setPigeons((list) => list.filter((pg) => pg.id !== id)), 1800);
    };

    const onResize = () => (s.layoutAt = -Infinity);
    window.addEventListener("resize", onResize);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey, { capture: true });
    // The page only moves with the camera: no native scrolling (or scrollbar) while it runs.
    const root = document.documentElement;
    if (!reduced) root.style.overflow = "hidden";
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      autoplay++;
      journey.enterDoor = null;
      journey.sendPigeon = null;
      journey.keyStep = null;
      journey.restart = null;
      journey.start = null;
      journey.jumpTo = null;
      journey.clampScroll = null;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey, { capture: true });
      root.style.overflow = "";
    };
  }, [container]);

  const healthColor = health === null ? "" : health > 0.5 ? "#00e436" : health > 0.25 ? "#ffa300" : "#ff004d";

  return (
    <>
      {/* The road: cobblestones on a pebbly dirt verge. Drawn in page coordinates inside a
          small window that follows the knight, so only the stretch around him is painted. */}
      <svg ref={svg} aria-hidden className={`road pointer-events-none absolute left-0 top-0 z-10 ${cv ? "hidden" : ""}`} shapeRendering="crispEdges">
        <RoadDefs />
        <RoadLayers />
      </svg>

      <div
        ref={sprite}
        aria-hidden
        className={`hero-sprite pointer-events-none absolute left-0 top-0 z-40 ${cv ? "hidden" : visible ? "spawn" : "invisible"} ${godMode ? "god-mode" : ""}`}
      >
        <span className="torch-aura" aria-hidden />
        {sparkle > 0 && (
          <div key={sparkle} className="sparkle-burst" aria-hidden>
            <span className="sp sp-1" />
            <span className="sp sp-2" />
            <span className="sp sp-3" />
            <span className="sp sp-4" />
            <span className="sp sp-5" />
            <span className="sp sp-6" />
          </div>
        )}
        {dmgPop && (
          <div
            key={dmgPop.id}
            className={`dmg-pop label pointer-events-none absolute left-[115%] top-[12%] whitespace-nowrap ${
              dmgPop.crit ? "text-pico-yellow" : "text-fg"
            }`}
          >
            {dmgPop.text}
          </div>
        )}
        <div className="absolute bottom-[92%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-0.5">
          {health !== null && (
            <div className="health-pop h-[9px] w-12 border border-fg bg-bg p-px sm:h-[11px] sm:w-16">
              <div className="h-full" style={{ width: `${health * 100}%`, background: healthColor }} />
            </div>
          )}
          {/* Carried on his head: the trophy, with the flambeau to its right. */}
          {(hasTrophy || torchHead) && frame !== "windup" && (
            <div className="flex items-end gap-1">
              {hasTrophy && (
                <div className="w-[18px]">
                  <PixelArt sprite={trophySmall} scale={1} className="h-auto w-full" />
                </div>
              )}
              {torchHead && (
                <div className="w-[9px]">
                  <PixelArt sprite={torchSmall} scale={1} interval={160} className="h-auto w-full" />
                </div>
              )}
            </div>
          )}
        </div>
        {floats.map((f, i) => (
          <div key={f.id} className="absolute left-[78%] top-[2%]" style={{ marginTop: -i * 14 }}>
            <p className="float-up label whitespace-nowrap" style={{ color: f.text === "+ health" ? "#00e436" : "#ffec27" }}>
              {f.text}
            </p>
          </div>
        ))}
        {speech && (
          <div key={`speech-${speech.key}`} className={`bubble knight-bubble ${speech.kind === "gain" ? "gain-bubble" : ""}`} style={{ "--n": speech.text.length } as React.CSSProperties}>
            <span>{speech.text}</span>
          </div>
        )}

        {frame === "slash" && (
          <div className="slash-fx absolute left-[88%] top-[30%] w-[34%]">
            <PixelArt sprite={slash} scale={1} className="h-auto w-full" />
          </div>
        )}
        {/* Clipping window: the face close-up at first, the whole body once zoomed out. */}
        <div className="absolute inset-0 overflow-hidden">
          <div ref={art} className="absolute left-0 top-0 h-full w-full">
            <PixelArt sprite={hero[tier][frame]} scale={1} className="h-full w-full" />
          </div>
        </div>
      </div>

      {pigeons.map((pg) => (
        <div key={pg.id} aria-hidden className="pigeon pointer-events-none absolute z-40 w-10 sm:w-12" style={{ left: pg.x, top: pg.y }}>
          <PixelArt sprite={pigeon} scale={1} interval={110} className="h-auto w-full" />
        </div>
      ))}
    </>
  );
};
