import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  compact?: boolean;
  onPageChange: (nextPage: number) => void;
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  compact = false,
  onPageChange,
}: PaginationBarProps) {
  if (totalPages <= 1) return null;

  return (
    <div
      className={`flex items-center justify-between gap-2 ${
        compact ? 'pt-2' : 'pt-3 border-t border-[var(--t-border)]'
      }`}
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className={`inline-flex items-center gap-1 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-1.5 text-xs'
        } text-[var(--t-text)] hover:bg-[var(--t-subtle)]`}
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        <span>Prev Page</span>
      </button>

      <div
        className={`font-mono tabular-nums text-[var(--t-muted)] ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
      >
        Page <span className="font-semibold text-[var(--t-text)]">{page}</span> of{' '}
        <span className="font-semibold text-[var(--t-text)]">{totalPages}</span>
        {typeof totalItems === 'number' && !compact && (
          <span className="ml-1.5">({totalItems} items)</span>
        )}
      </div>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        className={`inline-flex items-center gap-1 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-1.5 text-xs'
        } text-[var(--t-text)] hover:bg-[var(--t-subtle)]`}
      >
        <span>Next Page</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
