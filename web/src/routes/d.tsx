import { createFileRoute, useLocation } from "@tanstack/react-router";
import type { KeyboardEvent } from "react";

import { CodeDetail } from "@/components/codes/CodeDetail";
import { CodesTable, type CodesHome } from "@/components/codes/CodesTable";
import { BodyLookup } from "@/components/lookup/BodyLookup";
import { ReportBody, ReportHeadline } from "@/components/report/Report";
import { WithRegister } from "@/components/WithRegister";
import { content } from "@/content";
import { getIndex } from "@/data/derive";
import type { Register } from "@/data/types";
import { pageHead } from "@/lib/page-head";
import { codesSearchSchema, prune, type CodesSearch } from "@/lib/search-params";
import { useConfig } from "@/lib/use-config";

const direction = content.directions.d;

export const Route = createFileRoute("/d")({
  validateSearch: codesSearchSchema,
  head: () => pageHead(direction.title, direction.summary),
  component: DirectionD,
});

// The tab is the URL hash (#overview, #codes, #find), so a reviewer can link to one.
const TABS = ["overview", "codes", "find"] as const;
type Tab = (typeof TABS)[number];
const LABELS: Record<Tab, string> = {
  overview: content.report.tabOverview,
  codes: content.codes.tabCodes,
  find: content.codes.tabFind,
};
const HOME: CodesHome = { to: "/d/", hash: "codes" };

function Tabbed({ register }: { register: Register }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const hash = useLocation({ select: (location) => location.hash }).replace(/^#/, "");
  const { showRegister } = useConfig();

  const tabs = TABS.filter((tab) => tab !== "find" || showRegister);
  const active: Tab = tabs.find((tab) => tab === hash) ?? "overview";

  const open = (tab: Tab) => {
    void navigate({ to: "./", search: (prev) => prev, hash: tab, resetScroll: false }).then(() =>
      document.getElementById(`tab-${tab}`)?.focus(),
    );
  };
  const update = (patch: CodesSearch) =>
    void navigate({
      to: "./",
      search: (prev) => prune({ ...prev, ...patch }),
      hash: true,
      replace: true,
      resetScroll: false,
    });

  const onKeyDown = (event: KeyboardEvent) => {
    const at = tabs.indexOf(active);
    const next =
      event.key === "ArrowRight"
        ? tabs[(at + 1) % tabs.length]
        : event.key === "ArrowLeft"
          ? tabs[(at - 1 + tabs.length) % tabs.length]
          : event.key === "Home"
            ? tabs[0]
            : event.key === "End"
              ? tabs[tabs.length - 1]
              : undefined;
    if (!next) return;
    event.preventDefault();
    open(next);
  };

  return (
    <>
      <div role="tablist" aria-label={content.report.tabsLabel} className="mt-8 flex flex-wrap gap-x-6 border-b border-border" onKeyDown={onKeyDown}>
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`tab-${tab}`}
            aria-selected={tab === active}
            aria-controls={`panel-${tab}`}
            tabIndex={tab === active ? 0 : -1}
            className={`-mb-px cursor-pointer border-b-4 px-1 py-2 ${
              tab === active ? "border-foreground font-bold" : "border-transparent text-primary underline hover:text-link-hover"
            }`}
            onClick={() => open(tab)}
          >
            {LABELS[tab]}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} className="mt-6">
        {active === "overview" ? (
          <ReportBody
            register={register}
            lookup={
              <button type="button" className="link-button" onClick={() => open("find")}>
                {content.report.searchLink}
              </button>
            }
          />
        ) : active === "find" ? (
          <BodyLookup register={register} q={search.q} category={search.category} status={search.status} onChange={update} />
        ) : search.code ? (
          <CodeDetail
            key={search.code}
            register={register}
            code={getIndex(register).codeById.get(search.code)}
            search={search}
            home={HOME}
          />
        ) : (
          <CodesTable register={register} search={search} onChange={update} home={HOME} />
        )}
      </div>
    </>
  );
}

// Direction D: the report, with the codes table and the body search one tab away.
function DirectionD() {
  return (
    <>
      <p className="mb-2 text-muted-foreground">{direction.title}</p>
      <WithRegister>
        {(register) => (
          <>
            <ReportHeadline register={register} />
            <Tabbed register={register} />
          </>
        )}
      </WithRegister>
    </>
  );
}
