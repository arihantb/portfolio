# Site of the Year checklist

Work through these one at a time. Tick a box (`[x]`) when the item is done and verified.

## 1. Usability

- [x] **1.1 Skip the story.** "skip the story → plain cv" on the start screen from the first frame, `[STORY:ON/OFF]` in the status bar, remembered across visits; `/?cv` links open straight in CV mode; the face stays in the player box; no villager or road in CV mode, LeetCode bosses shown beaten and the solved list filled in.
- [x] **1.2 Scroll feel.** Fast scrolling no longer slows him down (walk clock bug), scrolling hard breaks into a run (up to 2.75×, fights/zoom/camp keep their pace), touch flicks coast, scrolling or ↓ / Space / Page Down on the start screen starts the quest, Home / End jump to start / save point. (Scrollbar: see 1.3.)
- [x] **1.3 Progress indicator.** Clickable rail down the right edge (tablet and up): a node per section placed where it sits on the page, a fill for how far you are, `4/6 ▶ projects` on hover; click a node or the track to go there. Phones: `5/6 ▶ ~/leetcode` in the status bar and a progress line along its top.
- [x] **1.4 Deep links.** Every section has an anchor (`#about`, `#work`, `#writing`, `#projects`, `#leetcode`, `#contact`; `#top` too): links open there in both modes (the knight sprints there in story mode), hash changes on the page go there, and the address bar follows the section being read. Also: the scrollbar is hidden on the home page (the rail replaces it), and the start screen no longer stalls when the page leaves it within its first second.
- [x] **1.5 Sections fade as they leave.** Every section's content fades out in steps as it leaves through the top, like the start screen.

## 2. Content

- [ ] **2.1 Project case studies.** Each door opens a short case study: problem, image/GIF, what you did, result. *Room layout built (`story` in `src/content.ts`: problem / approach / result / media / links); waiting on the write-ups and images.*
- [ ] **2.2 Missing project links.** Add links (or a demo/screenshot) for Cube Ninja and Voice prescription.
- [ ] **2.3 Data Mapping Co-Pilot room.** Its own door/room with a diagram, the ~40% result and the ICSE SEIP paper.
- [ ] **2.4 Current research room.** The PhD work on explainable tree ensembles.
- [x] **2.5 Copy fixes.** "puzzles (rubicks)" → "Rubik's cube"; dropped the repeated "exactly" in the bio. Kept "Linux paglu" on purpose.

## 3. Technical craft

- [x] **3.1 Absolute `og:image` / `twitter:image` URLs** (https://portfolio-c2e3.onrender.com).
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

- [x] **5.1 Commit the current work** (about 18 modified or untracked files).
- [ ] **5.2 Short custom domain.**
- [ ] **5.3 Submit** to Awwwards, CSSDA and One Page Love.
- [ ] **5.4 Share** on Hacker News ("Show HN") and r/webdev, with the showcase GIF.
