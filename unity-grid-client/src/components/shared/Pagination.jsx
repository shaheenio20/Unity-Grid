/**
 * Reusable pagination bar for lists and tables.
 */
export default function Pagination({ total, page, setPage, pageSize = 10, label = "results" }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
      <span>
        {total} {label} · Page {current} of {pages}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={current <= 1}
          onClick={() => setPage(current - 1)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-center font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={current >= pages}
          onClick={() => setPage(current + 1)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-center font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition"
        >
          Next
        </button>
      </div>
    </div>
  );
}
