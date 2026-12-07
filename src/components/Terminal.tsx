import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { email, links, projects, resumeUrl } from "../content";
import { hero } from "../lib/hero";
import { getHud, ICSE_BIBTEX, NAV_SECTIONS, setCrt, setTerminalOpen, subscribeHud, TIER_NAMES } from "../lib/hud";
import { refreshLiveLeetCode, useLeetCodeSummary } from "../lib/leetcode";
import { isSfxEnabled, setSfxEnabled, sfx } from "../lib/sfx";
import { journey } from "./Journey";
import { PixelArt } from "./PixelArt";

interface Line {
  id: number;
  kind: "cmd" | "out" | "accent" | "error" | "neofetch";
  text: string;
}

const COMMANDS = [
  "help",
  "ls",
  "cd",
  "neofetch",
  "whoami",
  "cat bio.txt",
  "cat icse25.bib",
  "open resume",
  "open github",
  "open linkedin",
  "open leetcode",
  "open patterns",
  "pigeon",
  "sync",
  "sfx on",
  "sfx off",
  "crt on",
  "crt off",
  "restart",
  "clear",
  "exit",
];

const CD_TARGETS: Record<string, number> = {
  "~": 0,
  "~/": 0,
  "~/arihant": 0,
  arihant: 0,
  home: 0,
  "~/quest_log": 1,
  quest_log: 1,
  work: 1,
  "~/writing": 2,
  writing: 2,
  papers: 2,
  "~/projects": 3,
  projects: 3,
  doors: 3,
  "~/leetcode": 4,
  leetcode: 4,
  bosses: 4,
  "~/save_point": 5,
  save_point: 5,
  campfire: 5,
  contact: 5,
};

let lineSeq = 1;

/** Interactive retro Linux shell overlay (opened via `/`, `Ctrl+K`, or the HUD `[>_]` button). */
export const Terminal = () => {
  const summary = useLeetCodeSummary();
  const [open, setOpen] = useState(getHud().terminalOpen);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [lines, setLines] = useState<Line[]>([
    {
      id: lineSeq++,
      kind: "accent",
      text: "ArihantOS 6.12-lts (tty1) · type 'help' or 'neofetch' · Tab completes · Esc closes",
    },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeHud((st) => setOpen(st.terminalOpen)), []);

  // Global hotkeys: `/` or `Ctrl+K` / `Cmd+K` toggles the interactive shell; `Escape` closes it.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const inField = !!target?.closest("input, textarea, select, [contenteditable='true']");
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setTerminalOpen(!getHud().terminalOpen);
        sfx.click();
        return;
      }
      if (event.key === "/" && !inField && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setTerminalOpen(true);
        sfx.click();
        return;
      }
      if (event.key === "Escape" && getHud().terminalOpen) {
        event.preventDefault();
        setTerminalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lines, open]);

  const push = (entries: Omit<Line, "id">[]) =>
    setLines((prev) => [...prev.slice(-60), ...entries.map((e) => ({ ...e, id: lineSeq++ }))]);

  const run = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setHistory((h) => [trimmed, ...h.slice(0, 30)]);
    setHistIdx(-1);
    sfx.blip();

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ").trim();
    const argLower = arg.toLowerCase();

    if (cmd === "clear") {
      setLines([]);
      return;
    }
    if (cmd === "exit" || cmd === "quit" || cmd === "q") {
      setTerminalOpen(false);
      return;
    }

    const out: Omit<Line, "id">[] = [{ kind: "cmd", text: trimmed }];

    if (cmd === "help") {
      out.push(
        { kind: "accent", text: "available commands:" },
        { kind: "out", text: "  ls                  list sections & files" },
        { kind: "out", text: "  cd <section>        sprint knight to section (e.g. cd ~/projects)" },
        { kind: "out", text: "  neofetch            system & RPG character summary" },
        { kind: "out", text: "  cat bio.txt         print researcher bio" },
        { kind: "out", text: "  cat icse25.bib      print ICSE 2025 BibTeX citation" },
        { kind: "out", text: "  open <target>       resume | github | linkedin | leetcode | patterns" },
        { kind: "out", text: "  pigeon              launch a carrier pigeon" },
        { kind: "out", text: "  sync                fetch live LeetCode stats & newly solved problems" },
        { kind: "out", text: "  sfx on|off          toggle synthesized 8-bit sound effects" },
        { kind: "out", text: "  crt on|off          toggle retro CRT scanline mode" },
        { kind: "out", text: "  restart / clear     restart quest or clear terminal" }
      );
    } else if (cmd === "ls") {
      out.push(
        { kind: "accent", text: NAV_SECTIONS.map((s) => `${s.label}/`).join("  ") },
        { kind: "out", text: "bio.txt  icse25.bib  resume.pdf  side_quests.log" }
      );
    } else if (cmd === "whoami") {
      out.push({
        kind: "out",
        text: "arihant — Research Scientist @ TCS Research · PhD CS @ IIT Bombay (Formal Methods & Explainable AI)",
      });
    } else if (cmd === "neofetch") {
      out.push({ kind: "neofetch", text: "" });
    } else if (cmd === "cd") {
      const target = argLower || "~";
      const idx = CD_TARGETS[target];
      if (idx !== undefined) {
        out.push({ kind: "accent", text: `→ sprinting knight to ${NAV_SECTIONS[idx].label}…` });
        push(out);
        setTerminalOpen(false);
        journey.jumpTo?.(idx);
        return;
      }
      out.push({
        kind: "error",
        text: `cd: no such section '${arg}'. Try: ${NAV_SECTIONS.map((s) => s.label).join(", ")}`,
      });
    } else if (cmd === "cat") {
      if (argLower === "bio.txt" || argLower === "bio") {
        out.push({
          kind: "out",
          text: "Started out as a software engineer and moved into a PhD in formal methods at IIT Bombay. Building verifiably safe, fair, and transparent AI systems — pairing code-generating AI with mathematical guarantees.",
        });
      } else if (argLower === "icse25.bib" || argLower === "bib" || argLower === "writing") {
        out.push({ kind: "out", text: ICSE_BIBTEX });
      } else if (argLower === "projects") {
        out.push({ kind: "out", text: projects.map((p) => `• ${p.title} (${p.period})`).join("\n") });
      } else if (argLower === "contact" || argLower === "email") {
        out.push({ kind: "out", text: `${email} · ${links.github}` });
      } else {
        out.push({ kind: "error", text: `cat: ${arg || "(missing file)"}: No such file. Try 'bio.txt' or 'icse25.bib'.` });
      }
    } else if (cmd === "open") {
      const map: Record<string, string> = {
        resume: resumeUrl,
        "resume.pdf": resumeUrl,
        github: links.github,
        linkedin: links.linkedin,
        leetcode: links.leetcode,
        patterns: "/patterns",
      };
      const url = map[argLower];
      if (url) {
        window.open(url, "_blank", "noopener");
        out.push({ kind: "accent", text: `opened ${url} in a new tab ↗` });
      } else {
        out.push({ kind: "error", text: `open: unknown target '${arg}'. Try resume, github, linkedin, leetcode, patterns.` });
      }
    } else if (cmd === "pigeon") {
      journey.sendPigeon?.();
      out.push({ kind: "accent", text: "carrier pigeon dispatched!" });
    } else if (cmd === "sync") {
      push([...out, { kind: "out", text: "fetching live LeetCode stats…" }]);
      refreshLiveLeetCode(true).then((fresh) => {
        if (fresh) {
          sfx.pickup();
          push([
            {
              kind: "accent",
              text: `synced live: ${fresh.solved.toLocaleString()} solved (E:${fresh.easy.solved} M:${fresh.medium.solved} H:${fresh.hard.solved}) · rank #${fresh.ranking.toLocaleString()}`,
            },
          ]);
        } else {
          push([{ kind: "error", text: "live sync unavailable right now (keeping static snapshot)." }]);
        }
      });
      return;
    } else if (cmd === "sfx" || cmd === "sound") {
      const next = argLower === "on" ? true : argLower === "off" ? false : !isSfxEnabled();
      setSfxEnabled(next);
      if (next) sfx.pickup();
      out.push({ kind: "accent", text: `8-bit audio SFX: ${next ? "ON" : "OFF"}` });
    } else if (cmd === "crt") {
      const next = argLower === "on" ? true : argLower === "off" ? false : !getHud().crt;
      setCrt(next);
      out.push({ kind: "accent", text: `CRT scanlines: ${next ? "ON" : "OFF"}` });
    } else if (cmd === "restart" || cmd === "./restart.sh" || cmd === "reboot") {
      setTerminalOpen(false);
      journey.restart?.();
      return;
    } else if (cmd === "sudo") {
      if (argLower.includes("rm")) {
        out.push({
          kind: "error",
          text: "[SMT SOLVER]: Unsafe state transition rejected. Formal proof obligation failed — portfolio invariant preserved.",
        });
      } else {
        out.push({ kind: "accent", text: "arihant is already in the sudoers file. This incident will be formally verified." });
      }
    } else {
      out.push({ kind: "error", text: `sh: command not found: ${cmd}. Type 'help' to see commands.` });
    }

    push(out);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(input);
    setInput("");
  };

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(history.length - 1, histIdx + 1);
      if (history[next] !== undefined) {
        setHistIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = histIdx - 1;
      if (next < 0) {
        setHistIdx(-1);
        setInput("");
      } else {
        setHistIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const lower = input.toLowerCase();
      if (lower.startsWith("cd ")) {
        const partial = lower.slice(3);
        const match = NAV_SECTIONS.find(
          (s) => s.label.startsWith(partial) || s.short.startsWith(partial)
        );
        if (match) setInput(`cd ${match.label}`);
        return;
      }
      const match = COMMANDS.find((c) => c.startsWith(lower));
      if (match) setInput(match);
    }
  };

  if (!open) return null;

  const hud = getHud();

  return (
    <div
      data-nav-menu
      role="dialog"
      aria-label="Interactive Linux shell"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-bg/80 p-3 backdrop-blur-[1px] sm:p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) setTerminalOpen(false);
      }}
    >
      <div className="flex max-h-[82svh] w-full max-w-2xl flex-col border-2 border-fg bg-bg shadow-[6px_6px_0_#00e436]">
        <div className="flex items-center justify-between border-b-2 border-ghost px-3 py-2">
          <p className="label flex items-center gap-2 text-fg">
            <span className="inline-block h-2 w-2 bg-pico-green" aria-hidden />
            <span>[ arihant@portfolio:~ ]</span>
          </p>
          <button
            type="button"
            onClick={() => setTerminalOpen(false)}
            aria-label="Close terminal"
            className="label px-1.5 py-0.5 text-dim hover:bg-fg hover:text-bg"
          >
            [×]
          </button>
        </div>

        <div
          ref={scrollRef}
          className="min-h-[14rem] flex-1 space-y-2 overflow-y-auto p-3 text-[12px] leading-relaxed sm:p-4 sm:text-[14px]"
        >
          {lines.map((line) => {
            if (line.kind === "neofetch") {
              return (
                <div key={line.id} className="my-2 flex flex-wrap items-center gap-4 border border-ghost p-3">
                  <div className="w-[72px] shrink-0">
                    <PixelArt sprite={hero[4].idle0} scale={1} className="h-auto w-full" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5 text-[11px] sm:text-[13px]">
                    <p className="text-pico-green">arihant@portfolio</p>
                    <p className="text-faint">-----------------</p>
                    <p><span className="text-pico-lavender">OS:</span> ArihantOS (Linux × 16-bit RPG)</p>
                    <p><span className="text-pico-lavender">Role:</span> Research Scientist @ TCS Research</p>
                    <p><span className="text-pico-lavender">Quest:</span> PhD CS @ IIT Bombay (Formal Methods · XAI)</p>
                    <p><span className="text-pico-lavender">Class:</span> {TIER_NAMES[hud.tier]} {hud.godMode ? "★ VERIFIED" : ""}</p>
                    <p><span className="text-pico-lavender">LeetCode:</span> {summary.solved.toLocaleString()} solved (Rank #{summary.ranking.toLocaleString()})</p>
                    <div className="flex gap-1 pt-1.5" aria-hidden>
                      {["#ff004d", "#ffa300", "#ffec27", "#00e436", "#29adff", "#83769c", "#ff77a8", "#fff1e8"].map((c) => (
                        <span key={c} className="inline-block h-2.5 w-3.5" style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            }
            if (line.kind === "cmd") {
              return (
                <p key={line.id} className="text-fg">
                  <span className="mr-2 text-pico-green">arihant@portfolio:~$</span>
                  {line.text}
                </p>
              );
            }
            return (
              <pre
                key={line.id}
                className={`whitespace-pre-wrap font-mono ${
                  line.kind === "error"
                    ? "text-pico-red"
                    : line.kind === "accent"
                    ? "text-pico-yellow"
                    : "text-dim"
                }`}
              >
                {line.text}
              </pre>
            );
          })}
        </div>

        <form onSubmit={onSubmit} className="flex items-center gap-2 border-t-2 border-ghost px-3 py-2.5">
          <span className="shrink-0 text-[12px] text-pico-green sm:text-[14px]">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="type a command (neofetch, cd ~/projects, help)…"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent font-mono text-[12px] text-fg placeholder:text-faint focus:outline-none sm:text-[14px]"
          />
          <button
            type="submit"
            className="label shrink-0 border border-faint px-2 py-1 text-dim hover:border-fg hover:bg-fg hover:text-bg"
          >
            run
          </button>
        </form>
      </div>
    </div>
  );
};
