import { Link } from "react-router-dom";
import { PageShell } from "../components/PageShell";

const NotFound = () => (
  <PageShell title="Not found" crumbs={[{ label: "404" }]}>
    <h1 className="font-pixel text-lg leading-[1.6] sm:text-2xl">Nothing here.</h1>
    <p className="mt-4 text-dim">
      This page doesn't exist, or it moved.{" "}
      <Link to="/" className="link">Go to the homepage</Link>.
    </p>
  </PageShell>
);

export default NotFound;
