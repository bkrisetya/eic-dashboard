import type { ReactNode } from "react";

import { CodeReachBar } from "@/components/charts/CodeReachBar";
import { CodeTreemap } from "@/components/charts/CodeTreemap";
import { NolanBodiesChart } from "@/components/charts/NolanBodiesChart";
import { OwnCodesChart } from "@/components/charts/OwnCodesChart";
import { OverallStatus, SectorSmallMultiples } from "@/components/charts/SectorSmallMultiples";
import { content } from "@/content";
import { summarise } from "@/data/derive";
import type { Register } from "@/data/types";
import { useConfig } from "@/lib/use-config";

import { SectorTable } from "./SectorTable";

const text = content.report;

/** The finding, as the page heading, with the figures behind it. */
export function ReportHeadline({ register }: { register: Register }) {
  const { total, byStatus } = summarise(register);
  const share = (count: number) => (total > 0 ? count / total : 0);
  return (
    <>
      <h1 className="max-w-[44rem] text-3xl sm:text-4xl">{text.headline(share(byStatus.shared), share(byStatus.own))}</h1>
      <p className="mt-4 max-w-[44rem] text-xl">{text.figures(byStatus.shared, byStatus.own, total)}</p>
      <p className="mt-2 text-muted-foreground">{text.basis(total, register.meta.asOf)}</p>
    </>
  );
}

function Divided({ children }: { children: ReactNode }) {
  return <div className="mt-8 border-t border-border pt-8">{children}</div>;
}

interface ReportBodyProps {
  register: Register;
  /** The link or button that takes the reader to the body search. */
  lookup: ReactNode;
}

/** Everything under the headline: the overall bar, the charts, the sector table and the caveats. */
export function ReportBody({ register, lookup }: ReportBodyProps) {
  const { showRegister } = useConfig();
  return (
    <>
      <section className="mt-8" aria-labelledby="status-heading">
        <h2 id="status-heading" className="mb-3 text-2xl">{text.statusHeading}</h2>
        <OverallStatus register={register} />
      </section>

      <Divided>
        <CodeReachBar register={register} />
      </Divided>
      <Divided>
        <CodeTreemap register={register} />
      </Divided>
      <Divided>
        <NolanBodiesChart register={register} />
      </Divided>
      <Divided>
        <SectorSmallMultiples register={register} overallRow={false} />
      </Divided>
      <Divided>
        <OwnCodesChart register={register} />
      </Divided>

      <Divided>
        <section aria-labelledby="sector-heading">
          <h2 id="sector-heading" className="mb-3 text-2xl">{text.sectorHeading}</h2>
          <SectorTable register={register} />
        </section>
      </Divided>

      <section className="mt-10 max-w-[44rem]" aria-labelledby="how-heading">
        <h2 id="how-heading" className="mb-3 text-2xl">{text.howHeading}</h2>
        <ul className="list-disc space-y-2 pl-5">
          {text.caveats.map((caveat) => (
            <li key={caveat}>{caveat}</li>
          ))}
        </ul>
      </section>

      {showRegister ? (
        <section className="mt-10" aria-labelledby="search-heading">
          <h2 id="search-heading" className="mb-3 text-2xl">{text.searchHeading}</h2>
          <p>{lookup}</p>
        </section>
      ) : (
        <p className="mt-10">{content.registerHidden}</p>
      )}
    </>
  );
}
