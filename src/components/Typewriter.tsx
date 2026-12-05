import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../lib/motion";

/** Types `text` one character at a time, then calls `onDone`. */
export const Typewriter = ({
  text,
  speed = 70,
  delay = 0,
  onDone,
  className = "",
  finish = false,
}: {
  text: string;
  speed?: number;
  delay?: number;
  onDone?: () => void;
  className?: string;
  /** Skip to the end: show the whole text at once. */
  finish?: boolean;
}) => {
  const [count, setCount] = useState(0);
  const shown = finish ? text.length : count;

  useEffect(() => {
    if (finish) return; // (already showing everything)
    if (prefersReducedMotion()) {
      setCount(text.length);
      onDone?.();
      return;
    }
    let timer = 0;
    let typed = 0;
    const type = () => {
      typed++;
      setCount(typed);
      if (typed < text.length) timer = window.setTimeout(type, speed);
      else onDone?.();
    };
    timer = window.setTimeout(type, delay);
    return () => window.clearTimeout(timer);
    // onDone is intentionally not a dependency: it should fire once per text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed, delay, finish]);

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden>{text.slice(0, shown)}</span>
    </span>
  );
};
