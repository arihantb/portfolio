import { Link } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { patterns } from "../data/patterns";

const Patterns = () => (
  <PageShell title="Algorithm notes" crumbs={[{ label: "Algorithms" }]}>
    <h1 className="font-pixel text-lg leading-[1.6] sm:text-2xl">Algorithm notes</h1>
    <p className="mt-4 max-w-2xl text-[1.05rem] text-dim">
      Techniques that come up again and again in competitive programming, each with a short
      explanation and a Python implementation I trust. The snippets are tested against brute force.
    </p>

    <div className="mt-14 space-y-12">
      {patterns.map((category) => (
        <section key={category.slug} className="step grid gap-x-8 gap-y-3 sm:grid-cols-[11rem_1fr]">
          <h2 className="font-pixel text-xs leading-[1.8] sm:text-sm">
            <Link to={`/patterns/${category.slug}`} className="link">
              {category.title}
            </Link>
          </h2>
          <div>
            <p className="text-[0.95rem] text-dim">{category.blurb}</p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.95rem]">
              {category.algorithms.map((algorithm) => (
                <li key={algorithm.slug}>
                  <Link
                    to={`/patterns/${category.slug}#${algorithm.slug}`}
                    className="text-dim hover:bg-fg hover:text-bg"
                  >
                    {algorithm.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  </PageShell>
);

export default Patterns;
