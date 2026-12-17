import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { TableScroll } from "@/components/TableScroll";
import { content } from "@/content";
import { codeLabel, codeRows, type CodeLabel, type CodeRow } from "@/data/derive";
import { NOLANS, type Register } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { prune, type CodesSearch } from "@/lib/search-params";
import { useConfig } from "@/lib/use-config";

const text = content.codes;
type SortKey = "bodies" | "name";
type Row = CodeRow & { label: CodeLabel };

/** Where the table lives: direction B, or the Codes tab of direction D. */
export interface CodesHome {
  to: "/b/" | "/d/";
  hash?: string;
}

interface CodesTableProps {
  register: Register;
  search: CodesSearch;
  onChange: (patch: CodesSearch) => void;
  home: CodesHome;
}

function SortHeader({ column, label, sort, dir, onSort, numeric }: {
  column: SortKey;
  label: string;
  sort: SortKey;
  dir: "asc" | "desc";
  onSort: (column: SortKey) => void;
  numeric?: boolean;
}) {
  const active = sort === column;
  return (
    <th scope="col" aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"} className={numeric ? "num" : undefined}>
      <button type="button" className="link-button font-bold" onClick={() => onSort(column)} title={text.sortBy(label)}>
        {label}
        <span aria-hidden="true" className="ml-1 inline-block w-3 text-foreground">
          {active ? (dir === "asc" ? "▲" : "▼") : ""}
        </span>
      </button>
    </th>
  );
}

/** The main view of direction B: one row per code. */
export function CodesTable({ register, search, onChange, home }: CodesTableProps) {
  const { showLinks } = useConfig();
  const sort: SortKey = search.sort === "name" ? "name" : "bodies";
  const dir: "asc" | "desc" = search.dir === "asc" || search.dir === "desc" ? search.dir : sort === "name" ? "asc" : "desc";
  const nolan = search.nolan ?? "";
  const kind = search.kind ?? "";

  const all = useMemo<Row[]>(() => codeRows(register).map((row) => ({ ...row, label: codeLabel(register, row) })), [register]);
  const rows = useMemo(() => {
    const filtered = all.filter((row) => (!nolan || row.nolan === nolan) && (!kind || row.kind === kind));
    const sign = dir === "asc" ? 1 : -1;
    const byName = (a: Row, b: Row) => a.label.primary.localeCompare(b.label.primary);
    return filtered.sort((a, b) =>
      sort === "name" ? sign * byName(a, b) : sign * (a.covered - b.covered) || byName(a, b),
    );
  }, [all, nolan, kind, sort, dir]);

  const onSort = (column: SortKey) => {
    const next = sort === column ? (dir === "asc" ? "desc" : "asc") : column === "name" ? "asc" : "desc";
    onChange({ sort: column, dir: next });
  };

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="codes-nolan" className="block font-bold">
            {text.filterNolan}
          </label>
          <select id="codes-nolan" className="field" value={nolan} onChange={(event) => onChange({ nolan: event.target.value })}>
            <option value="">{text.anyNolan}</option>
            {NOLANS.map((value) => (
              <option key={value} value={value}>
                {content.nolanShort[value]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="codes-kind" className="block font-bold">
            {text.filterKind}
          </label>
          <select id="codes-kind" className="field" value={kind} onChange={(event) => onChange({ kind: event.target.value })}>
            <option value="">{text.anyKind}</option>
            <option value="shared">{content.kind.shared}</option>
            <option value="own">{content.kind.own}</option>
          </select>
        </div>
      </div>

      <p role="status" className="mt-4 text-muted-foreground">
        {rows.length === 0 ? text.noCodes : text.shownCount(rows.length, all.length)}
      </p>

      {rows.length > 0 ? (
        <TableScroll label={text.tableCaption}>
          <table className="mt-2 min-w-[46rem]">
            <caption className="sr-only">{text.tableCaption}</caption>
            <thead>
              <tr>
                <SortHeader column="name" label={text.columns.name} sort={sort} dir={dir} onSort={onSort} />
                <th scope="col">{text.columns.kind}</th>
                <th scope="col">{text.columns.sector}</th>
                <SortHeader column="bodies" label={text.columns.bodies} sort={sort} dir={dir} onSort={onSort} numeric />
                <th scope="col">{text.columns.nolan}</th>
                {showLinks ? <th scope="col">{text.columns.link}</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">
                    <Link
                      to={home.to}
                      {...(home.hash ? { hash: home.hash } : {})}
                      search={prune({ ...search, tab: undefined, code: row.id })}
                      resetScroll={false}
                    >
                      {row.label.primary}
                    </Link>
                    {row.label.secondary ? (
                      <span className="block text-sm text-muted-foreground">{row.label.secondary}</span>
                    ) : null}
                  </th>
                  <td>{content.kind[row.kind] ?? row.kind}</td>
                  <td>{row.sector}</td>
                  <td className="num">{formatNumber(row.covered)}</td>
                  <td>{content.nolanShort[row.nolan] ?? content.nolanShort.unmarked}</td>
                  {showLinks ? (
                    <td>
                      {row.url ? (
                        <a href={row.url} rel="noopener noreferrer" aria-label={text.linkLabel(row.label.primary)}>
                          {text.linkText}
                        </a>
                      ) : (
                        <span className="text-muted-foreground">{text.noLink}</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      ) : null}
    </div>
  );
}
