# Site of the Year checklist

Work through these one at a time. Tick a box (`[x]`) when the item is done and verified.

## 1. Usability

- [ ] **1.1 Skip the story.** A visible "skip the story / just show me the CV" button on the start screen that switches to plain scrolling (reuse the reduced-motion mode).
- [ ] **1.2 Scroll feel.** Trackpad momentum, mobile fling, the scrollbar and Page Down all feel responsive under the scroll takeover.
- [ ] **1.3 Progress indicator.** Show where you are and how far is left (e.g. `3/6 ▸ projects`).
- [ ] **1.4 Deep links.** `/#work`, `/#contact` etc. land in the right place while the story is running.

## 2. Content

- [ ] **2.1 Project case studies.** Each door opens a short case study: problem, image/GIF, what you did, result.
- [ ] **2.2 Missing project links.** Add links (or a demo/screenshot) for Cube Ninja and Voice prescription.
- [ ] **2.3 Data Mapping Co-Pilot room.** Its own door/room with a diagram, the ~40% result and the ICSE SEIP paper.
- [ ] **2.4 Current research room.** The PhD work on explainable tree ensembles.
- [ ] **2.5 Copy fixes.** "puzzles (rubicks)" → "Rubik's cube"; the last bio sentence uses "exactly" twice; decide whether to keep "Linux paglu".

## 3. Technical craft

- [ ] **3.1 Absolute `og:image` / `twitter:image` URLs.**
- [ ] **3.2 Canonical link** in `index.html`.
- [ ] **3.3 JSON-LD `Person` schema** (with links to GitHub, LinkedIn, Google Scholar/ORCID).
- [ ] **3.4 `robots.txt` and `sitemap.xml`.**
- [ ] **3.5 Prerender** `/`, `/patterns`, `/patterns/:category` and `/leetcode/:id` so crawlers and link previews see real content.
- [ ] **3.6 Real 404s.** Bad URLs stop returning 200 (currently `/* /index.html 200` in `public/_redirects`).
- [ ] **3.7 Self-host Press Start 2P** and drop the Google Fonts requests.
- [ ] **3.8 Bundle size.** Load `leetcode.json` (340 KB) as static JSON or split it per problem; shrink the ~460 KB problem-page chunk.
- [ ] **3.9 Sound off by default**, with a visible mute toggle.
- [ ] **3.10 Accessibility.** `aria-hidden` on decorative sprites, a text alternative for speech bubbles, visible pixel-style focus outlines, contrast check of the PICO colours on black.
- [ ] **3.11 Lighthouse audit.** Run it and fix what it reports (target 95+ in every category).

## 4. Delight

- [ ] **4.1 Pixel boot screen / BIOS-style loader** that hides font and asset loading.
- [ ] **4.2 Optional chiptune loop and footstep sounds**, with a mute key.
- [ ] **4.3 Mobile-first experience.** Portrait layout, tap to walk, swipe between sections.
- [ ] **4.4 More easter eggs.** Konami code, more terminal commands.
- [ ] **4.5 New Game+** after the campfire (e.g. a speedrun timer).
- [ ] **4.6 Trophy shelf slots** for upcoming papers.
- [ ] **4.7 Bosses that level up** as more LeetCode problems are solved.
- [ ] **4.8 Showcase GIF/video** of the full quest.

## 5. Launch

- [ ] **5.1 Commit the current work** (about 18 modified or untracked files).
- [ ] **5.2 Short custom domain.**
- [ ] **5.3 Submit** to Awwwards, CSSDA and One Page Love.
- [ ] **5.4 Share** on Hacker News ("Show HN") and r/webdev, with the showcase GIF.
