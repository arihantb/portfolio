/**
 * Lightweight shared state for the Linux Tiling-WM × RPG HUD, CRT mode,
 * Konami god-mode, and interactive terminal overlay.
 */

export interface NavSection {
  /** The section's anchor: /#projects links to it. */
  id: string;
  label: string;
  short: string;
  color: string;
  index: number;
}

export const NAV_SECTIONS: NavSection[] = [
  { id: "about", label: "~/arihant", short: "arihant", color: "#00e436", index: 0 },
  { id: "work", label: "~/quest_log", short: "quest_log", color: "#00e436", index: 1 },
  { id: "writing", label: "~/writing", short: "writing", color: "#ffec27", index: 2 },
  { id: "projects", label: "~/projects", short: "projects", color: "#ff77a8", index: 3 },
  { id: "leetcode", label: "~/leetcode", short: "leetcode", color: "#29adff", index: 4 },
  { id: "contact", label: "~/save_point", short: "save_point", color: "#ffa300", index: 5 },
];

export const TIER_NAMES = [
  "LVL 0 VILLAGER",
  "LVL 1 APPRENTICE",
  "LVL 2 SWORDSMAN",
  "LVL 3 SOLDIER",
  "LVL 4 KNIGHT",
];

export const ICSE_BIBTEX = `@inproceedings{bedagkar2025llm,
  title     = {LLM Driven Smart Assistant for Data Mapping},
  author    = {Bedagkar, Arihant and others},
  booktitle = {2025 IEEE/ACM 47th International Conference on Software Engineering: Software Engineering in Practice (ICSE-SEIP)},
  year      = {2025},
  url       = {https://icse2025-seip.hotcrp.com/doc/icse2025-seip-paper150.pdf}
}`;

export interface HudSnapshot {
  pane: number;
  tier: number;
  hp: number;
  complete: boolean;
  godMode: boolean;
  crt: boolean;
  terminalOpen: boolean;
}

let snapshot: HudSnapshot = {
  pane: 0,
  tier: 0,
  hp: 1,
  complete: false,
  godMode: false,
  crt: false,
  terminalOpen: false,
};

const listeners = new Set<(state: HudSnapshot) => void>();

export const getHud = () => snapshot;

export const updateHud = (patch: Partial<HudSnapshot>) => {
  let changed = false;
  for (const key of Object.keys(patch) as (keyof HudSnapshot)[]) {
    if (snapshot[key] !== patch[key]) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((fn) => fn(snapshot));
};

export const subscribeHud = (fn: (state: HudSnapshot) => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export const setCrt = (on: boolean) => {
  if (typeof document !== "undefined") {
    document.documentElement.toggleAttribute("data-crt", on);
  }
  updateHud({ crt: on });
};

export const toggleCrt = () => {
  setCrt(!snapshot.crt);
  return snapshot.crt;
};

export const setTerminalOpen = (open: boolean) => {
  updateHud({ terminalOpen: open });
};

export const toggleTerminal = () => {
  setTerminalOpen(!snapshot.terminalOpen);
  return snapshot.terminalOpen;
};
