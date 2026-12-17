import { useMemo } from "react";

import { content } from "@/content";
import { sectorStatus, SMALL_SECTOR, type StatusRow } from "@/data/derive";
import { STATUSES, type Register } from "@/data/types";
import { isWidened } from "@/lib/chart-layout";
import { formatNumber } from "@/lib/format";

import { ChartRow, StackBar } from "./Bars";
import { ChartFrame, ChartNote, Key } from "./ChartFrame";
import { STATUS_BG, STATUS_FILL } from "./colours";

const text = content.charts;
const MIN_WIDTH = 6; // thousandths of the bar, so a group of a few bodies is still visible

const segmentsOf = (row: StatusRow) => STATUSES.map((status) => ({ key: status, value: row.byStatus[status], fill: STATUS_FILL[status] }));
const widened = (row: StatusRow) => isWidened(STATUSES.map((status) => row.byStatus[status]), 1000, MIN_WIDTH);

/** All bodies by status as one bar, with every group labelled by its count and share. */
export function OverallStatus({ register }: { register: Register }) {
  const { overall } = useMemo(() => sectorStatus(register), [register]);
  return (
    <div>
      <StackBar segments={segmentsOf(overall)} minWidth={MIN_WIDTH} tall />
      <ul className="mt-3 grid max-w-[44rem] gap-x-8 gap-y-1 sm:grid-cols-2">
        {STATUSES.map((status) => (
          <li key={status} className="flex items-baseline justify-between gap-3 border-b border-border py-1">
            <span>
              <span aria-hidden="true" className={`mr-2 inline-block size-3 ${STATUS_BG[status]}`} />
              {content.status[status]}
            </span>
            <span className="text-right tabular-nums">{text.countAndShare(overall.byStatus[status], overall.bodies)}</span>
          </li>
        ))}
      </ul>
      {widened(overall) ? <ChartNote>{text.scaleNote}</ChartNote> : null}
    </div>
  );
}

interface SectorSmallMultiplesProps {
  register: Register;
  compact?: boolean;
  /** Start with a row for all sectors together. */
  overallRow?: boolean;
}

/** One 100% bar of status per sector, largest first; small sectors are grouped. */
export function SectorSmallMultiples({ register, compact, overallRow = true }: SectorSmallMultiplesProps) {
  const { overall, rows, other, small } = useMemo(() => sectorStatus(register), [register]);
  const lowest = rows.reduce<StatusRow | undefined>(
    (min, row) => (!min || row.byStatus.shared / row.bodies < min.byStatus.shared / min.bodies ? row : min),
    undefined,
  );
  const shown = [
    ...(overallRow ? [{ ...overall, sector: text.sectors.all }] : []),
    ...rows,
    ...(other ? [{ ...other, sector: text.sectors.other }] : []),
  ];
  const tableRows = [...rows, ...small, { ...overall, sector: text.sectors.all }];

  return (
    <ChartFrame
      title={text.sectors.title}
      takeaway={
        lowest
          ? text.sectors.takeaway(lowest.sector, lowest.byStatus.shared, lowest.bodies)
          : text.sectors.takeawayOverall(overall.byStatus.shared, overall.bodies)
      }
      compact={compact}
      table={
        <table className="min-w-[36rem]">
          <thead>
            <tr>
              <th scope="col">{text.columns.sector}</th>
              {STATUSES.map((status) => (
                <th key={status} scope="col" className="num">{content.status[status]}</th>
              ))}
              <th scope="col" className="num">{text.columns.bodies}</th>
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row) => (
              <tr key={row.sector}>
                <th scope="row">{row.sector}</th>
                {STATUSES.map((status) => (
                  <td key={status} className="num">{formatNumber(row.byStatus[status])}</td>
                ))}
                <td className="num">{formatNumber(row.bodies)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <Key items={STATUSES.map((status) => ({ label: content.status[status], className: STATUS_BG[status] }))} />
      <ul>
        {shown.map((row) => (
          <ChartRow
            key={row.sector}
            label={row.sector}
            bar={<StackBar segments={segmentsOf(row)} minWidth={MIN_WIDTH} />}
            value={formatNumber(row.bodies)}
            valueWidth="w-14"
            compact={compact}
          />
        ))}
      </ul>
      {small.length > 0 ? (
        <details className="mt-2">
          <summary className="link-button w-fit">{text.sectors.otherSummary(small.length, SMALL_SECTOR)}</summary>
          <ul className="mt-2 list-disc pl-5 tabular-nums">
            {small.map((row) => (
              <li key={row.sector}>{text.sectors.otherItem(row.sector, row.bodies)}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {shown.some(widened) ? <ChartNote>{text.scaleNote}</ChartNote> : null}
    </ChartFrame>
  );
}
