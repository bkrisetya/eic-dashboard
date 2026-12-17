import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Pager } from "@/components/Pager";
import { TableScroll } from "@/components/TableScroll";
import { content } from "@/content";
import { codeLabel, getIndex, searchBodies } from "@/data/derive";
import type { Code, Register } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { prune, type CodesSearch } from "@/lib/search-params";
import { useConfig } from "@/lib/use-config";

import type { CodesHome } from "./CodesTable";

const text = content.codes;
const PAGE_SIZE = 50;

interface CodeDetailProps {
  register: Register;
  code: Code | undefined;
  search: CodesSearch;
  home: CodesHome;
}

/** One code and the bodies it covers: searchable, 50 per page. */
export function CodeDetail({ register, code, search, home }: CodeDetailProps) {
  const { showLinks, showRegister } = useConfig();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const back = (
    <p>
      <Link to={home.to} {...(home.hash ? { hash: home.hash } : {})} search={prune({ ...search, code: undefined })} resetScroll={false}>
        {text.detail.back}
      </Link>
    </p>
  );

  const codeId = code?.id;
  const { results, total } = useMemo(
    () =>
      codeId
        ? searchBodies(register, { q: query, codeId }, PAGE_SIZE, (page - 1) * PAGE_SIZE)
        : { results: [], total: 0 },
    [register, codeId, query, page],
  );

  if (!code) {
    return (
      <div>
        {back}
        <p className="mt-4">{text.detail.notFound}</p>
      </div>
    );
  }

  const covered = getIndex(register).coveredByCode.get(code.id) ?? 0;
  const label = codeLabel(register, code);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const facts = [
    [text.columns.kind, content.kind[code.kind] ?? code.kind],
    [text.columns.sector, code.sector],
    [text.columns.bodies, formatNumber(covered)],
    [text.columns.nolan, content.nolanWords[code.nolan] ?? content.nolanWords.unmarked],
  ] as const;

  return (
    <div>
      {back}
      <h2 className="mt-4 text-2xl">{label.primary}</h2>
      {label.secondary ? <p className="text-muted-foreground">{label.secondary}</p> : null}
      <p className="mt-2">{text.detail.share(covered, register.bodies.length)}</p>
      <dl className="mt-3 border-y border-border py-2">
        {facts.map(([label, value]) => (
          <div key={label} className="py-1 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="font-bold">{label}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
        <div hidden={!showLinks} className="py-1 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
          <dt className="font-bold">{text.columns.link}</dt>
          <dd className="min-w-0 break-words">
            {showLinks && code.url ? (
              <a href={code.url} rel="noopener noreferrer">
                {content.lookup.panel.readCode}
              </a>
            ) : (
              content.lookup.panel.noLink
            )}
          </dd>
        </div>
      </dl>

      {showRegister ? (
        <>
      <h3 className="mt-8 text-xl">{text.detail.bodiesHeading}</h3>
      <label htmlFor="code-bodies-q" className="mt-3 block font-bold">
        {text.detail.searchLabel}
      </label>
      <input
        id="code-bodies-q"
        type="search"
        className="field max-w-[30rem]"
        value={query}
        autoComplete="off"
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(1);
        }}
      />
      <p role="status" className="mt-3 text-muted-foreground">
        {text.detail.count(from, from + results.length - 1, total)}
      </p>

      {results.length > 0 ? (
        <TableScroll label={text.detail.bodiesHeading}>
          <table className="mt-2">
            <thead>
              <tr>
                <th scope="col">{text.detail.columns.name}</th>
                <th scope="col">{text.detail.columns.category}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((body) => (
                <tr key={body.id}>
                  <th scope="row">{body.name}</th>
                  <td>{body.category}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      ) : null}
      <Pager page={page} pages={pages} onPage={setPage} />
        </>
      ) : (
        <p className="mt-6">{content.registerHidden}</p>
      )}
    </div>
  );
}
