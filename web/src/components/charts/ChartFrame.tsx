import { useId, type ReactNode } from "react";

import { TableScroll } from "@/components/TableScroll";
import { content } from "@/content";

interface ChartFrameProps {
  /** The question the chart answers. */
  title: string;
  /** One line, computed from the data. */
  takeaway: string;
  /** The same figures as a table, behind a 'Show as table' disclosure. */
  table: ReactNode;
  compact?: boolean | undefined;
  children: ReactNode;
}

/** Title, takeaway, chart and table alternative: the shell every chart shares. */
export function ChartFrame({ title, takeaway, table, compact, children }: ChartFrameProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0">
      <h2 id={id} className={compact ? "text-xl" : "text-2xl"}>
        {title}
      </h2>
      <p className={`mt-2 max-w-[44rem] ${compact ? "" : "text-lg"}`}>{takeaway}</p>
      <div className="mt-4">{children}</div>
      <details className="mt-3">
        <summary className="link-button w-fit">{content.charts.showTable}</summary>
        <div className="mt-2">
          <TableScroll label={title}>{table}</TableScroll>
        </div>
      </details>
    </section>
  );
}

/** Small print under a chart. */
export function ChartNote({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-sm text-muted-foreground">{children}</p>;
}

/** Colour key, used only where the bars cannot be labelled directly. */
export function Key({ items }: { items: readonly { label: string; className: string }[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {items.map(({ label, className }) => (
        <li key={label}>
          <span aria-hidden="true" className={`mr-1.5 inline-block size-3 ${className}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
