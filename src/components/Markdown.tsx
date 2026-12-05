import { Children, isValidElement, ReactElement, useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { CodeBlock } from "./CodeBlock";

/** Mermaid is large, so it is only loaded for notes that contain a diagram. */
const Mermaid = ({ code }: { code: string }) => {
  const id = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    import("mermaid")
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          fontFamily: "Departure Mono, monospace",
          themeVariables: { background: "#000000", primaryColor: "#1d2b53", lineColor: "#c2c3c7" },
        });
        const { svg } = await mermaid.render(`mermaid-${id}`, code);
        if (!cancelled) setSvg(svg);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [code, id]);

  if (failed) return <CodeBlock code={code} language="mermaid" />;
  if (!svg) return <p className="text-faint">drawing diagram…</p>;
  return <div className="not-prose my-6 flex justify-center overflow-x-auto" dangerouslySetInnerHTML={{ __html: svg }} />;
};

/** Notes in Markdown with GFM, $math$, highlighted code and Mermaid diagrams. */
export const Markdown = ({ source }: { source: string }) => (
  <div className="prose prose-invert max-w-none font-mono text-[0.9rem] leading-relaxed prose-headings:font-pixel prose-headings:text-[10px] prose-headings:text-pico-yellow sm:prose-headings:text-xs prose-headings:font-normal prose-headings:uppercase prose-headings:tracking-wider prose-h2:mt-12 prose-p:text-fg prose-a:text-fg prose-a:decoration-faint prose-a:underline-offset-4 hover:prose-a:bg-fg hover:prose-a:text-bg prose-strong:text-fg prose-code:bg-pico-navy prose-code:px-1 prose-code:font-mono prose-code:text-[1em] prose-code:font-normal prose-code:text-pico-peach prose-code:before:content-none prose-code:after:content-none prose-li:text-fg prose-li:marker:text-pico-pink prose-img:mx-auto prose-img:border-2 prose-img:border-faint prose-img:invert prose-img:hue-rotate-180">
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      // Notes use Unicode symbols (≤, −) inside $…$; render them without warnings.
      rehypePlugins={[[rehypeKatex, { strict: false }]]}
      components={{
        pre: ({ children }) => {
          const child = Children.toArray(children)[0];
          if (!isValidElement(child)) return <pre>{children}</pre>;
          const { className, children: code } = (child as ReactElement).props as {
            className?: string;
            children?: unknown;
          };
          const language = /language-(\w+)/.exec(className ?? "")?.[1];
          const text = String(code).replace(/\n$/, "");
          if (language === "mermaid") return <Mermaid code={text} />;
          return <CodeBlock code={text} language={language} />;
        },
        // Links inside the site navigate without a reload; everything else opens in a new tab.
        a: ({ href = "", children }) =>
          href.startsWith("/") ? (
            <Link to={href}>{children}</Link>
          ) : (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        img: ({ src, alt }) => <img src={src} alt={alt ?? ""} loading="lazy" />,
      }}
    >
      {source}
    </ReactMarkdown>
  </div>
);
