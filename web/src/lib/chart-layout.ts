// Layout maths for the charts. No figures are decided here, only positions.

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const EMPTY: Rect = { x: 0, y: 0, width: 0, height: 0 };

/** Worst aspect ratio in a row of areas laid along a side of the given length. */
function worst(row: number[], sum: number, side: number) {
  const s2 = side * side;
  const sum2 = sum * sum;
  return Math.max((s2 * Math.max(...row)) / sum2, sum2 / (s2 * Math.min(...row)));
}

/**
 * Squarified treemap (Bruls, Huizing and van Wijk). Returns one rectangle per value,
 * in the order given. The rectangles tile the whole width x height area, each with an
 * area proportional to its value. Values of zero or less get an empty rectangle.
 */
export function squarify(values: readonly number[], width: number, height: number): Rect[] {
  const rects: Rect[] = values.map(() => EMPTY);
  const order = values
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value);
  const total = order.reduce((sum, { value }) => sum + value, 0);
  if (total <= 0 || width <= 0 || height <= 0) return rects;

  const scale = (width * height) / total;
  const areas = order.map(({ value }) => value * scale);
  let x = 0;
  let y = 0;
  let w = width;
  let h = height;
  let i = 0;

  while (i < areas.length) {
    const side = Math.min(w, h);
    const row = [areas[i] ?? 0];
    let sum = row[0] ?? 0;
    let j = i + 1;
    while (j < areas.length) {
      const next = areas[j] ?? 0;
      if (worst([...row, next], sum + next, side) > worst(row, sum, side)) break;
      row.push(next);
      sum += next;
      j++;
    }

    // The row runs along the shorter side; `thickness` is how far it eats into the longer one.
    const thickness = sum / side;
    const upright = w >= h;
    let offset = 0;
    row.forEach((area, k) => {
      const length = area / thickness;
      const index = order[i + k]?.index;
      if (index !== undefined) {
        rects[index] = upright
          ? { x, y: y + offset, width: thickness, height: length }
          : { x: x + offset, y, width: length, height: thickness };
      }
      offset += length;
    });
    if (upright) {
      x += thickness;
      w -= thickness;
    } else {
      y += thickness;
      h -= thickness;
    }
    i = j;
  }
  return rects;
}

export interface Segment {
  x: number;
  width: number;
}

/**
 * Splits a bar of the given width between the values, left to right. A value above zero
 * is never drawn narrower than `minWidth`; the largest segment gives up the difference.
 */
export function stackSegments(values: readonly number[], width: number, minWidth = 0, gap = 2): (Segment | null)[] {
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  if (total <= 0 || width <= 0) return values.map(() => null);
  const present = values.filter((value) => value > 0).length;
  const usable = Math.max(0, width - gap * (present - 1));
  const widths = values.map((value) => (value > 0 ? Math.max(minWidth, (value / total) * usable) : 0));
  const excess = widths.reduce((sum, value) => sum + value, 0) - usable;
  const largest = widths.indexOf(Math.max(...widths));
  widths[largest] = Math.max(0, (widths[largest] ?? 0) - excess);

  let x = 0;
  return widths.map((segmentWidth, index) => {
    if (!((values[index] ?? 0) > 0)) return null;
    const segment = { x, width: segmentWidth };
    x += segmentWidth + gap;
    return segment;
  });
}

/** True when `stackSegments` would draw a value wider than its true share. */
export function isWidened(values: readonly number[], width: number, minWidth: number): boolean {
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  return total > 0 && values.some((value) => value > 0 && (value / total) * width < minWidth);
}
