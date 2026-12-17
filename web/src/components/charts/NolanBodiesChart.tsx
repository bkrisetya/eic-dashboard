import { useMemo } from "react";

import { content } from "@/content";
import { nolanByBody } from "@/data/derive";
import { NOLANS, type Register } from "@/data/types";
import { formatNumber, formatShare } from "@/lib/format";

import { ChartRow, StackBar } from "./Bars";
import { ChartFrame, ChartNote } from "./ChartFrame";
import { NOLAN_FILL } from "./colours";

const text = content.charts;

/** Bodies counted by the Nolan coverage of the code that applies to them. */
export function NolanBodiesChart({ register, compact }: { register: Register; compact?: boolean }) {
  const { counts, noCode } = useMemo(() => nolanByBody(register), [register]);
  const total = register.bodies.length;
  const max = Math.max(...NOLANS.map((level) => counts[level]));

  return (
    <ChartFrame
      title={text.nolan.title}
      takeaway={text.nolan.takeaway(counts.all, counts.unmarked, total)}
      compact={compact}
      table={
        <table>
          <thead>
            <tr>
              <th scope="col">{text.nolan.coverage}</th>
              <th scope="col" className="num">{text.columns.bodies}</th>
              <th scope="col" className="num">{text.columns.share}</th>
            </tr>
          </thead>
          <tbody>
            {NOLANS.map((level) => (
              <tr key={level}>
                <th scope="row">{content.nolanShort[level]}</th>
                <td className="num">{formatNumber(counts[level])}</td>
                <td className="num">{formatShare(counts[level], total)}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">{text.nolan.noCode}</th>
              <td className="num">{formatNumber(noCode)}</td>
              <td className="num">{formatShare(noCode, total)}</td>
            </tr>
          </tbody>
        </table>
      }
    >
      <ul>
        {NOLANS.map((level) => (
          <ChartRow
            key={level}
            label={content.nolanShort[level]}
            bar={
              <StackBar
                segments={[{ key: level, value: counts[level], fill: NOLAN_FILL[level] }]}
                length={max > 0 ? counts[level] / max : 0}
              />
            }
            value={text.countAndShare(counts[level], total)}
            compact={compact}
          />
        ))}
      </ul>
      {noCode > 0 ? <ChartNote>{text.nolan.noCodeNote(noCode, total)}</ChartNote> : null}
    </ChartFrame>
  );
}
