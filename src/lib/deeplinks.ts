import { useEffect } from "react";
import { journey } from "../components/Journey";
import { NAV_SECTIONS, subscribeHud } from "./hud";
import { prefersReducedMotion, storyOff } from "./motion";

/** The section a `#hash` names (`#top` is the start screen too), or null. */
const sectionFor = (hash: string) => {
  const id = decodeURIComponent(hash.replace(/^#/, ""));
  if (!id) return null;
  if (id === "top") return 0;
  const index = NAV_SECTIONS.findIndex((section) => section.id === id);
  return index < 0 ? null : index;
};

/** With the story, he sprints there (as from the status bar); without, the page goes there. */
const goTo = (index: number, instant: boolean) => {
  if (!storyOff() && journey.jumpTo) return journey.jumpTo(index);
  document
    .getElementById(NAV_SECTIONS[index].id)
    ?.scrollIntoView({ behavior: instant || prefersReducedMotion() ? "auto" : "smooth" });
};

/**
 * Links to sections of the home page, both ways:
 *  - /#projects (and so on, see NAV_SECTIONS) opens the page at that section, and a hash change
 *    while on the page (a pasted link, the back button) goes there too;
 *  - the address bar follows the section being read, so a copied link shares the spot. It is
 *    replaced, not pushed: reading the page doesn't fill the back button's history.
 */
export const useDeepLinks = () => {
  useEffect(() => {
    const timers: number[] = [];
    const initial = sectionFor(window.location.hash);

    if (initial === null) {
      // (Arriving from another page: start at the top, not where that page was scrolled to.)
      if (storyOff()) window.scrollTo(0, 0);
    } else {
      // Once the page has laid itself out (fonts, the start screen booting in); without the
      // story, once more after it settles, as sections grow when their content loads.
      const land = () => goTo(initial, true);
      requestAnimationFrame(() => requestAnimationFrame(land));
      if (storyOff()) timers.push(window.setTimeout(land, 900));
    }

    const onHash = () => {
      const index = sectionFor(window.location.hash);
      if (index !== null) goTo(index, false);
    };
    window.addEventListener("hashchange", onHash);

    // The address bar: left alone until a linked section has been reached (or a few seconds
    // have passed), so the start screen doesn't wipe the link before the page gets there.
    let following = initial === null;
    if (!following) timers.push(window.setTimeout(() => (following = true), 4000));
    let shown = -1;
    const unsubscribe = subscribeHud(({ pane }) => {
      if (!following) {
        if (pane !== initial) return;
        following = true;
      }
      if (pane === shown) return;
      shown = pane;
      const url = new URL(window.location.href);
      url.hash = pane > 0 && NAV_SECTIONS[pane] ? NAV_SECTIONS[pane].id : "";
      const next = url.hash ? url.href : url.href.replace(/#$/, "");
      if (next !== window.location.href) window.history.replaceState(window.history.state, "", next);
    });

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener("hashchange", onHash);
      unsubscribe();
    };
  }, []);
};
