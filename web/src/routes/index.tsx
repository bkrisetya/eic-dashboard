import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeading } from "@/components/PageHeading";
import { content } from "@/content";
import { pageHead } from "@/lib/page-head";
import { useConfig } from "@/lib/use-config";

export const Route = createFileRoute("/")({
  head: () => pageHead(content.site.title, content.chooser.intro),
  component: Chooser,
});

const DIRECTIONS = [
  { to: "/a/", direction: content.directions.a },
  { to: "/b/", direction: content.directions.b },
  { to: "/c/", direction: content.directions.c },
  { to: "/d/", direction: content.directions.d },
] as const;

// Sets ?links= and ?register=, which every link on the site then carries along.
function ReviewSettings() {
  const { showLinks, showRegister } = useConfig();
  const navigate = Route.useNavigate();
  const text = content.review;
  const boxes = [
    {
      label: text.showLinks,
      checked: showLinks,
      set: (on: boolean) => void navigate({ to: "./", search: (prev) => ({ ...prev, links: on ? 1 : 0 }), replace: true, resetScroll: false }),
    },
    {
      label: text.showRegister,
      checked: showRegister,
      set: (on: boolean) => void navigate({ to: "./", search: (prev) => ({ ...prev, register: on ? 1 : 0 }), replace: true, resetScroll: false }),
    },
  ];
  return (
    <fieldset className="mt-8 max-w-[40rem] border border-border px-4 pb-3 pt-2">
      <legend className="px-1 font-bold">{text.heading}</legend>
      {boxes.map(({ label, checked, set }) => (
        <label key={label} className="flex items-center gap-3 py-1">
          <input type="checkbox" className="size-5 shrink-0 accent-foreground" checked={checked} onChange={(event) => set(event.target.checked)} />
          {label}
        </label>
      ))}
      <p className="mt-1 text-sm text-muted-foreground">{text.hint}</p>
    </fieldset>
  );
}

function Chooser() {
  return (
    <>
      <PageHeading title={content.chooser.heading}>{content.chooser.intro}</PageHeading>
      <ul aria-label={content.chooser.listLabel} className="max-w-[40rem] border-t border-border">
        {DIRECTIONS.map(({ to, direction }) => (
          <li key={to} className="border-b border-border py-4">
            <h2 className="text-xl">
              <Link to={to}>{content.directionLabel(direction.letter, direction.title)}</Link>
            </h2>
            <p className="mt-1">{direction.summary}</p>
          </li>
        ))}
      </ul>
      <ReviewSettings />
    </>
  );
}
