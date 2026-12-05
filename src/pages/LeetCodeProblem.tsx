import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Markdown } from "../components/Markdown";
import { PageShell } from "../components/PageShell";
import {
  difficultyName,
  LeetCodeData,
  leetcodeUrl,
  loadLeetCode,
  loadNote,
  loadNotesIndex,
  Note,
  NotesIndex,
  notesRepoUrl,
} from "../lib/leetcode";

const COLOR = { E: "#00e436", M: "#ffa300", H: "#ff004d" } as const;
const NOTES_PER_PAGE = 20;

type NoteState = { status: "loading" } | { status: "none" } | { status: "error" } | { status: "ready"; note: Note };

const LeetCodeProblem = () => {
  const rawId = useParams().id ?? "";
  const id = Number(rawId);
  const [data, setData] = useState<LeetCodeData | null>(null);
  const [index, setIndex] = useState<NotesIndex | null>(null);
  const [note, setNote] = useState<NoteState>({ status: "loading" });

  useEffect(() => {
    loadLeetCode().then(setData);
    loadNotesIndex().then(setIndex);
  }, []);

  useEffect(() => {
    if (!index) return;
    const file = index.get(id);
    if (!file) {
      setNote({ status: "none" });
      return;
    }
    let cancelled = false;
    setNote({ status: "loading" });
    loadNote(file)
      .then((loaded) => !cancelled && setNote({ status: "ready", note: loaded }))
      .catch(() => !cancelled && setNote({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [index, id]);

  const problem = useMemo(() => data?.problems.find((row) => row[0] === id), [data, id]);
  const noteIds = useMemo(() => (index ? [...index.keys()].sort((a, b) => a - b) : []), [index]);
  const position = noteIds.indexOf(id);
  const previous = position > 0 ? noteIds[position - 1] : undefined;
  const next = position >= 0 && position < noteIds.length - 1 ? noteIds[position + 1] : undefined;

  // The list of notes, a page at a time; it opens on the page holding this problem.
  const pages = Math.max(1, Math.ceil(noteIds.length / NOTES_PER_PAGE));
  const [page, setPage] = useState(0);
  useEffect(() => setPage(Math.max(0, Math.floor(position / NOTES_PER_PAGE))), [position]);
  const shown = noteIds.slice(page * NOTES_PER_PAGE, (page + 1) * NOTES_PER_PAGE);

  if (data && !problem) {
    return (
      <PageShell title="Not found" crumbs={[{ label: "LeetCode" }]}>
        <p className="text-dim">There's no LeetCode problem number {rawId}.</p>
        <p className="mt-6">
          <Link to="/" className="link">Back to the homepage</Link>
        </p>
      </PageShell>
    );
  }

  const tags = note.status === "ready" ? note.note.tags : [];

  return (
    <PageShell
      title={problem ? `${problem[0]}. ${problem[1]}` : `LeetCode ${id}`}
      crumbs={[{ label: "LeetCode" }, { label: String(id) }]}
    >
      <h1 className="font-pixel text-lg leading-[1.6] sm:text-2xl">
        {problem ? (
          <>
            <span className="text-faint">#{problem[0]}</span> {problem[1]}
          </>
        ) : (
          <span className="text-faint">Problem {id}</span>
        )}
      </h1>

      {problem && (
        <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[0.95rem] text-dim">
          <span style={{ color: COLOR[problem[3]] }}>{difficultyName[problem[3]]}</span>
          <span aria-hidden className="text-faint">·</span>
          <span>{problem[4] ? "Solved" : "Not solved yet"}</span>
          {tags.length > 0 && (
            <>
              <span aria-hidden className="text-faint">·</span>
              <span>{tags.join(", ")}</span>
            </>
          )}
          <span aria-hidden className="text-faint">·</span>
          <a href={leetcodeUrl(problem[2])} target="_blank" rel="noreferrer" className="link">
            Problem statement ↗
          </a>
        </p>
      )}

      <div className="mt-10">
        {note.status === "loading" && <p className="text-faint">loading notes…</p>}
        {note.status === "none" && (
          <p className="text-dim">I haven't written this one up yet. The problems with notes are listed below.</p>
        )}
        {note.status === "error" && (
          <p className="text-dim">
            Couldn't load the notes right now.{" "}
            <a href={notesRepoUrl} target="_blank" rel="noreferrer" className="link">
              Read them on GitHub ↗
            </a>
          </p>
        )}
        {note.status === "ready" && <Markdown source={note.note.body} />}
      </div>

      <nav className="mt-16 border-t-2 border-ghost pt-6 text-[0.95rem]" aria-label="Other notes">
        {(previous || next) && (
          <div className="mb-6 flex justify-between gap-4">
            {previous ? (
              <Link to={`/leetcode/${previous}`} className="link">← {previous}</Link>
            ) : (
              <span />
            )}
            {next && <Link to={`/leetcode/${next}`} className="link">{next} →</Link>}
          </div>
        )}
        {noteIds.length > 0 && (
          <div className="text-dim">
            <p>
              Notes:{" "}
              {shown.map((noteId, i) => (
                <span key={noteId}>
                  {noteId === id ? (
                    <span className="text-fg">{noteId}</span>
                  ) : (
                    <Link to={`/leetcode/${noteId}`} className="link">{noteId}</Link>
                  )}
                  {i < shown.length - 1 && ", "}
                </span>
              ))}
            </p>
            {pages > 1 && (
              <div className="mt-4 flex items-center gap-4 text-[0.85rem]">
                <button
                  type="button"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 0}
                  className="link disabled:cursor-default disabled:no-underline disabled:opacity-30"
                  aria-label="Previous page of notes"
                >
                  ‹ prev
                </button>
                <span className="tabular-nums">
                  {page + 1} / {pages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= pages - 1}
                  className="link disabled:cursor-default disabled:no-underline disabled:opacity-30"
                  aria-label="Next page of notes"
                >
                  next ›
                </button>
              </div>
            )}
          </div>
        )}
      </nav>
    </PageShell>
  );
};

export default LeetCodeProblem;
