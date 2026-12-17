import { useMemo } from "react";

import { CodeName } from "@/components/CodeName";
import { content } from "@/content";
import { codeReach, REACH_THRESHOLD } from "@/data/derive";
import type { Register } from "@/data/types";
import { formatNumber, formatShare } from "@/lib/format";

import { ChartRow, StackBar } from "./Bars";
import { ChartFrame, ChartNote } from "./ChartFrame";
import { NOLAN_FILL } from "./colours";

const text = content.charts;

/** The largest shared codes by bodies covered, each bar coloured by the code's Nolan coverage. */
export function CodeReachBar({ register, compact }: { register: Register; compact?: boolean }) {
  const { rows, total, sharedCount, reach } = useMemo(() => codeReach(register), [register]);
  const max = rows[0]?.covered ?? 0;
  const nolanOf = (row: (typeof rows)[number]) => content.nolanShort[row.nolan] ?? content.nolanShort.unmarked;

  return (
    <ChartFrame
      title={text.reach.title}
      takeaway={reach ? text.reach.takeaway(reach.k, reach.covered, total) : text.reach.noTakeaway(REACH_THRESHOLD)}
      compact={compact}
      table={
        <table>
          <thead>
            <tr>
              <th scope="col">{text.columns.code}</th>
              <th scope="col">{text.columns.nolan}</th>
              <th scope="col" className="num">{text.columns.bodies}</th>
              <th scope="col" className="num">{text.columns.share}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  <CodeName register={register} code={row} link />
                </th>
                <td>{nolanOf(row)}</td>
                <td className="num">{formatNumber(row.covered)}</td>
                <td className="num">{formatShare(row.covered, total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <ul>
        {rows.map((row) => (
          <ChartRow
            key={row.id}
            label={row.short}
            secondary={nolanOf(row)}
            bar={
              <StackBar
                segments={[{ key: row.id, value: row.covered, fill: NOLAN_FILL[row.nolan] ?? NOLAN_FILL.unmarked }]}
                length={max > 0 ? row.covered / max : 0}
              />
            }
            value={text.countAndShare(row.covered, total)}
            compact={compact}
          />
        ))}
      </ul>
      <ChartNote>{text.reach.note(rows.length, sharedCount)}</ChartNote>
    </ChartFrame>
  );
}
