import { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { PixelArt } from "../components/PixelArt";
import { hero } from "../lib/hero";

const NotFound = () => {
  const { pathname } = useLocation();
  return (
    <PageShell title="404 · Kernel Panic" crumbs={[{ label: "404" }]}>
      <p className="label text-pico-red">
        <span className="mr-2">[KERNEL PANIC]</span>exit code 404
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <div className="w-[72px] shrink-0 border-2 border-faint p-2">
          <PixelArt sprite={hero[0].idle0} scale={1} className="h-auto w-full" label="Lost adventurer" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-pixel text-base leading-[1.6] sm:text-2xl">
            Dungeon room not found.
          </h1>
          <p className="mt-3 text-dim">
            <span className="text-pico-yellow">$</span> stat {pathname} — no such file or directory.
          </p>
          <p className="mt-1 text-faint">
            The adventurer wandered off the map. Respawn back at home base.
          </p>
        </div>
      </div>
      <div className="mt-8">
        <Link to="/" className="btn" style={{ "--c": "#00e436" } as CSSProperties}>
          ▶ cd ~/arihant
        </Link>
      </div>
    </PageShell>
  );
};

export default NotFound;
