const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const adminControlClass =
  "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500";

/**
 * Sends an authenticated JSON request to an `/api/admin` endpoint.
 */
export async function adminRequest(path, options = {}) {
  const response = await fetch(`${API}/api/admin${path}`, {
    credentials: "include",
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Request failed.");
  }
  return data;
}
