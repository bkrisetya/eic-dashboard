import { content } from "@/content";
import { summarise } from "@/data/derive";
import type { Register } from "@/data/types";
import { formatNumber, formatShare } from "@/lib/format";

export function SummaryStrip({ register }: { register: Register }) {
  const { total, byStatus } = summarise(register);
  const labels = content.lookup.summary;
  const items = [
    [labels.total, formatNumber(total)],
    [labels.sharedShare, formatShare(byStatus.shared, total)],
    [labels.own, formatNumber(byStatus.own)],
    [labels.none, formatNumber(byStatus.none)],
    [labels.unchecked, formatNumber(byStatus.unchecked)],
  ] as const;

  return (
    <section aria-label={labels.label} className="border-y border-border py-3">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-5">
        {items.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
