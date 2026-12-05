import { useState } from "react";
import SyntaxHighlighter from "react-syntax-highlighter/dist/esm/prism-light";
import python from "react-syntax-highlighter/dist/esm/languages/prism/python";
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";

SyntaxHighlighter.registerLanguage("python", python);
SyntaxHighlighter.registerLanguage("sql", sql);
SyntaxHighlighter.registerLanguage("javascript", javascript);
SyntaxHighlighter.registerLanguage("bash", bash);

const aliases: Record<string, string> = { py: "python", js: "javascript", sh: "bash" };

export const CodeBlock = ({ code, language = "python" }: { code: string; language?: string }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied; the code is still selectable.
    }
  };

  return (
    <div className="code-block not-prose group relative my-6 border-2 border-faint bg-[#0b0b0b]">
      <div className="label flex justify-between border-b-2 border-faint px-4 py-2 text-pico-blue">
        <span>{aliases[language] ?? language}</span>
        <button type="button" onClick={copy} className="hover:bg-fg hover:text-bg">
          {copied ? "copied!" : "copy"}
        </button>
      </div>
      <SyntaxHighlighter
        language={aliases[language] ?? language}
        useInlineStyles={false}
        PreTag="pre"
        className="overflow-x-auto p-4 font-mono text-[0.75rem] leading-relaxed text-fg sm:p-5"
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
};
