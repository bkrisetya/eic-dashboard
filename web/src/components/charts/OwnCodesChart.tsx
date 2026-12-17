import { useMemo } from "react";

import { content } from "@/content";
import { ownCodesBySector } from "@/data/derive";
import { NOLANS, type Register } from "@/data/types";
import { formatNumber } from "@/lib/format";

import { ChartRow, StackBar } from "./Bars";
import { ChartFrame, Key } from "./ChartFrame";
import { NOLAN_BG, NOLAN_FILL } from "./colours";

const text = content.charts;

/** Own codes only: one bar per sector, split by the Nolan coverage of each code. */
export function OwnCodesChart({ register, compact }: { register: Register; compact?: boolean }) {
  const { rows, total, byNolan } = useMemo(() => ownCodesBySector(register), [register]);
  const top = rows[0];

  return (
    <ChartFrame
      title={text.own.title}
      takeaway={top ? text.own.takeaway(top.sector, top.total, total, byNolan.all) : text.own.empty}
      compact={compact}
      table={
        <table className="min-w-[36rem]">
          <thead>
            <tr>
              <th scope="col">{text.columns.sector}</th>
              {NOLANS.map((level) => (
                <th key={level} scope="col" className="num">{content.nolanShort[level]}</th>
              ))}
              <th scope="col" className="num">{text.columns.ownCodes}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.sector}>
                <th scope="row">{row.sector}</th>
                {NOLANS.map((level) => (
                  <td key={level} className="num">{formatNumber(row.byNolan[level])}</td>
                ))}
                <td className="num">{formatNumber(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <Key items={NOLANS.map((level) => ({ label: content.nolanShort[level], className: NOLAN_BG[level] }))} />
      <ul>
        {rows.map((row) => (
          <ChartRow
            key={row.sector}
            label={row.sector}
            bar={
              <StackBar
                segments={NOLANS.map((level) => ({ key: level, value: row.byNolan[level], fill: NOLAN_FILL[level] }))}
                length={top ? row.total / top.total : 0}
              />
            }
            value={formatNumber(row.total)}
            valueWidth="w-10"
            compact={compact}
          />
        ))}
      </ul>
    </ChartFrame>
  );
}
