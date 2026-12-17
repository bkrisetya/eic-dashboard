import type { ReactNode } from "react";

import { stackSegments } from "@/lib/chart-layout";

const UNITS = 1000;

interface StackBarProps {
  segments: readonly { key: string; value: number; fill: string }[];
  /** Length of the whole bar as a share of the space available, 0 to 1. */
  length?: number;
  /** Narrowest a non-zero segment is drawn, in thousandths of the space. */
  minWidth?: number;
  tall?: boolean;
}

/** One horizontal bar, in one or more segments. Decorative: the figures sit beside it as text. */
export function StackBar({ segments, length = 1, minWidth = 0, tall }: StackBarProps) {
  const total = segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0);
  const width = total > 0 ? Math.max(length * UNITS, 3) : 0;
  const placed = stackSegments(segments.map((segment) => segment.value), width, minWidth, segments.length > 1 ? 2 : 0);
  return (
    <svg
      viewBox={`0 0 ${UNITS} 20`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={`block w-full ${tall ? "h-10" : "h-5"}`}
    >
      {segments.map((segment, index) => {
        const at = placed[index];
        return at ? <rect key={segment.key} x={at.x} y={0} width={at.width} height={20} className={segment.fill} /> : null;
      })}
    </svg>
  );
}

interface ChartRowProps {
  label: ReactNode;
  /** Smaller text under the label. */
  secondary?: ReactNode;
  bar: ReactNode;
  /** The figure, as text at the end of the bar. */
  value: string;
  /** Width class of the figure column, so the bars line up. */
  valueWidth?: string;
  /** Always put the label above the bar. */
  compact?: boolean | undefined;
}

/** A labelled bar: label, bar, figure. The label moves above the bar on narrow screens. */
export function ChartRow({ label, secondary, bar, value, valueWidth = "w-[7.5rem]", compact }: ChartRowProps) {
  return (
    <li className={`grid gap-x-4 py-1.5 ${compact ? "" : "sm:grid-cols-[13rem_minmax(0,1fr)]"}`}>
      <div className="min-w-0 break-words leading-snug">
        {label}
        {secondary ? <span className="block text-sm text-muted-foreground">{secondary}</span> : null}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        {bar}
        <span className={`${valueWidth} text-right leading-snug tabular-nums`}>{value}</span>
      </div>
    </li>
  );
}
