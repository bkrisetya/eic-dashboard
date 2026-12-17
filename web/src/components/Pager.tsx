import { content } from "@/content";

interface PagerProps {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}

export function Pager({ page, pages, onPage }: PagerProps) {
  if (pages <= 1) return null;
  return (
    <nav aria-label={content.pager.label} className="mt-4 flex flex-wrap items-center gap-4">
      <button type="button" className="btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        {content.pager.previous}
      </button>
      <span className="tabular-nums">{content.pager.position(page, pages)}</span>
      <button type="button" className="btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        {content.pager.next}
      </button>
    </nav>
  );
}
