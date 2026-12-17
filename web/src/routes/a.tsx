import { createFileRoute } from "@tanstack/react-router";

import { NolanBodiesChart } from "@/components/charts/NolanBodiesChart";
import { SectorSmallMultiples } from "@/components/charts/SectorSmallMultiples";
import { BodyLookup } from "@/components/lookup/BodyLookup";
import { SummaryStrip } from "@/components/lookup/SummaryStrip";
import { PageHeading } from "@/components/PageHeading";
import { WithRegister } from "@/components/WithRegister";
import { content } from "@/content";
import { pageHead } from "@/lib/page-head";
import { lookupSearchSchema, prune, type LookupSearch } from "@/lib/search-params";
import { useConfig } from "@/lib/use-config";

const direction = content.directions.a;

export const Route = createFileRoute("/a")({
  validateSearch: lookupSearchSchema,
  head: () => pageHead(direction.title, direction.summary),
  component: DirectionA,
});

// Direction A: the search box is the page.
function DirectionA() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { showRegister } = useConfig();
  const update = (patch: LookupSearch) =>
    void navigate({
      to: "./",
      search: (prev) => prune({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

  return (
    <>
      <PageHeading title={direction.title}>{content.lookup.intro}</PageHeading>
      <WithRegister>
        {(register) => (
          <>
            {showRegister ? (
              <BodyLookup register={register} q={search.q} category={search.category} status={search.status} onChange={update}>
                <SummaryStrip register={register} />
              </BodyLookup>
            ) : (
              <>
                <p className="mb-6">{content.registerHidden}</p>
                <SummaryStrip register={register} />
              </>
            )}
            <div className="mt-10 grid gap-10 border-t border-border pt-8 md:grid-cols-2">
              <SectorSmallMultiples register={register} compact />
              <NolanBodiesChart register={register} compact />
            </div>
          </>
        )}
      </WithRegister>
    </>
  );
}
