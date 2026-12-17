export const formatNumber = (value: number) => value.toLocaleString("en-GB");

/** One decimal place, e.g. "99.2%". */
export function formatShare(count: number, total: number): string {
  if (total <= 0 || count <= 0) return "0%";
  const percent = (count / total) * 100;
  if (percent < 0.1) return "less than 0.1%";
  if (count < total && percent > 99.9) return "more than 99.9%";
  return `${percent.toFixed(1).replace(/\.0$/, "")}%`;
}
