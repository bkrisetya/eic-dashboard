import { createFileRoute, Link } from "@tanstack/react-router";

import { ReportBody, ReportHeadline } from "@/components/report/Report";
import { WithRegister } from "@/components/WithRegister";
import { content } from "@/content";
import { pageHead } from "@/lib/page-head";

const direction = content.directions.c;

export const Route = createFileRoute("/c")({
  head: () => pageHead(direction.title, direction.summary),
  component: DirectionC,
});

// Direction C: reads like a two-minute briefing, finding first.
function DirectionC() {
  return (
    <>
      <p className="mb-2 text-muted-foreground">{direction.title}</p>
      <WithRegister>
        {(register) => (
          <>
            <ReportHeadline register={register} />
            <ReportBody register={register} lookup={<Link to="/a/">{content.report.searchLink}</Link>} />
          </>
        )}
      </WithRegister>
    </>
  );
}
