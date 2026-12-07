import { CSSProperties } from "react";
import { useLeetCodeSummary } from "../lib/leetcode";
import { dragon, goblin, slime, Sprite } from "../lib/sprites";
import { PixelArt } from "./PixelArt";

/**
 * One road across the section with three bosses standing on it: slime, goblin,
 * dragon (easy, medium, hard). components/Journey walks the knight up to each,
 * drives the fight from scrolling and drains the boss's health to zero. When a
 * boss falls, its bar moves into the "problems solved" list on the right,
 * stacked one below the other.
 */

interface Boss {
  name: string;
  level: "easy" | "medium" | "hard";
  sprite: Sprite;
  color: string;
  /** Where the boss stands along the road (centre, as a fraction of the width). */
  at: number;
  /** Sprite width on mobile / desktop in px. */
  width: [number, number];
  idle: string;
  line: string;
}

export const bosses: Boss[] = [
  { name: "slime", level: "easy", sprite: slime, color: "#00e436", at: 0.3, width: [48, 64], idle: "hop", line: "Blub! Easy ones first?" },
  { name: "goblin", level: "medium", sprite: goblin, color: "#ffa300", at: 0.55, width: [48, 64], idle: "", line: "Medium problems bite back!" },
  { name: "dragon", level: "hard", sprite: dragon, color: "#ff004d", at: 0.8, width: [72, 120], idle: "hover", line: "Hard mode, knight. ROAR!" },
];

/** "Problems solved": each boss's bar lands here once it is beaten (beside the player stats). */
export const SolvedPanel = () => {
  const summary = useLeetCodeSummary();
  return (
    <div className="flex flex-col items-end gap-2" aria-label="Problems solved">
      <p className="label text-dim">problems solved</p>
      {bosses.map((boss, m) => {
        const { solved, total } = summary[boss.level];
        return (
          <div key={boss.name} data-solved={m} className="solved-row flex items-center gap-2">
            <span className="text-[0.65rem] tabular-nums text-dim sm:text-[0.75rem]">
              {solved}/{total} {boss.level}
            </span>
            <div className="h-2.5 w-20 border border-faint bg-ghost p-px sm:w-32">
              <div className="h-full" style={{ width: `${(solved / total) * 100}%`, background: boss.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const BossFight = () => (
  <div className="boss-road relative mt-6 h-[154px] [--gap:56px] [--half:24px] [--lane:48px] sm:h-[178px] sm:[--gap:84px] sm:[--half:36px] sm:[--lane:72px]">
    {/* The road row. */}
    <div className="absolute inset-x-0 bottom-[30px] h-0">
      {bosses.map((boss, m) => {
        const w = "var(--w)";
        const vars = { "--w-sm": `${boss.width[0]}px`, "--w-lg": `${boss.width[1]}px`, "--c": boss.color } as CSSProperties;
        return (
          <div key={boss.name} className="contents [--w:var(--w-sm)] sm:[--w:var(--w-lg)]" style={vars}>
            {/* Where the knight stops to fight: just left of the boss. */}
            <span
              data-road={60 + m}
              data-stop={`fight${m}`}
              className="absolute h-0 w-0"
              style={{ left: `calc(${boss.at * 100}% - ${w} / 2 - 6px - var(--half))` }}
            />
            {/* Once the story is complete, the boss lies dead where it fell, on the far side of the road. */}
            <div
              data-carcass={m}
              aria-hidden
              className={`carcass carcass-${boss.name} absolute z-10 -translate-x-1/2`}
              style={{ left: `${boss.at * 100}%`, bottom: "16px", width: `calc(${w} * 0.75)` }}
            >
              <PixelArt sprite={Array.isArray(boss.sprite[0]) ? (boss.sprite[0] as string[]) : boss.sprite} /* the dead don't move */ scale={1} className="h-auto w-full" />
            </div>
            <div
              data-boss={m}
              className="encounter absolute z-20 -translate-x-1/2 -translate-y-full"
              style={{ left: `${boss.at * 100}%`, width: w, "--hp": 1 } as CSSProperties}
            >
              <div className="boss-info absolute bottom-full left-1/2 mb-2 flex w-max -translate-x-1/2 flex-col items-center gap-1">
                <p className="label" style={{ color: boss.color }}>{boss.name}</p>
                <div className="h-2 border border-faint bg-ghost p-px" style={{ width: `max(${w}, 44px)` }}>
                  <div className="hp-fill h-full" style={{ background: boss.color }} />
                </div>
              </div>
              <div className={`bubble boss-bubble ${m === bosses.length - 1 ? "boss-bubble-end" : ""}`} style={{ "--n": boss.line.length } as CSSProperties}>
                <span>{boss.line}</span>
              </div>
              <div className="boss-art">
                <div className={`monster-art ${boss.idle}`}>
                  <PixelArt sprite={boss.sprite} scale={1} interval={m === 2 ? 380 : 520} className="h-auto w-full" />
                </div>
              </div>
            </div>
          </div>
        );
      })}
      {/* The road leaves the section down the right-hand lane. */}
      <span data-road={63} data-stop="arenaEnd" className="absolute right-[var(--half)] h-0 w-0" />
    </div>
  </div>
);
