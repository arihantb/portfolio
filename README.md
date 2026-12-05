# Portfolio

Personal website of **Arihant Bedagkar**, a research scientist at TCS Research and PhD student at IIT Bombay.

A minimal black-and-white site with 8-bit pixel type and PICO-8 colour accents, built with React, TypeScript, Vite and Tailwind CSS.

The page tells a small story along a road that runs from section to section, through lanes kept clear of the content. The start screen is a character sheet (the work, plus side quests off the clock) with a close-up of a villager's face in the "player 1" box. The page stays put until you press "start quest" (once, until a restart); then the face zooms out, then, with a flicker, he teleports onto the road just below the box ("Let's begin the quest!") carrying a flambeau, and walks down the quest log (work history), picking up what lies on the road at each stage: a satchel of books, a sword, a shield, armour (once the shield takes his free hand, the flambeau rides on his head). He picks up the trophy in the writing section, and the projects are arched doors in a castle wall, lit by flambeaux and standing on a branch of the road: click one and he walks in. In the LeetCode section one road runs across with three bosses on it, a slime, a goblin and a dragon for easy, medium and hard; each comes into view only once it is inside his circle of light; he shouts a battle cry, walks up to it, and it answers. A health bar appears over his head with the first boss, the bosses hit back, and when a boss falls its bar moves into a "problems solved" list beside the player stats (825/978 easy, and so on). A fight broken off half-way stays where it was (both keep the health they had) and resumes when he walks back to it. Once beaten, a boss stays dead: it lies where it fell beside the road (seen only in his light), and walking back never brings it back for another fight. Health only changes in fights and by the fire. Near the end the cobbles give out and the path turns to grass, leading into a grassy camp clearing: he reaches the campfire save point with a sliver of health, stops in front of it, lights the cold logs with his flambeau, puts the trophy on the shelf that appears in the firelight (with room for future papers), and rests until fully healed. That completes the story, and it only plays once: afterwards he stays a knight with all his gear, the fire stays lit, the trophy stays on the shelf, and scrolling just walks him along the road, and ↓ / ↑ go a section at a time, each centred on screen. R restarts the story; each contact button sends a carrier pigeon. Characters speak in small typewriter speech bubbles along the way, pick-ups (+ sword, + health …) float up as text, and only the stretch of road around him is visible.

How scrolling works: the page is a camera. Scrolling (wheel, touch, ↓ / ↑) doesn't move the page; it tells the adventurer where to head, and he walks there at a steady pace however hard you flick, so nothing can be skipped. The camera holds the section ("pane") closest to him, centred on screen, while he walks; once he is closer to the next pane it glides there (a speed-capped spring, never resting between two panes). A pane taller than the window follows him within its edges, and the last pane (contact) sits as low as the page goes. The page stays on the start screen until "start quest" is pressed, and the start screen fits one screen on phones and desktops alike. ↓ walks him to the next checkpoint (each stage, the trophy, the T-junction, in front of and through each fight, in front of the campfire, where the rest of the ending plays by itself); ↑ walks him back one. A key press is ignored until he has reached the checkpoint. R restarts. (With reduced motion the page scrolls normally and the story is skipped.) The keyboard prompts are hidden on touch screens.

LeetCode stats and problem notes update themselves: see [Automatic updates](#automatic-updates).

## Pages

| Route                  | What it shows                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `/`                    | Character sheet, then quest log (work), writing, projects (doors), LeetCode grid, contact       |
| `/leetcode/:id`        | A LeetCode problem, with my notes read live from the [notes repo](https://github.com/arihantb/notes) |
| `/patterns`            | Index of algorithm notes                                                                        |
| `/patterns/:category`  | Graphs, number theory, data structures, strings, geometry, algebra: explanation plus Python code |

Old `/problem/leetcode/:id` links redirect to `/leetcode/:id`.

## Tech stack

- [React 18](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Vite 5](https://vitejs.dev) for the dev server and builds
- [Tailwind CSS](https://tailwindcss.com) (+ the typography plugin for notes)
- Fonts: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) for headings; [Departure Mono](https://departuremono.com) (pixel monospace, SIL OFL 1.1, self-hosted in `public/fonts/`) for everything else
- Animation: one scroll-driven loop (`src/lib/scroll.ts`), CSS steps for the pixel feel, and two small canvases (LeetCode grid, starfield); no animation library
- Pixel art is plain text rows rendered as SVG: the adventurer is generated from layered parts in `src/lib/hero.ts` (idle/breathe/blink, 4-frame walk, 3-frame sword attack, sitting); monsters, doors, campfire and pigeon are in `src/lib/sprites.ts`. Drawn from scratch, in the spirit of classic pixel-art sprite packs.
- [React Router](https://reactrouter.com) for the secondary pages
- [react-markdown](https://github.com/remarkjs/react-markdown) with GFM and [KaTeX](https://katex.org) for solution notes; [Mermaid](https://mermaid.js.org) for diagrams (loaded only when a note has one)
- [react-syntax-highlighter](https://github.com/react-syntax-highlighter/react-syntax-highlighter) (Prism) for code

## Prerequisites

- **Node.js 26 LTS** (older versions are past end of life)
- **npm** (comes with Node)
- **Git**
- **Python 3** (optional, only to run the algorithm-notes tests)

Check your versions:

```bash
node -v
npm -v
```

### NixOS / Nix users

The repo includes a `shell.nix`, so you don't need to install Node globally:

```nix
{ pkgs ? import <nixpkgs> { } }:

pkgs.mkShell {
  packages = [ pkgs.nodejs_26 ];

  shellHook = ''
    echo "Node $(node -v) · npm $(npm -v)"
  '';
}
```

From the project root, enter the shell, then follow the steps below as usual:

```bash
nix-shell
npm ci
npm run dev
```

Your nixpkgs channel must provide `nodejs_26` (nixos-unstable, or a NixOS release from late 2026 onwards). If `nix-shell` reports `attribute 'nodejs_26' missing`, either update your channel or point the shell at unstable for this project only:

```bash
nix-shell -I nixpkgs=channel:nixos-unstable
```

## Installation

```bash
git clone git@github.com:arihantb/portfolio.git
cd portfolio
npm ci          # installs the exact versions from package-lock.json
```

Use `npm install` instead of `npm ci` if you're adding or upgrading dependencies.

## Running locally

```bash
npm run dev
```

Then open <http://localhost:5173>. The page reloads automatically as you edit files.

To make the dev server reachable from other devices on your network (e.g. a phone):

```bash
npm run dev -- --host
```

## Building for production

```bash
npm run build     # type-checks with tsc, then bundles into dist/
npm run preview   # serves the built dist/ locally at http://localhost:4173
```

`dist/` is a static site that any static host can serve.

## Scripts

| Command                            | Description                                            |
| ---------------------------------- | ------------------------------------------------------ |
| `npm run dev`                      | Start the Vite dev server with hot reload              |
| `npm run build`                    | Type-check and create a production build               |
| `npm run preview`                  | Serve the production build locally                     |
| `npm run sync`                     | Refresh LeetCode stats and the notes index (see below) |
| `python3 scripts/test-patterns.py` | Test every snippet on the algorithm pages              |

## Automatic updates

**Problem notes** are read straight from GitHub in the visitor's browser: the list of notes from the GitHub API and each note from `raw.githubusercontent.com`. A note pushed to `Study/Leetcode/Leetcode Solutions/` in [arihantb/notes](https://github.com/arihantb/notes) appears on the site on the next page load, with no rebuild. Name notes `<number>. <Title>.md` (as you already do).

Obsidian syntax is converted for the web: `![[image.png]]` loads the image from `Assets/Study/Leetcode/`, `[[33. Search in Rotated Sorted Array]]` links to `/leetcode/33`, other `[[wikilinks]]` render as plain text (add page mappings in `wikiTargets` in `src/lib/leetcode.ts`), and ` ```mermaid ` blocks are drawn as diagrams.

**LeetCode stats** can't be fetched from a browser (LeetCode blocks cross-site requests), so a GitHub Action, `.github/workflows/sync.yml`, runs `npm run sync` every 3 hours and commits `src/data/` only when something changed. If your host (Netlify, Vercel, …) deploys on every push, the site updates on its own.

- Without any secret, new solves are picked up from LeetCode's public "recent accepted submissions" list (the last 20), which is plenty at this frequency.
- For a full resync, add your LeetCode session cookie as a repository secret named `LEETCODE_SESSION` (Settings → Secrets and variables → Actions). Session cookies expire, so this is optional.
- You can also start a run by hand: Actions → "Sync LeetCode stats and notes" → Run workflow.

To sync locally:

```bash
npm run sync
```

It writes three files:

- `src/data/leetcode-summary.json`: solved count and ranking (tiny; loaded with the homepage)
- `src/data/leetcode.json`: the full catalogue with a solved flag per problem (~350 KB; loaded on demand)
- `src/data/notes-index.json`: the notes list, used only if the GitHub API is unreachable or rate-limited

For a full local resync, put your cookie in `.env.local` (git-ignored); it is only read by the sync script and never ends up in the site:

```bash
# .env.local
LEETCODE_SESSION=...   # browser devtools → Application → Cookies → leetcode.com
LEETCODE_CSRF=...      # the csrftoken cookie, optional
```

## Customising content

- **About-me paragraphs:** `src/pages/Home.tsx`
- **Work, writing, projects, links:** `src/content.ts`
- **Résumé:** replace `public/resume.pdf` (LaTeX source in `resume/resume.tex`)
- **Colours and fonts:** `tailwind.config.cjs`; animation CSS lives in `src/index.css`
- **Character-sheet stats:** `stats` in `src/pages/Home.tsx`
- **Pixel art:** one character per pixel in PICO-8 colours. The adventurer (`src/lib/hero.ts`) is assembled from parts per tier (head, torso, sleeves, legs, sword, shield, cape), so every tier shares the same animations.
- **Boss encounters:** `src/components/BossFight.tsx` (positions along the road, sizes and each boss's line). The knight's lines are `LINES` in `src/components/Journey.tsx`. How much scrolling a fight or the zoom takes, and how much damage each boss does, are constants at the top of `src/components/Journey.tsx`.
- **Project doors:** icon, colour and short name per project in `doorStyle` in `src/pages/Home.tsx`
- **The road:** a polyline through elements marked `data-road="<order>"`; corners turn down-then-across (or across-then-down with `data-turn="h"`). Elements that are also `data-stop` mark the start, stages, trophy, hall, fights and rest. Keep anchors in the lanes (`pl-[48px] sm:pl-[72px]` / `pr-…`) so the road never crosses content.
- **Scroll animation:** add `className="step"` to any block inside a `<Frame>` to have it appear and disappear with scroll

### Editing algorithm notes

Notes live in `src/data/patterns.ts`. After changing a snippet, run:

```bash
python3 scripts/test-patterns.py
```

It extracts every snippet and checks it against brute force on random inputs.

## Project structure

```
.
├── index.html                # HTML entry: fonts, meta tags, theme set before first paint
├── shell.nix                 # Nix development shell (Node 26)
├── .github/workflows/
│   └── sync.yml              # scheduled LeetCode + notes sync
├── public/                   # Served as-is: favicon, résumé, fonts, _redirects
├── resume/                   # LaTeX source of the résumé
├── scripts/
│   ├── sync-stats.mjs        # npm run sync
│   └── test-patterns.py      # tests for the algorithm snippets
└── src/
    ├── main.tsx, App.tsx     # bootstrap and routes
    ├── index.css             # base styles, animation keyframes, syntax colours
    ├── content.ts            # ← most site content
    ├── pages/                # Home, LeetCodeProblem, Patterns, PatternCategory, NotFound
    ├── components/           # Journey (the adventurer), BossFight, Frame (window), PixelArt,
    │                         # Typewriter, Starfield, LeetCodeGrid, CodeBlock, Markdown, PageShell
    ├── lib/                  # scroll engine, keyboard nav, hero + sprites, LeetCode + notes loaders
    └── data/                 # synced LeetCode data and notes index (JSON), algorithm notes
```

## Deployment

The site is a client-side single-page app, so the host must send unknown paths to `index.html`. Otherwise deep links like `/patterns` return 404.

**Netlify:** build command `npm run build`, publish directory `dist`. The included `public/_redirects` already handles deep links.

**Vercel:** framework preset “Vite”. Add a `vercel.json` with a rewrite of `/(.*)` to `/index.html`.

**GitHub Pages:** set `base: "/portfolio/"` in `vite.config.ts`. Pages has no rewrite support, so copy `dist/index.html` to `dist/404.html` after building.

## License

[MIT](LICENSE) © Arihant Bedagkar
