import { CSSProperties, MouseEvent, useEffect, useRef, useState } from "react";
import { getHud, NAV_SECTIONS, subscribeHud } from "../lib/hud";
import { nearestStop, usePageProgress } from "../lib/progress";
import { journey } from "./Journey";

/** Goes to a section: with the story, the adventurer sprints there; without, the page scrolls. */
export const goToSection = (index: number) => {
  if (journey.jumpTo) journey.jumpTo(index);
  else document.querySelectorAll<HTMLElement>(".frame")[index]?.scrollIntoView({ behavior: "smooth" });
};

/**
 * A progress rail down the right edge, in the page's side padding (so it never covers content):
 * one pixel node per section, placed where that section sits on the page, and a fill showing
 * how far down the page you are. It stands in for the scrollbar the story hides: click a node
 * to go to that section, or the track to go to the nearest one. Tablets and up; on phones the
 * status bar carries the same information.
 */
export const ProgressRail = () => {
  const { at, stops } = usePageProgress();
  const [pane, setPane] = useState(getHud().pane);
  useEffect(() => subscribeHud((hud) => setPane(hud.pane)), []);
  const track = useRef<HTMLDivElement>(null);

  const current = NAV_SECTIONS[pane] ?? NAV_SECTIONS[0];
  const onTrack = (event: MouseEvent) => {
    const box = track.current?.getBoundingClientRect();
    if (!box || !stops.length) return;
    goToSection(nearestStop(stops, (event.clientY - box.top) / box.height));
  };

  return (
    <nav
      aria-label="Sections"
      className="progress-rail fixed bottom-[56px] right-[3px] top-[96px] z-40 hidden w-[14px] sm:block"
    >
      {/* The track: clicking anywhere on it goes to the nearest section. */}
      <div ref={track} onClick={onTrack} className="absolute inset-y-0 left-1/2 w-[10px] -translate-x-1/2 cursor-pointer">
        <span aria-hidden className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-ghost" />
        <span
          aria-hidden
          className="absolute left-1/2 top-0 w-[2px] -translate-x-1/2"
          style={{ height: `${at * 100}%`, background: current.color }}
        />
      </div>

      {stops.map((stop, i) => {
        const section = NAV_SECTIONS[i];
        if (!section) return null;
        const state = i === pane ? "current" : stop <= at + 0.001 ? "passed" : "ahead";
        return (
          <button
            key={section.label}
            type="button"
            onClick={() => goToSection(i)}
            aria-label={`Section ${i + 1} of ${NAV_SECTIONS.length}: ${section.short}`}
            aria-current={i === pane ? "location" : undefined}
            data-state={state}
            className="rail-node group absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ top: `${stop * 100}%`, "--c": section.color } as CSSProperties}
          >
            <span aria-hidden className="rail-dot block" />
            {/* "3/6 ▶ projects", to its left, while the node is hovered or focused. */}
            <span aria-hidden className="rail-label label pointer-events-none absolute right-[18px] top-1/2 -translate-y-1/2 whitespace-nowrap">
              <span className="text-faint">
                {i + 1}/{NAV_SECTIONS.length}
              </span>{" "}
              ▶ {section.short}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
