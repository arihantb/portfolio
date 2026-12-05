import { Link, useParams } from "react-router-dom";
import { CodeBlock } from "../components/CodeBlock";
import { PageShell } from "../components/PageShell";
import { patterns } from "../data/patterns";

const PatternCategory = () => {
  const { category: slug } = useParams();
  const index = patterns.findIndex((category) => category.slug === slug);
  const category = patterns[index];

  if (!category) {
    return (
      <PageShell title="Not found" crumbs={[{ label: "Algorithms", to: "/patterns" }]}>
        <p className="text-dim">There's no algorithm category called “{slug}”.</p>
        <p className="mt-6">
          <Link to="/patterns" className="link">See all categories</Link>
        </p>
      </PageShell>
    );
  }

  const previous = patterns[index - 1];
  const next = patterns[index + 1];

  return (
    <PageShell
      title={category.title}
      crumbs={[{ label: "Algorithms", to: "/patterns" }, { label: category.title }]}
    >
      <h1 className="font-pixel text-lg leading-[1.6] sm:text-2xl">{category.title}</h1>
      <p className="mt-4 max-w-2xl text-[1.05rem] text-dim">{category.blurb}</p>

      <ol className="mt-8 columns-1 text-[0.95rem] sm:columns-2">
        {category.algorithms.map((algorithm, i) => (
          <li key={algorithm.slug} className="py-0.5">
            <span className="label mr-2 inline-block w-6 text-faint">{i + 1}</span>
            <a href={`#${algorithm.slug}`} className="link">
              {algorithm.name}
            </a>
          </li>
        ))}
      </ol>

      <div className="mt-6">
        {category.algorithms.map((algorithm) => (
          <article
            key={algorithm.slug}
            id={algorithm.slug}
            className="step scroll-mt-8 border-t-2 border-ghost pt-10 [&:not(:first-child)]:mt-14"
          >
            <h2 className="font-pixel text-sm leading-[1.7] sm:text-base">
              <a href={`#${algorithm.slug}`} className="hover:bg-fg hover:text-bg">
                {algorithm.name}
              </a>
            </h2>
            <dl className="mt-4 grid gap-x-6 gap-y-1 text-[0.95rem] sm:grid-cols-[7rem_1fr]">
              <dt className="text-pico-lavender">Use it for</dt>
              <dd>{algorithm.use}</dd>
              <dt className="text-pico-lavender">Cost</dt>
              <dd className="text-pico-green">{algorithm.complexity}</dd>
            </dl>
            <p className="mt-5 max-w-2xl">{algorithm.idea}</p>
            <CodeBlock code={algorithm.code} />
          </article>
        ))}
      </div>

      <nav
        className="mt-16 flex justify-between gap-4 border-t-2 border-ghost pt-6 text-[0.95rem]"
        aria-label="Other categories"
      >
        {previous ? (
          <Link to={`/patterns/${previous.slug}`} className="link">← {previous.title}</Link>
        ) : (
          <Link to="/patterns" className="link">← All notes</Link>
        )}
        {next && <Link to={`/patterns/${next.slug}`} className="link">{next.title} →</Link>}
      </nav>
    </PageShell>
  );
};

export default PatternCategory;
