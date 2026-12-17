import { createFileRoute, Link } from "@tanstack/react-router";

import { CodeReachBar } from "@/components/charts/CodeReachBar";
import { CodeTreemap } from "@/components/charts/CodeTreemap";
import { CodeDetail } from "@/components/codes/CodeDetail";
import { CodesTable, type CodesHome } from "@/components/codes/CodesTable";
import { BodyLookup } from "@/components/lookup/BodyLookup";
import { PageHeading } from "@/components/PageHeading";
import { WithRegister } from "@/components/WithRegister";
import { content } from "@/content";
import { getIndex, summarise } from "@/data/derive";
import type { Register } from "@/data/types";
import { pageHead } from "@/lib/page-head";
import { codesSearchSchema, prune, type CodesSearch } from "@/lib/search-params";
import { useConfig } from "@/lib/use-config";

const direction = content.directions.b;
const text = content.codes;
const HOME: CodesHome = { to: "/b/" };

export const Route = createFileRoute("/b")({
  validateSearch: codesSearchSchema,
  head: () => pageHead(direction.title, direction.summary),
  component: DirectionB,
});

function Headline({ register }: { register: Register }) {
  const { byStatus, sharedCodes } = summarise(register);
  return <p className="text-lg font-bold">{text.headline(byStatus.shared, sharedCodes, byStatus.own)}</p>;
}

function Tabs({ search, find }: { search: CodesSearch; find: boolean }) {
  const tabClass = (active: boolean) =>
    `-mb-px inline-block border-b-4 px-1 py-2 ${active ? "border-foreground font-bold text-foreground no-underline" : "border-transparent"}`;
  return (
    <nav aria-label={text.tabsLabel} className="mt-6 border-b border-border">
      <ul className="flex flex-wrap gap-x-6">
        <li>
          <Link
            to="/b/"
            search={prune({ ...search, tab: undefined })}
            resetScroll={false}
            className={tabClass(!find)}
            aria-current={find ? undefined : "page"}
          >
            {text.tabCodes}
          </Link>
        </li>
        <li>
          <Link
            to="/b/"
            search={prune({ ...search, tab: "find" })}
            resetScroll={false}
            className={tabClass(find)}
            aria-current={find ? "page" : undefined}
          >
            {text.tabFind}
          </Link>
        </li>
      </ul>
    </nav>
  );
}

// Direction B: the unit is the code, not the body.
function DirectionB() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { showRegister } = useConfig();
  const find = showRegister && search.tab === "find";
  const update = (patch: CodesSearch) =>
    void navigate({
      to: "./",
      search: (prev) => prune({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

  return (
    <>
      <PageHeading title={direction.title}>{text.intro}</PageHeading>
      <WithRegister>
        {(register) => (
          <>
            <Headline register={register} />
            {showRegister ? <Tabs search={search} find={find} /> : <p className="mt-4">{content.registerHidden}</p>}
            <div className="mt-6">
              {find ? (
                <BodyLookup
                  register={register}
                  q={search.q}
                  category={search.category}
                  status={search.status}
                  onChange={update}
                />
              ) : search.code ? (
                <CodeDetail
                  key={search.code}
                  register={register}
                  code={getIndex(register).codeById.get(search.code)}
                  search={search}
                  home={HOME}
                />
              ) : (
                <>
                  <CodeReachBar register={register} />
                  <div className="mt-8 border-t border-border pt-8">
                    <CodeTreemap register={register} />
                  </div>
                  <div className="mt-8 border-t border-border pt-8">
                    <h2 className="mb-4 text-2xl">{text.tableHeading}</h2>
                    <CodesTable register={register} search={search} onChange={update} home={HOME} />
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </WithRegister>
    </>
  );
}
