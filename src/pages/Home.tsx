import {
  CSSProperties,
  Fragment,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Frame } from "../components/Frame";
import { journey, Journey } from "../components/Journey";
import { LeetCodeGrid } from "../components/LeetCodeGrid";
import { PixelArt } from "../components/PixelArt";
import { ProgressRail } from "../components/ProgressRail";
import { hero } from "../lib/hero";
import { Starfield } from "../components/Starfield";
import { StatusBar } from "../components/StatusBar";
import { Terminal } from "../components/Terminal";
import { Typewriter } from "../components/Typewriter";
import { CaseStudy, email, links, projects, resumeUrl, work, writing } from "../content";
import { ICSE_BIBTEX, NAV_SECTIONS, toggleTerminal } from "../lib/hud";
import { useSectionKeys } from "../lib/keyboard";
import { prefersReducedMotion, setStorySkipped, storyOff, useStorySkipped } from "../lib/motion";
import { useDeepLinks } from "../lib/deeplinks";
import { useScrollScene } from "../lib/scroll";
import { sfx } from "../lib/sfx";
import {
  armourItem,
  brain,
  campfire,
  campfireUnlit,
  cube,
  door,
  microphone,
  page,
  satchelItem,
  sconce,
  shelf,
  shieldItem,
  Sprite,
  swordItem,
  trophy,
  weather,
} from "../lib/sprites";

const PICO = {
  green: "#00e436",
  yellow: "#ffec27",
  pink: "#ff77a8",
  blue: "#29adff",
  orange: "#ffa300",
  red: "#ff004d",
  lavender: "#83769c",
};

const External = ({
  href,
  children,
  className = "link",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) => (
  <a href={href} target="_blank" rel="noreferrer" className={className}>
    {children}
  </a>
);

const boot = (i: number) => ({ "--i": i }) as CSSProperties;

/* ------------------------------------------------------------------ about */

const stats: [string, string][] = [
  ["class", "Research Scientist"],
  ["guild", "TCS Research · Pune"],
  ["quest", "PhD, Computer Science · IIT Bombay"],
  [
    "skills",
    "formal methods (synthesis, repair, verification) · explainable AI · verification in ML",
  ],
];

/** The face in the "player 1" box in CV mode: idle, breathing, now and then a blink. */
const faceFrames = [hero[0].idle0, hero[0].idle1, hero[0].idle0, hero[0].idle1, hero[0].blink];

/** A few lines about me, typed out under the player box. */
const aboutMe =
  "I started out as a software engineer and moved into a PhD in formal methods. " +
  "My work is about making AI systems verifiably safe, fair and transparent. " +
  "I build AI that writes code, and pair it with formal checks for robustness and fairness, so there are mathematical guarantees where the stakes are high. " +
  "I've built decision-support systems for banks, for things like loan approvals, where accountability matters most. " +
  "Above all, I believe people deserve clarity: they should always know exactly what an AI system is doing and that is what I strive to build.";

/** Off the clock. */
const sideQuests: [string, string][] = [
  ["table tennis · billiards", PICO.green],
  ["treks & unplanned detours", PICO.orange],
  ["nature photography & videography", PICO.blue],
  ["sci-fi, horror & anime", PICO.red],
  ["phonk to 90s classics music", PICO.pink],
  ["puzzles (Rubik's cube)", PICO.lavender],
  ["cooking · drawing · piano", PICO.yellow],
  ["Linux paglu", PICO.green],
  ["Lego-er", PICO.orange],
];

/** Off the clock, as a short list: beside the player box on wider screens, below the bio on phones. */
const SideQuests = ({ className = "" }: { className?: string }) => (
  <div className={className}>
    <p className="boot label text-dim" style={boot(10)}>
      <span className="mr-2 text-pico-green">$</span>cat ~/side_quests.log
    </p>
    {/* Phones: flowing like a sentence; wider screens: a wrapped row of items. */}
    <ul className="mt-2 text-[11px] leading-relaxed sm:flex sm:flex-wrap sm:gap-x-5 sm:gap-y-1 sm:text-[12px] sm:leading-normal md:text-[13px]">
      {sideQuests.map(([name, colour], i) => (
        <li key={name} className="boot mr-2.5 inline sm:mr-0 sm:flex sm:gap-2 sm:whitespace-nowrap" style={boot(11 + (i % 6))}>
          <span style={{ color: colour }} aria-hidden>
            ◆{" "}
          </span>
          <span className="text-dim">{name}</span>
        </li>
      ))}
    </ul>
  </div>
);

/** First screen: a character sheet, booted in like a terminal. */
const About = () => {
  const [prompted, setPrompted] = useState(false);
  const [named, setNamed] = useState(false);
  // The name wipes in (900ms), then the rest boots in. Browsers don't end animations they aren't
  // drawing (the start screen fades out as the page leaves it, e.g. for a /#leetcode link), so
  // don't wait on the animation alone.
  useEffect(() => {
    if (!prompted || named) return;
    const timer = window.setTimeout(() => setNamed(true), 1000);
    return () => window.clearTimeout(timer);
  }, [prompted, named]);
  // "Start quest" works once, until the story is restarted (R).
  const [started, setStarted] = useState(false);
  // No story (skipped, or reduced motion): the page scrolls like a plain CV. Fixed for the
  // life of the page: switching modes remounts it (see Home).
  const [cv] = useState(storyOff);
  useEffect(() => {
    const reset = () => setStarted(false);
    const onStart = () => {
      setPrompted(true);
      setNamed(true);
      setStarted(true);
    };
    window.addEventListener("journey-restart", reset);
    window.addEventListener("journey-start", onStart);
    return () => {
      window.removeEventListener("journey-restart", reset);
      window.removeEventListener("journey-start", onStart);
    };
  }, []);

  // Everything here fits one screen, from phones up: type and spacing shrink with the window.
  // The bio's size is fitted to the window: as large as it can be while the whole start screen
  // still fits one screen with room above the button, and always between the side quests'
  // size and the stats' size.
  const bio = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!named) return;
    const fit = () => {
      const p = bio.current;
      const frame = p?.closest<HTMLElement>(".whoami");
      const dl = frame?.querySelector("dl");
      const quests = frame?.querySelector<HTMLElement>("ul");
      const button = frame?.querySelector<HTMLElement>(".btn-start");
      if (!p || !frame || !dl || !quests || !button) return;
      const floor = parseFloat(getComputedStyle(quests).fontSize) + 0.5;
      const ceiling = parseFloat(getComputedStyle(dl).fontSize) - 0.5;
      // The start screen's own height (see its min-height): the window, less the page's padding and
      // the status bar along the bottom (28px, 30px on wider screens).
      const room = window.innerHeight - (window.innerWidth >= 640 ? 70 : 52);
      const fits = (size: number) => {
        p.style.fontSize = `${size}px`;
        const spare = button.offsetTop - (quests.offsetTop + quests.offsetHeight);
        return frame.offsetHeight <= room + 1 && spare >= 24;
      };
      let lo = floor;
      let hi = Math.max(floor, ceiling);
      if (!fits(lo)) return; // (even the smallest size is a squeeze: leave it there)
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      p.style.fontSize = `${Math.floor(lo * 4) / 4}px`;
    };
    fit();
    const late = window.setTimeout(fit, 1500); // once the boot-in animation has settled
    window.addEventListener("resize", fit);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener("resize", fit);
    };
  }, [named]);

  const gap = "mt-[clamp(6px,1.5vh,22px)]";
  const sectionGap = "mt-[clamp(10px,2.5vh,34px)]"; // between the stats, the bio and the side quests
  return (
    <Frame
      title="~/arihant"
      id="about"
      as="main"
      color={PICO.green}
      className="whoami flex min-h-[calc(100svh-52px)] flex-col sm:min-h-[calc(100svh-70px)]"
    >
      <div data-fade className="flex flex-1 flex-col">
        <p className="label text-dim">
          <span className="mr-2 text-pico-green">&gt;</span>
          <Typewriter
            text="whoami"
            speed={90}
            delay={900}
            onDone={() => setPrompted(true)}
          />
          {!prompted && <span className="blink ml-1">█</span>}
        </p>

        {prompted && (
          <h1
            className="pixel-wipe mt-[clamp(6px,1.2vh,18px)] font-pixel text-[clamp(0.9rem,min(4.6vw,3.9vh),2.25rem)] leading-[1.35]"
            onAnimationEnd={() => setNamed(true)}
          >
            Arihant Bedagkar
          </h1>
        )}

        {named && (
          <div
            className={`${gap} grid grid-cols-[auto_1fr] items-start gap-x-3 sm:items-stretch sm:gap-x-10`}
          >
            {/* The adventurer (components/Journey) starts here; the road begins right below the box. */}
            <div
              className="boot relative flex flex-col items-center justify-center gap-1.5 border-2 border-faint p-2 sm:gap-3 sm:p-4"
              style={boot(0)}
            >
              <div
                data-road="10"
                data-stop="start"
                className="relative h-[48px] w-[48px] overflow-hidden sm:h-[clamp(72px,11vh,128px)] sm:w-[clamp(72px,11vh,128px)]"
              >
                {/* Without the story the adventurer starts out on the road, so the box keeps his
                    face: the same close-up the story opens on (3×, centred on his face). */}
                {cv && (
                  <div className="absolute left-[-100%] top-[-62.5%] h-[300%] w-[300%]">
                    <PixelArt sprite={faceFrames} scale={1} interval={650} className="h-full w-full" />
                  </div>
                )}
              </div>
              <span className="label text-pico-green">player 1</span>
              {/* The road begins here, below the box: he teleports onto it (feet on the road) when the zoom ends. */}
              <span
                data-road="15"
                data-stop="roadStart"
                className="absolute left-[22px] top-[calc(100%+44px)] h-0 w-0 sm:left-[34px] sm:top-[calc(100%+72px)]"
              />
            </div>

            <dl className="grid grid-cols-1 gap-x-4 text-[12px] leading-snug sm:h-full sm:grid-cols-[5.5rem_1fr] sm:content-between sm:gap-y-2 sm:text-[clamp(14px,min(2.2vh,2.4vw),24px)] lg:grid-cols-[7.5rem_1fr]">
              {stats.map(([key, value], i) => (
                <div key={key} className="contents">
                  <dt
                    className="boot mt-1 text-pico-lavender first:mt-0 sm:mt-0"
                    style={boot(i + 1)}
                  >
                    {key}
                  </dt>
                  <dd className="boot" style={boot(i + 1)}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Below the player box (clear of the road's lane): a line about me, and life off the clock. */}
        {named && (
          <section
            className={`${sectionGap} pl-[48px] sm:pl-[72px]`}
            aria-label="About me"
          >
            {/* Typed out; the full text sits invisibly underneath so nothing moves while it types. */}
            <p
              ref={bio}
              className="boot relative text-[13px] leading-normal text-fg/80 sm:text-[clamp(14px,min(1.95vh,1.45vw),18px)] lg:leading-relaxed"
              style={boot(8)}
            >
              <span className="invisible" aria-hidden>
                {aboutMe} █
              </span>
              <span className="absolute inset-0">
                <Typewriter text={aboutMe} speed={13} delay={700} finish={started} />
                <span className="blink ml-1 text-fg" aria-hidden>
                  █
                </span>
              </span>
            </p>
            <SideQuests className={sectionGap} />
          </section>
        )}
        {/* Down in the middle: starts the journey (once, until a restart), or with the story
            skipped, goes straight to the quest log. Under it, from the first frame: the way to
            switch between the two (not offered with reduced motion, where the story never plays). */}
        <div className={`${gap} mt-auto flex flex-col items-center gap-[clamp(6px,1.2vh,14px)] self-center`}>
          {named && (
            <button
              type="button"
              disabled={started && !cv}
              onClick={() => {
                if (!cv && journey.start) {
                  setStarted(true);
                  return journey.start();
                }
                document
                  .getElementById("work")
                  ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
              }}
              className="boot btn btn-start"
              style={{ ...boot(18), "--c": PICO.green } as CSSProperties}
            >
              {cv ? "↓ ./read_cv" : started ? "./start_quest [running]" : "▶ ./start_quest"}
            </button>
          )}
          {!prefersReducedMotion() && (
            <button
              type="button"
              onClick={() => setStorySkipped(!cv)}
              className="label px-2 py-0.5 text-dim hover:text-fg focus-visible:text-fg sm:py-1"
            >
              {cv ? "▶ play the story instead" : "skip the story → plain cv"}
            </button>
          )}
        </div>
      </div>
      {/* The road leaves the start screen down the left lane (outside the fading content). */}
      {named && (
        <span
          data-road="20"
          className="absolute bottom-[28px] left-[calc(0.75rem+24px)] h-0 w-0 sm:left-[calc(2rem+36px)]"
        />
      )}
    </Frame>
  );
};

/* ------------------------------------------------------------------- work */

const stageColours = [PICO.lavender, PICO.orange, PICO.blue, PICO.green];
/** What lies on the road at each stage: picked up as he walks over it. */
const stageItems: [Sprite, string][] = [
  [satchelItem, "A satchel of books"],
  [swordItem, "A sword"],
  [shieldItem, "A shield"],
  [armourItem, "A suit of armour"],
];

/** Work as a quest path; the adventurer walks it and levels up at each stage. */
const Quest = () => {
  const stages = [...work].reverse(); // oldest first, like levels

  return (
    <div className="quest relative pl-[48px] sm:pl-[72px]">
      <p className="step label mb-4 text-dim sm:mb-5">
        <span className="mr-2 text-pico-green">$</span>history --quest
      </p>
      <ol className="space-y-6 sm:space-y-8">
        {stages.map((stage, i) => (
          <li key={stage.title} className="step relative">
            {/* The checkpoint is a fixed point on the road; the item lies on it (and its pick-up
                animation can't move the checkpoint). */}
            <div
              data-road={30 + i}
              data-stop={`stage${i + 1}`}
              className="absolute -left-[24px] top-[36px] z-20 h-0 w-0 sm:-left-[36px] sm:top-[44px]"
            >
              <div className="pickup absolute left-0 top-0 w-[20px] -translate-x-1/2 -translate-y-1/2 sm:w-[26px]">
                <PixelArt
                  sprite={stageItems[i][0]}
                  scale={1}
                  className="h-auto w-full"
                  label={stageItems[i][1]}
                />
              </div>
            </div>
            <p
              className="label"
              style={{ color: stageColours[i % stageColours.length] }}
            >
              stage {i + 1} · {stage.period}
            </p>
            <p className="mt-1.5 sm:mt-2">
              {stage.title}
              {stage.place && (
                <span className="text-dim"> @ {stage.place}</span>
              )}
            </p>
            {stage.note && (
              <p className="mt-1 text-[0.9rem] leading-relaxed text-dim">
                {stage.note}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
};

/** Visible label for a lane spacer; keeps road anchors out of content. */
const lanePad = "pl-[48px] sm:pl-[72px]";

/* ------------------------------------------------------------------ writing */

const Achievement = () => {
  const paper = writing[0];
  const [copied, setCopied] = useState(false);

  const copyBibtex = () => {
    sfx.click();
    navigator.clipboard?.writeText(ICSE_BIBTEX).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className={`relative ${lanePad}`}>
      {/* The trophy stands on the road, in the lane. */}
      <div
        data-road="40"
        data-stop="trophy"
        className="trophy-slot absolute left-[24px] top-1/2 z-20 w-[24px] -translate-x-1/2 -translate-y-1/2 p-0.5 sm:left-[36px] sm:w-[30px]"
      >
        <PixelArt
          sprite={trophy}
          scale={1}
          className="h-auto w-full"
          label="Trophy"
        />
      </div>
      <div className="step pop border-2 border-pico-yellow p-4 sm:p-6">
        <p className="label text-dim">
          <span className="mr-2 text-pico-yellow">$</span>cat ~/writing/icse25.log
        </p>
        <p className="label mt-2 text-pico-yellow">
          achievement unlocked · {paper.period}
        </p>
        <p className="mt-3">{paper.title}</p>
        <p className="mt-1 text-dim">{paper.place}</p>
        <div className="mt-5 flex flex-wrap gap-3 sm:gap-4">
          {paper.href && (
            <External href={paper.href} className="btn">
              read the paper ↗
            </External>
          )}
          <button
            type="button"
            onClick={copyBibtex}
            className="btn"
            style={{ "--c": PICO.lavender } as CSSProperties}
          >
            {copied ? "copied bibtex ✓" : "copy bibtex"}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ----------------------------------------------------------------- projects */

/** Each project is a door: its sign, its colours (main, shade, highlight), and a short name. */
const doorStyle: Record<
  string,
  { icon: Sprite; color: string; shade: string; light: string; short: string }
> = {
  "Cube Ninja": {
    icon: cube,
    color: PICO.red,
    shade: "#7e2553",
    light: "#ff77a8",
    short: "cube",
  },
  "Abstractive review summarisation": {
    icon: page,
    color: PICO.yellow,
    shade: "#ffa300",
    light: "#fff6a8",
    short: "summary",
  },
  "Alzheimer's screening game": {
    icon: brain,
    color: PICO.pink,
    shade: "#7e2553",
    light: "#ffccaa",
    short: "brain",
  },
  "Voice prescription": {
    icon: microphone,
    color: PICO.blue,
    shade: "#1d2b53",
    light: "#a8e2ff",
    short: "voice",
  },
  "Weather station": {
    icon: weather,
    color: PICO.green,
    shade: "#008751",
    light: "#a8ffb8",
    short: "weather",
  },
};

/** A stretch of the same road as everywhere else: dirt verge, cobbled core (or dirt only).
    The pixel patterns are defined once, in components/Journey. */
const RoadStrip = ({
  className = "",
  ground = "cobble",
}: {
  className?: string;
  ground?: "cobble" | "grass";
}) => (
  <div aria-hidden className={`absolute ${className}`}>
    <svg
      data-tile-align
      className="absolute inset-0 h-full w-full"
      shapeRendering="crispEdges"
    >
      <g>
        <rect
          width="100%"
          height="100%"
          fill={ground === "grass" ? "url(#road-grass)" : "url(#road-dirt)"}
        />
      </g>
    </svg>
    {ground === "cobble" && (
      <div className="absolute inset-x-0 bottom-[4px] top-[4px] sm:bottom-[5px] sm:top-[5px]">
        <svg
          data-tile-align
          className="absolute inset-0 h-full w-full"
          shapeRendering="crispEdges"
        >
          <g>
            <rect width="100%" height="100%" fill="url(#road-cobble)" />
          </g>
        </svg>
      </div>
    )}
  </div>
);

/** A project's story, in the room behind its door: what was there of problem, approach, result. */
const StoryParts = ({ story, color }: { story: CaseStudy; color: string }) => {
  const parts = (
    [
      ["problem", story.problem],
      ["approach", story.approach],
      ["result", story.result],
    ] as const
  ).filter(([, text]) => text);
  if (!parts.length) return null;
  return (
    <dl className="mt-4 space-y-3">
      {parts.map(([name, text]) => (
        <div key={name}>
          <dt className="label" style={{ color }}>
            # {name}
          </dt>
          <dd className="mt-1 text-[0.9rem] leading-relaxed text-fg/80">{text}</dd>
        </div>
      ))}
    </dl>
  );
};

/** A screenshot or GIF, or a short clip that plays muted on a loop (only when asked, with
    reduced motion), framed in the project's colour. */
const StoryMedia = ({ media, color }: { media: { src: string; alt: string }; color: string }) => {
  const clip = /\.(mp4|webm)$/i.test(media.src);
  const still = prefersReducedMotion();
  return (
    <figure className="min-w-0 self-start border-2 bg-bg p-1" style={{ borderColor: color }}>
      {clip ? (
        <video
          src={media.src}
          aria-label={media.alt}
          className="block h-auto w-full"
          muted
          loop
          playsInline
          autoPlay={!still}
          controls={still}
          preload="metadata"
        />
      ) : (
        <img src={media.src} alt={media.alt} loading="lazy" className="block h-auto w-full" />
      )}
    </figure>
  );
};

/** Projects as a lamp-lit hall of doors on a branch of the road. Pick one and the knight walks in. */
const Doors = () => {
  const [open, setOpen] = useState<number | null>(null);
  const [entered, setEntered] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const project = entered === null ? null : projects[entered];
  const style = project ? doorStyle[project.title] : null;

  const choose = (index: number, element: HTMLElement) => {
    if (busy || index === entered) return;
    setBusy(true);
    setEntered(null);
    const done = () => {
      setEntered(index);
      setBusy(false);
    };
    // When the knight walks back out (switching doors, or scrolling), the room empties.
    const exited = () =>
      setEntered((current) => (current === index ? null : current));
    if (journey.enterDoor)
      journey.enterDoor({
        index,
        door: element,
        setOpen,
        onEntered: done,
        onExited: exited,
      });
    else done();
  };

  return (
    <div className={lanePad}>
      <p className="step label text-dim">
        <span className="mr-2 text-pico-pink">$</span>ls ~/projects <span className="text-faint"># five doors. pick one.</span>
      </p>

      <div className="step hall relative mt-5 sm:mt-7">
        {/* The castle wall: arched doorways with flambeaux between them, standing on the road. */}
        <div className="castle-wall flex items-end justify-between px-2 pt-6 sm:px-6 sm:pt-8">
          {projects.map((p, i) => {
            const d = doorStyle[p.title];
            return (
              <Fragment key={p.title}>
                {i > 0 && (
                  <div
                    className="sconce relative mb-[30px] w-[14px] sm:mb-[45px] sm:w-[21px]"
                    aria-hidden
                  >
                    <span className="sconce-glow" />
                    <PixelArt
                      sprite={sconce}
                      scale={1}
                      interval={260}
                      className="relative h-auto w-full"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={(event) =>
                    choose(i, event.currentTarget.querySelector("svg.door")!)
                  }
                  aria-label={`Enter: ${p.title}`}
                  aria-pressed={entered === i}
                  className="group relative flex flex-col items-center gap-1.5 focus-visible:outline-none"
                >
                  <PixelArt
                    sprite={d.icon}
                    scale={2}
                    className="h-auto w-5 sm:w-6"
                  />
                  <span
                    className="label hidden text-dim group-hover:text-fg sm:block"
                    style={{ color: entered === i ? d.color : undefined }}
                  >
                    {d.short}
                  </span>
                  <PixelArt
                    sprite={open === i ? door.open : door.closed}
                    scale={1}
                    colors={{ C: d.color, D: d.shade, E: d.light }}
                    className="door h-auto w-[40px] group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-pico-yellow sm:w-[60px]"
                  />
                </button>
              </Fragment>
            );
          })}
        </div>
        {/* The hall road: joins the main road in the lane and runs right past every door. */}
        <div className="relative -mx-[40px] h-[24px] sm:-mx-[52px] sm:h-[32px]">
          <RoadStrip className="hall-road inset-0" />
          <span
            data-road="50"
            data-stop="hall"
            className="absolute left-[16px] top-1/2 h-0 w-0"
          />
        </div>
      </div>

      <div
        className="step mt-5 min-h-[7.5rem] border-2 p-4 sm:mt-7 sm:min-h-[8.5rem] sm:p-5"
        style={{ borderColor: style?.color ?? "#1f1f1f" }}
        aria-live="polite"
      >
        {project && style ? (
          <div className="room-in">
            <div
              className={
                project.story?.media
                  ? "grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,42%)] sm:gap-7"
                  : ""
              }
            >
              <div className="min-w-0">
                <p className="label" style={{ color: style.color }}>
                  $ cd ~/projects/{style.short} · {project.period}
                </p>
                <p className="mt-2 sm:mt-3">{project.title}</p>
                <p className="mt-1 text-[0.9rem] leading-relaxed text-dim">
                  {project.note}
                </p>
                {project.story && <StoryParts story={project.story} color={style.color} />}
                {project.tags && project.tags.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Technologies">
                    {project.tags.map((tag) => (
                      <li
                        key={tag}
                        className="label border border-ghost px-2 py-0.5 text-dim"
                        style={{ borderColor: `${style.color}55` }}
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {project.story?.media && (
                <StoryMedia media={project.story.media} color={style.color} />
              )}
            </div>
            {(project.href || project.story?.links?.length) && (
              <div className="mt-5 flex flex-wrap gap-4">
                {project.href && (
                  <External href={project.href} className="btn">
                    view code ↗
                  </External>
                )}
                {project.story?.links?.map((link) => (
                  <External key={link.href} href={link.href} className="btn">
                    {link.label} ↗
                  </External>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-faint">
            {busy ? "…" : "the room behind each door holds a project."}
          </p>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ contact */

/** The save point: the road ends at the fire, where the knight rests. Each way to reach me sends a pigeon. */
const Contact = () => {
  const send = () => journey.sendPigeon?.();
  return (
    <div className="grid grid-cols-1 gap-6 pr-[48px] sm:grid-cols-[1fr_auto] sm:items-end sm:gap-10 sm:pr-[72px]">
      <div className="min-w-0">
        <p className="step label mb-3 text-dim">
          <span className="mr-2 text-pico-orange">$</span>sync && ./rest --campfire
        </p>
        <p className="step">
          Email is the best way to reach me:{" "}
          <a href={`mailto:${email}`} onClick={send} className="link text-[0.8rem] [overflow-wrap:anywhere] sm:text-base">
            {email}
          </a>
        </p>
        <p className="step mt-1 text-dim">
          If you're hiring for AI/ML research or engineering, I'd be glad to
          hear from you.
        </p>
        <div className="step mt-5 flex flex-wrap gap-3 sm:mt-7 sm:gap-4">
          <a
            href={`mailto:${email}`}
            onClick={send}
            className="btn"
            style={{ "--c": PICO.pink } as CSSProperties}
          >
            email
          </a>
          {[
            ["github", links.github],
            ["linkedin", links.linkedin],
            ["leetcode", links.leetcode],
            ["resume", resumeUrl],
          ].map(([name, href]) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noreferrer"
              onClick={send}
              className="btn"
            >
              {name}
            </a>
          ))}
        </div>
      </div>

      <div className="step flex flex-col items-end">
        {/* A knee-high fire where the road ends and the knight sits: cold logs until he
            arrives and lights them with his flambeau. The cobbles give out just before the
            camp; the dirt path carries on into the clearing he sits in. */}
        <div
          data-campfire
          className="campfire relative mr-[8px] mt-8 h-[72px] w-[24px] sm:w-[36px]"
        >
          <RoadStrip
            ground="grass"
            className="campsite camp-reveal -left-[118px] -right-[60px] bottom-[-12px] h-[24px] sm:-left-[150px] sm:-right-[84px] sm:bottom-[-16px] sm:h-[32px]"
          />
          {/* A short stretch of the grass path coming down to the camp, where the road joins it. */}
          <RoadStrip
            ground="grass"
            className="camp-path camp-reveal -right-[44px] bottom-[12px] h-[56px] w-[24px] sm:-right-[60px] sm:bottom-[16px] sm:h-[72px] sm:w-[32px]"
          />
          <span className="glow" aria-hidden />
          <span className="spark" aria-hidden />
          <span className="spark spark-2" aria-hidden />
          <span className="spark spark-3" aria-hidden />
          <span className="firefly ff-1" aria-hidden />
          <span className="firefly ff-2" aria-hidden />
          <span className="firefly ff-3" aria-hidden />
          <span className="firefly ff-4" aria-hidden />
          <PixelArt
            sprite={campfireUnlit}
            scale={1}
            className="fire-unlit camp-reveal absolute bottom-0 h-auto w-full"
            label="Unlit campfire"
          />
          <PixelArt
            sprite={campfire}
            scale={1}
            interval={170}
            className="fire-lit absolute bottom-0 h-auto w-full"
            label="Campfire"
          />
          {/* The trophy shelf: the knight puts the trophy here when he sits down; room for more. */}
          <div
            data-shelf
            className="shelf absolute bottom-0 right-[calc(100%+14px)] w-[72px] sm:w-[96px]"
            aria-label="Trophy shelf"
          >
            <div className="absolute bottom-full left-0 flex w-full justify-around pb-px">
              <div className="shelf-slot shelf-trophy w-[18px] sm:w-[24px]">
                <PixelArt
                  sprite={trophy}
                  scale={1}
                  className="h-auto w-full"
                  label="ICSE 2025 trophy"
                />
              </div>
              <div className="shelf-slot shelf-empty h-[20px] w-[18px] sm:h-[26px] sm:w-[24px]" />
              <div className="shelf-slot shelf-empty h-[20px] w-[18px] sm:h-[26px] sm:w-[24px]" />
            </div>
            <PixelArt sprite={shelf} scale={1} className="h-auto w-full" />
          </div>
          <span
            data-road="90"
            data-stop="rest"
            className="absolute -right-[32px] bottom-0 h-0 w-0 sm:-right-[44px]"
          />
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- nav */

/** Top-right pixel hamburger menu for fast section jumping. */
const NavMenu = () => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const jump = (index: number) => {
    sfx.click();
    setOpen(false);
    journey.jumpTo?.(index);
  };

  return (
    <div
      ref={menuRef}
      data-nav-menu
      className="fixed right-3 top-3 z-50 flex flex-col items-end sm:right-5 sm:top-5"
    >
      <button
        type="button"
        onClick={() => {
          sfx.click();
          setOpen((v) => !v);
        }}
        aria-label={open ? "Close section menu" : "Open section menu"}
        aria-expanded={open}
        aria-controls="section-jump-menu"
        className="flex h-9 w-9 items-center justify-center border-2 border-fg bg-bg text-fg shadow-[4px_4px_0_#00e436] hover:bg-fg hover:text-bg active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:h-10 sm:w-10"
      >
        {open ? (
          <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden>
            <path d="M1 1h2v2H1zM3 3h2v2H3zM5 5h4v4H5zM9 3h2v2H9zM11 1h2v2h-2zM3 9h2v2H3zM1 11h2v2H1zM9 9h2v2H9zM11 11h2v2h-2z" fill="currentColor" />
          </svg>
        ) : (
          <svg width="16" height="12" viewBox="0 0 16 12" shapeRendering="crispEdges" aria-hidden>
            <rect x="0" y="0" width="16" height="2" fill="currentColor" />
            <rect x="0" y="5" width="16" height="2" fill="currentColor" />
            <rect x="0" y="10" width="16" height="2" fill="currentColor" />
          </svg>
        )}
      </button>

      {open && (
        <nav
          id="section-jump-menu"
          aria-label="Jump to section"
          className="mt-2 min-w-[12rem] border-2 border-fg bg-bg p-1.5 shadow-[4px_4px_0_#000]"
        >
          <p className="label border-b border-ghost px-2 pb-1.5 pt-1 text-faint">
            <span className="mr-1.5 text-pico-green">$</span>cd
          </p>
          <ul className="mt-1 flex flex-col gap-0.5">
            {NAV_SECTIONS.map((sec) => (
              <li key={sec.label}>
                <button
                  type="button"
                  onClick={() => jump(sec.index)}
                  className="label flex w-full items-center gap-2.5 px-2 py-2 text-left text-dim hover:bg-fg hover:text-bg"
                >
                  <span
                    aria-hidden
                    className="inline-block h-2 w-2 shrink-0"
                    style={{ background: sec.color }}
                  />
                  <span>{sec.label}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-1 space-y-0.5 border-t border-ghost pt-1">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setOpen(false);
                toggleTerminal();
              }}
              className="label flex w-full items-center gap-2.5 px-2 py-2 text-left text-dim hover:bg-fg hover:text-bg"
            >
              <span aria-hidden className="text-pico-green">&gt;_</span>
              <span>open shell</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setOpen(false);
                journey.restart?.();
              }}
              className="label flex w-full items-center gap-2.5 px-2 py-2 text-left text-faint hover:bg-fg hover:text-bg"
            >
              <span aria-hidden className="text-pico-orange">$</span>
              <span>./restart.sh</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};

/* --------------------------------------------------------------------- page */

/** Switching between the story and the plain CV remounts the whole page in the new mode. */
export const Home = () => {
  const skipped = useStorySkipped();
  return <HomePage key={skipped ? "cv" : "story"} />;
};

const HomePage = () => {
  const root = useRef<HTMLDivElement>(null);
  useScrollScene();
  useSectionKeys();
  useDeepLinks();
  // The progress rail stands in for the scrollbar here (and would sit under it): hide it while
  // this page is up. Other pages keep theirs.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("hide-scrollbar");
    return () => root.classList.remove("hide-scrollbar");
  }, []);

  return (
    <div id="top" ref={root} className="relative mx-auto max-w-5xl overflow-x-clip px-2.5 py-3 sm:px-5 sm:py-5">
      <Starfield />
      <NavMenu />
      <Terminal />
      <StatusBar />
      <ProgressRail />
      <Journey container={root} />
      <About />

      <div className="mt-10 space-y-10 pb-6 sm:mt-20 sm:space-y-20 sm:pb-8">
        <Frame title="~/quest_log" id="work" color={PICO.green}>
          <Quest />
        </Frame>

        <Frame title="~/writing" id="writing" color={PICO.yellow}>
          <Achievement />
        </Frame>

        <Frame title="~/projects" id="projects" color={PICO.pink}>
          <Doors />
        </Frame>

        <Frame title="~/leetcode" id="leetcode" color={PICO.blue}>
          <LeetCodeGrid />
        </Frame>

        <Frame title="~/save_point" id="contact" color={PICO.orange}>
          <Contact />
        </Frame>
      </div>

      <footer className="label flex flex-wrap justify-between gap-4 py-10 text-faint">
        <span>arihant@portfolio:~$ © {new Date().getFullYear()} arihant bedagkar</span>
        {/* Keyboard prompt: not shown on touch screens. */}
        <a
          href="#top"
          onClick={(event) => {
            if (!journey.restart) return;
            event.preventDefault();
            journey.restart();
          }}
          className="hover:text-fg [@media(pointer:coarse)]:hidden"
        >
          <span className="blink">press R to reboot</span>
        </a>
      </footer>
    </div>
  );
};
