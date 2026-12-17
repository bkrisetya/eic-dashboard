import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import { content } from "@/content";
import { getIndex, searchBodies, SEARCH_LIMIT } from "@/data/derive";
import { STATUSES, type Register } from "@/data/types";
import type { LookupSearch } from "@/lib/search-params";

import { BodyPanel } from "./BodyPanel";

const text = content.lookup;
const DEBOUNCE_MS = 150;

interface BodyLookupProps extends LookupSearch {
  register: Register;
  onChange: (patch: LookupSearch) => void;
  /** Rendered between the results and the filters. */
  children?: ReactNode;
}

/** Search box, results (capped) and category/status filters. Used by directions A and B. */
export function BodyLookup({ register, q = "", category = "", status = "", onChange, children }: BodyLookupProps) {
  const ids = useId();
  const [typed, setTyped] = useState(q);
  const [openId, setOpenId] = useState<string | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Debounce: the URL (and so the filtering) only updates once typing pauses.
  useEffect(() => {
    if (typed === q) return;
    const timer = setTimeout(() => onChangeRef.current({ q: typed }), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [typed, q]);

  const index = getIndex(register);
  const active = q.trim() !== "" || category !== "" || status !== "";
  const { results, total } = useMemo(
    () => (active ? searchBodies(register, { q, category, status }) : { results: [], total: 0 }),
    [register, active, q, category, status],
  );

  return (
    <div>
      <label htmlFor={`${ids}-q`} className="block text-xl font-bold">
        {text.searchLabel}
      </label>
      <p id={`${ids}-hint`} className="text-muted-foreground">
        {text.searchHint}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          id={`${ids}-q`}
          type="search"
          className="field min-h-12 min-w-0 flex-1 basis-56 text-lg"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-describedby={`${ids}-hint`}
          autoComplete="off"
          spellCheck={false}
        />
        {typed !== "" ? (
          <button
            type="button"
            className="btn min-h-12"
            onClick={() => {
              setTyped("");
              onChange({ q: "" });
            }}
          >
            {text.clear}
          </button>
        ) : null}
      </div>

      <div role="status" aria-live="polite" className="mt-3">
        {active ? <p>{total === 0 ? text.resultsNone : text.resultsCount(results.length, total)}</p> : null}
      </div>

      {results.length > 0 ? (
        <section aria-label={text.resultsHeading} className="mt-2">
          <ul className="border-t border-border">
            {results.map((body) => {
              const open = openId === body.id;
              const panelId = `${ids}-panel-${body.id}`;
              return (
                <li key={body.id} className="border-b border-border">
                  <button
                    type="button"
                    className="link-button block w-full py-2"
                    aria-expanded={open}
                    aria-controls={open ? panelId : undefined}
                    onClick={() => setOpenId(open ? null : body.id)}
                  >
                    <span className="font-bold">{body.name}</span>
                  </button>
                  {open ? (
                    <BodyPanel
                      id={panelId}
                      body={body}
                      code={body.codeId ? index.codeById.get(body.codeId) : undefined}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
          {total > SEARCH_LIMIT ? <p className="mt-2 text-muted-foreground">{text.resultsCount(results.length, total)}</p> : null}
        </section>
      ) : null}

      {children ? <div className="mt-8">{children}</div> : null}

      <fieldset className="mt-8">
        <legend className="text-xl font-bold">{text.filtersHeading}</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${ids}-category`} className="block font-bold">
              {text.categoryLabel}
            </label>
            <select
              id={`${ids}-category`}
              className="field"
              value={category}
              onChange={(event) => onChange({ category: event.target.value })}
            >
              <option value="">{text.anyCategory}</option>
              {index.categories.map(({ name, count }) => (
                <option key={name} value={name}>
                  {text.categoryOption(name, count)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${ids}-status`} className="block font-bold">
              {text.statusLabel}
            </label>
            <select
              id={`${ids}-status`}
              className="field"
              value={status}
              onChange={(event) => onChange({ status: event.target.value })}
            >
              <option value="">{text.anyStatus}</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {content.status[value]}
                </option>
              ))}
            </select>
          </div>
        </div>
        {category !== "" || status !== "" ? (
          <button type="button" className="link-button mt-3" onClick={() => onChange({ category: "", status: "" })}>
            {text.clearFilters}
          </button>
        ) : null}
      </fieldset>
    </div>
  );
}
