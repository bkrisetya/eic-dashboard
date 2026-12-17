import { useId, useMemo, useState } from "react";

import { CodeName } from "@/components/CodeName";
import { content } from "@/content";
import { codeLabel, codeShares, nolanByBody } from "@/data/derive";
import type { Register } from "@/data/types";
import { squarify, type Rect } from "@/lib/chart-layout";
import { formatNumber, formatShare } from "@/lib/format";
import { useWidth } from "@/lib/use-width";

import { ChartFrame, ChartNote } from "./ChartFrame";
import { OWN_SHADE, SHARED_SHADES } from "./colours";

const text = content.charts;
const CHAR = 7.6; // average character width at 14px, to decide whether a label fits
const LINE = 18;
const PAD = 8;

/** The label wrapped to the rectangle, or null if it does not fit. */
function wrapLabel(label: string, width: number, height: number): string[] | null {
  const maxChars = Math.floor((width - PAD * 2) / CHAR);
  const maxLines = Math.floor((height - PAD * 2) / LINE);
  if (maxChars < 4 || maxLines < 1) return null;
  const lines: string[] = [];
  let line = "";
  for (const word of label.split(" ")) {
    if (word.length > maxChars) return null;
    const next = line ? `${line} ${word}` : word;
    if (next.length <= maxChars) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length <= maxLines ? lines : null;
}

interface Cell {
  key: string;
  label: string;
  count: number;
  fill: string;
  text: string;
}

interface CellsProps {
  cells: Cell[];
  rects: Rect[];
  width: number;
  height: number;
  total: number;
  label: string;
  showCounts: boolean;
}

function Cells({ cells, rects, width, height, total, label, showCounts }: CellsProps) {
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="block">
      {cells.map((cell, index) => {
        const rect = rects[index];
        if (!rect || rect.width < 1 || rect.height < 1) return null;
        const withCount = showCounts ? wrapLabel(cell.label, rect.width, rect.height - LINE) : null;
        const lines = withCount ?? wrapLabel(cell.label, rect.width, rect.height);
        return (
          <g key={cell.key}>
            <title>{text.treemap.cell(cell.label, cell.count, total)}</title>
            <rect
              x={rect.x + 1}
              y={rect.y + 1}
              width={Math.max(0, rect.width - 2)}
              height={Math.max(0, rect.height - 2)}
              className={cell.fill}
            />
            {lines ? (
              <text x={rect.x + PAD} y={rect.y + PAD + 12} className={`text-sm ${cell.text}`}>
                {lines.map((line, i) => (
                  <tspan key={i} x={rect.x + PAD} dy={i === 0 ? 0 : LINE}>
                    {line}
                  </tspan>
                ))}
                {withCount ? (
                  <tspan x={rect.x + PAD} dy={LINE} className="font-bold tabular-nums">
                    {formatNumber(cell.count)}
                  </tspan>
                ) : null}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/** One rectangle per code, sized by bodies. Own codes are one block that opens into its own treemap. */
export function CodeTreemap({ register }: { register: Register }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [open, setOpen] = useState(false);
  const ownId = useId();
  const { total, shared, own, ownBodies } = useMemo(() => codeShares(register), [register]);
  const noCode = useMemo(() => nolanByBody(register).noCode, [register]);

  const narrow = width < 480;
  const height = narrow ? 280 : 360;
  const ownHeight = narrow ? 240 : 260;
  const ownWidth = Math.max(0, width - 20); // the opened block is indented behind a rule

  const cells = useMemo<Cell[]>(() => {
    const last = SHARED_SHADES.length - 1;
    const blocks: Cell[] = shared.map((row, index) => {
      const shade = SHARED_SHADES[Math.min(index, last)] ?? SHARED_SHADES[0];
      return { key: row.id, label: row.short, count: row.covered, fill: shade.fill, text: shade.text };
    });
    if (ownBodies > 0) {
      blocks.push({ key: "own", label: text.treemap.ownBlock(own.length), count: ownBodies, fill: OWN_SHADE.fill, text: OWN_SHADE.text });
    }
    return blocks;
  }, [shared, own.length, ownBodies]);
  const rects = useMemo(() => squarify(cells.map((cell) => cell.count), width, height), [cells, width, height]);

  const ownCells = useMemo<Cell[]>(
    () => own.map((row) => ({ key: row.id, label: codeLabel(register, row).short, count: row.covered, fill: OWN_SHADE.fill, text: OWN_SHADE.text })),
    [own, register],
  );
  const ownRects = useMemo(() => squarify(ownCells.map((cell) => cell.count), ownWidth, ownHeight), [ownCells, ownWidth, ownHeight]);

  const ownRect = ownBodies > 0 ? rects[rects.length - 1] : undefined;
  const largest = shared[0];

  return (
    <ChartFrame
      title={text.treemap.title}
      takeaway={largest ? text.treemap.takeaway(largest.short, largest.covered, total, own.length, ownBodies) : text.treemap.empty}
      table={
        <table className="min-w-[36rem]">
          <thead>
            <tr>
              <th scope="col">{text.columns.code}</th>
              <th scope="col">{text.columns.kind}</th>
              <th scope="col" className="num">{text.columns.bodies}</th>
              <th scope="col" className="num">{text.columns.share}</th>
            </tr>
          </thead>
          <tbody>
            {[...shared, ...own].map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  <CodeName register={register} code={row} link />
                </th>
                <td>{content.kind[row.kind] ?? row.kind}</td>
                <td className="num">{formatNumber(row.covered)}</td>
                <td className="num">{formatShare(row.covered, total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div ref={ref} className="relative">
        <Cells
          cells={cells}
          rects={rects}
          width={width}
          height={height}
          total={total}
          label={text.treemap.label(shared.length, total - noCode)}
          showCounts
        />
        {ownRect ? (
          // Mouse shortcut on the block itself. The button below does the same from the keyboard.
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            title={open ? text.treemap.hideOwn : text.treemap.showOwn(own.length)}
            className="absolute cursor-pointer"
            style={{ left: ownRect.x, top: ownRect.y, width: ownRect.width, height: ownRect.height }}
            onClick={() => setOpen(!open)}
          />
        ) : null}
      </div>

      {own.length > 0 ? (
        <p className="mt-2">
          <span aria-hidden="true" className="mr-2 inline-block size-3 bg-series-own" />
          <button type="button" className="link-button" aria-expanded={open} aria-controls={ownId} onClick={() => setOpen(!open)}>
            {open ? text.treemap.hideOwn : text.treemap.showOwn(own.length)}
          </button>
        </p>
      ) : null}
      <div id={ownId} hidden={!open} className="mt-3 border-l-4 border-series-own pl-4">
        <h3 className="mb-2 font-bold">{text.treemap.ownHeading}</h3>
        {open ? (
          <div className="overflow-hidden">
            <Cells
              cells={ownCells}
              rects={ownRects}
              width={ownWidth}
              height={ownHeight}
              total={total}
              label={text.treemap.ownLabel(own.length)}
              showCounts={false}
            />
          </div>
        ) : null}
      </div>
      <ChartNote>{text.treemap.note(noCode)}</ChartNote>
    </ChartFrame>
  );
}
