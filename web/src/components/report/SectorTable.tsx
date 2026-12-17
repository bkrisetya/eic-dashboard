import { TableScroll } from "@/components/TableScroll";
import { content } from "@/content";
import { sectorRows } from "@/data/derive";
import type { Register } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { useConfig } from "@/lib/use-config";

const text = content.report;

export function SectorTable({ register }: { register: Register }) {
  const rows = sectorRows(register);
  const { showLinks } = useConfig();
  return (
    <TableScroll label={text.sectorCaption}>
      <table className="min-w-[42rem]">
        <caption className="sr-only">{text.sectorCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{text.sectorColumns.sector}</th>
            <th scope="col" className="num">{text.sectorColumns.bodies}</th>
            <th scope="col">{text.sectorColumns.mainCode}</th>
            <th scope="col">{text.sectorColumns.nolan}</th>
            <th scope="col" className="num">{text.sectorColumns.own}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.sector}>
              <th scope="row">{row.sector}</th>
              <td className="num">{formatNumber(row.bodies)}</td>
              <td>
                {row.mainCode ? (
                  showLinks && row.mainCode.url ? (
                    <a href={row.mainCode.url} rel="noopener noreferrer" title={row.mainCode.name}>
                      {row.mainCode.short}
                    </a>
                  ) : (
                    row.mainCode.short
                  )
                ) : (
                  text.noMainCode
                )}
              </td>
              <td>
                {row.mainCode
                  ? (content.nolanShort[row.mainCode.nolan] ?? content.nolanShort.unmarked)
                  : text.notApplicable}
              </td>
              <td className="num">{formatNumber(row.ownCodes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
