import { CSSProperties, ReactNode } from "react";

/**
 * A window with a 2px white border and its title set into the top edge, like a
 * tiling WM. Its animation is driven by scroll position in src/lib/scroll.ts.
 */
export const Frame = ({
  title,
  id,
  color = "#ffffff",
  children,
  className = "",
  as: Tag = "section",
}: {
  title: string;
  id?: string;
  /** Accent for the title marker and buttons inside. */
  color?: string;
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "main";
}) => (
  <Tag
    id={id}
    aria-label={title}
    style={{ "--c": color } as CSSProperties}
    className={`frame relative bg-bg px-5 pb-8 pt-10 sm:px-10 sm:pb-10 sm:pt-12 ${className}`}
  >
    <span className="edge edge-t" />
    <span className="edge edge-r" />
    <span className="edge edge-b" />
    <span className="edge edge-l" />
    <h2 className="frame-title label absolute -top-[0.55rem] left-[64px] flex items-center gap-2 bg-bg px-2 sm:left-[108px]">
      <span aria-hidden className="inline-block h-2 w-2" style={{ background: color }} />
      <span aria-hidden>[</span>
      <span data-scramble={title} aria-label={title}>
        {title}
      </span>
      <span aria-hidden>]</span>
    </h2>
    {children}
  </Tag>
);
