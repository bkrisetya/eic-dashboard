import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { content } from "@/content";
import { useRegister } from "@/data/useRegister";

const NAV = [
  { to: "/a/", direction: content.directions.a },
  { to: "/b/", direction: content.directions.b },
  { to: "/c/", direction: content.directions.c },
  { to: "/d/", direction: content.directions.d },
] as const;

/** Release builds publish one direction (scripts/release.sh sets VITE_RELEASE_ROUTE=a|b|c|d):
 * the design-review navigation is dropped and the title links to that direction. */
const RELEASE_ROUTE = import.meta.env.VITE_RELEASE_ROUTE;

function SampleBanner() {
  return (
    <div className="sticky top-0 z-10 bg-foreground text-background" data-testid="sample-banner">
      <p className="mx-auto max-w-[960px] px-4 py-1 text-sm font-bold">
        {content.site.sampleBanner}
      </p>
    </div>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const { data } = useRegister();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:bg-background focus:p-2"
      >
        {content.site.skipLink}
      </a>
      {data?.meta.sample ? <SampleBanner /> : null}
      <header className="border-b-2 border-foreground">
        <div className="mx-auto max-w-[960px] px-4 py-4">
          <Link
            to={RELEASE_ROUTE ? (`/${RELEASE_ROUTE}/` as "/a/") : "/"}
            className="text-lg font-bold text-foreground no-underline hover:underline"
          >
            {content.site.title}
          </Link>
          {RELEASE_ROUTE ? null : (
            <nav aria-label={content.site.navLabel} className="mt-2">
              <ul className="flex flex-wrap gap-x-6 gap-y-1">
                {NAV.map(({ to, direction }) => (
                  <li key={to}>
                    <Link to={to} activeProps={{ className: "font-bold text-foreground" }}>
                      {direction.letter}: {direction.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[960px] grow px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-[960px] px-4 py-6 text-sm text-muted-foreground">
          <p>{content.site.preparedFor}</p>
          {data ? (
            <p className="mt-1">
              {content.site.asOf(data.meta.asOf)} {data.meta.note}
            </p>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
