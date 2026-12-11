/**
 * Reusable full-area loading fallback for lazy-loaded routes and panels.
 */
export default function PageLoader({ message = "Loading..." }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[55vh] flex flex-col items-center justify-center gap-3 px-4 text-slate-600 dark:text-slate-300"
    >
      <span className="loading loading-spinner loading-md text-[#173b69] dark:text-blue-400" />
      <p className="text-xs font-semibold tracking-wide">{message}</p>
    </div>
  );
}
