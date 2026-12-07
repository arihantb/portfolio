import { useEffect, useState } from "react";
import { getHud, NAV_SECTIONS, subscribeHud, TIER_NAMES, toggleCrt, toggleTerminal } from "../lib/hud";
import { prefersReducedMotion, setStorySkipped, useStorySkipped } from "../lib/motion";
import { usePageProgress } from "../lib/progress";
import { isSfxEnabled, onSfxChange, toggleSfx } from "../lib/sfx";
import { journey } from "./Journey";

/**
 * Persistent bottom Linux Tiling-WM (i3bar/tmux) × RPG HUD status bar.
 * Shows clickable workspaces on desktop, compact active section on phones,
 * live adventurer class/HP, and quick toggles for SFX, CRT scanlines, and the shell.
 */
export const StatusBar = () => {
  const [hud, setHud] = useState(getHud());
  const [sfxOn, setSfxOn] = useState(isSfxEnabled());
  const skipped = useStorySkipped();
  const reduced = prefersReducedMotion();
  const { at } = usePageProgress();

  useEffect(() => subscribeHud(setHud), []);
  useEffect(() => onSfxChange(setSfxOn), []);

  const active = NAV_SECTIONS[hud.pane] ?? NAV_SECTIONS[0];
  const hpBlocks = Math.max(0, Math.min(5, Math.round(hud.hp * 5)));
  const hpColor = hud.hp > 0.5 ? "#00e436" : hud.hp > 0.25 ? "#ffa300" : "#ff004d";

  return (
    <aside
      data-nav-menu
      aria-label="System and RPG status bar"
      className="fixed inset-x-0 bottom-0 z-50 flex h-[28px] items-center justify-between border-t-2 border-ghost bg-bg/95 px-2 font-pixel text-[7px] uppercase tracking-wider text-dim backdrop-blur-[2px] sm:h-[30px] sm:px-4 sm:text-[8px]"
    >
      {/* Phones: how far down the page, as a line along the top edge (wider screens have the rail). */}
      <span
        aria-hidden
        className="absolute -top-[2px] left-0 h-[2px] w-full origin-left sm:hidden"
        style={{ transform: `scaleX(${at})`, background: active.color }}
      />
      {/* Left: Workspace switcher on desktop, active workspace pill on phones. */}
      <div className="flex min-w-0 items-center gap-1">
        <div className="hidden items-center gap-1 lg:flex">
          {NAV_SECTIONS.map((sec) => {
            const isCurrent = sec.index === hud.pane;
            return (
              <button
                key={sec.label}
                type="button"
                onClick={() => journey.jumpTo?.(sec.index)}
                className={`flex items-center gap-1.5 px-1.5 py-1 ${
                  isCurrent
                    ? "bg-fg text-bg"
                    : "text-dim hover:bg-ghost hover:text-fg"
                }`}
              >
                <span
                  aria-hidden
                  className="inline-block h-1.5 w-1.5 shrink-0"
                  style={{ background: isCurrent ? "#000" : sec.color }}
                />
                <span>
                  {sec.index + 1}:{sec.short}
                </span>
              </button>
            );
          })}
        </div>
        <span className="flex items-center gap-1.5 truncate text-fg lg:hidden">
          <span aria-hidden className="inline-block h-1.5 w-1.5 shrink-0" style={{ background: active.color }} />
          <span className="truncate">
            <span className="text-faint">
              {active.index + 1}/{NAV_SECTIONS.length} ▶
            </span>{" "}
            {active.label}
          </span>
        </span>
      </div>

      {/* Right: Live RPG class, HP indicator, and Linux quick toggles. */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* The adventurer's level and health: only while there is an adventurer. */}
        {!(skipped || reduced) && (
          <>
            <span className="hidden text-pico-yellow sm:inline">
              {TIER_NAMES[hud.tier]}
              {hud.godMode ? " ★" : ""}
            </span>
            <span className="hidden items-center gap-1 md:flex" title={`HP ${Math.round(hud.hp * 100)}%`}>
              <span className="text-faint">HP</span>
              <span style={{ color: hpColor }} aria-label={`Health ${Math.round(hud.hp * 100)} percent`}>
                {"█".repeat(hpBlocks)}
                <span className="text-ghost">{"█".repeat(5 - hpBlocks)}</span>
              </span>
            </span>
          </>
        )}
        <button
          type="button"
          onClick={() => toggleSfx()}
          className={`px-1 py-0.5 ${sfxOn ? "text-pico-green" : "text-faint hover:text-fg"}`}
          title="Toggle 8-bit chiptune sound effects"
          aria-pressed={sfxOn}
        >
          [SFX:{sfxOn ? "ON" : "OFF"}]
        </button>
        {/* Story or plain CV (with reduced motion there is only the CV). */}
        {!reduced && (
          <button
            type="button"
            onClick={() => setStorySkipped(!skipped)}
            className={`px-1 py-0.5 ${skipped ? "text-faint hover:text-fg" : "text-pico-orange"}`}
            title={skipped ? "Play the story: walk the adventurer through the page" : "Skip the story: scroll the page like a plain CV"}
            aria-pressed={!skipped}
          >
            [STORY:{skipped ? "OFF" : "ON"}]
          </button>
        )}
        <button
          type="button"
          onClick={() => toggleCrt()}
          className={`hidden px-1 py-0.5 sm:inline-block ${hud.crt ? "text-pico-blue" : "text-faint hover:text-fg"}`}
          title="Toggle retro CRT scanlines"
          aria-pressed={hud.crt}
        >
          [CRT:{hud.crt ? "ON" : "OFF"}]
        </button>
        <button
          type="button"
          onClick={() => toggleTerminal()}
          className={`px-1.5 py-0.5 ${
            hud.terminalOpen
              ? "bg-pico-green text-bg"
              : "border border-faint text-fg hover:border-fg hover:bg-fg hover:text-bg"
          }`}
          title="Open interactive Linux shell (/ or Ctrl+K)"
          aria-expanded={hud.terminalOpen}
        >
          &gt;_
        </button>
      </div>
    </aside>
  );
};
