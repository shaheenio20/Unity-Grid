import { useEffect, useState } from "react";
import Pagination from "../../shared/Pagination";
import { adminControlClass, adminRequest } from "./adminApi";

/**
 * Admin audit log viewer with action-type filtering and pagination.
 */
export default function AdminAuditLog() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [method, setMethod] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    adminRequest(`/audit-log?page=${page}&method=${method}`)
      .then((result) => {
        if (active) {
          setData(result);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setData(null);
          setError(err.message);
        }
      });
    return () => {
      active = false;
    };
  }, [page, method, retry]);

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-[#102748] dark:text-slate-100">Audit log</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Successful administrative and department changes recorded after this feature was enabled.
        </p>
      </div>
      <label className="block max-w-xs text-xs font-bold text-slate-600 dark:text-slate-300">
        Action type
        <select
          value={method}
          onChange={(e) => {
            setMethod(e.target.value);
            setPage(1);
          }}
          className={`${adminControlClass} mt-1`}
        >
          <option value="">All actions</option>
          <option value="POST">Create</option>
          <option value="PATCH">Update</option>
          <option value="DELETE">Delete</option>
        </select>
      </label>
      {error && (
        <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-800 dark:text-red-300">
          {error}{" "}
          <button onClick={() => setRetry(retry + 1)} className="font-bold underline">
            Try again
          </button>
        </div>
      )}
      {data ? (
        <>
          <div className="grid gap-3">
            {data.items.map((item) => (
              <article
                key={item._id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="text-[#102748] dark:text-slate-100">
                    {item.actorName} · {item.actorRole}
                  </strong>
                  <time className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="mt-2 break-all text-slate-600 dark:text-slate-300">
                  {item.method} {item.path}
                </p>
                {item.targetId && (
                  <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                    Record: {item.targetId}
                  </p>
                )}
                {Object.keys(item.details || {}).length > 0 && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {Object.entries(item.details)
                      .map(([key, value]) => `${key}: ${value}`)
                      .join(" · ")}
                  </p>
                )}
              </article>
            ))}
            {!data.items.length && (
              <p className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 text-sm text-slate-500 dark:text-slate-400">
                No recorded actions found.
              </p>
            )}
          </div>
          <Pagination
            total={data.total}
            page={page}
            setPage={setPage}
            pageSize={data.pageSize || 25}
            label="actions"
          />
        </>
      ) : (
        !error && <p className="text-sm text-slate-500 dark:text-slate-400">Loading audit log…</p>
      )}
    </section>
  );
}
