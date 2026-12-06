import { ReactNode, useEffect } from "react";
import { Link } from "react-router-dom";
import { useScrollScene } from "../lib/scroll";
import { Frame } from "./Frame";
import { Starfield } from "./Starfield";

interface Crumb {
  label: string;
  to?: string;
}

/** Secondary pages: a breadcrumb prompt and one window holding the content. */
export const PageShell = ({
  title,
  crumbs,
  children,
}: {
  title: string;
  crumbs: Crumb[];
  children: ReactNode;
}) => {
  useScrollScene();

  useEffect(() => {
    document.title = `${title} · Arihant Bedagkar`;
    return () => {
      document.title = "Arihant Bedagkar";
    };
  }, [title]);

  const path = ["~", ...crumbs.map((crumb) => crumb.label.toLowerCase())].join("/");

  return (
    <div className="mx-auto max-w-5xl px-2.5 py-3 sm:px-5 sm:py-5">
      <Starfield />
      <nav aria-label="Breadcrumb" className="label mb-10 mt-4 flex flex-wrap gap-x-2 gap-y-1 text-dim">
        <span aria-hidden>&gt;</span>
        <Link to="/" className="hover:bg-fg hover:text-bg">~</Link>
        {crumbs.map((crumb) => (
          <span key={crumb.label} className="flex gap-x-2">
            <span aria-hidden className="text-faint">/</span>
            {crumb.to ? (
              <Link to={crumb.to} className="hover:bg-fg hover:text-bg">
                {crumb.label.toLowerCase()}
              </Link>
            ) : (
              <span className="text-fg">{crumb.label.toLowerCase()}</span>
            )}
          </span>
        ))}
      </nav>
      <Frame title={path} as="main" color="#29adff" className="mb-10">
        {children}
      </Frame>
    </div>
  );
};
