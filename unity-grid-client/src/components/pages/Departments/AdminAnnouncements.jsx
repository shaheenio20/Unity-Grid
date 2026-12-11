import { useEffect, useState } from "react";
import Swal from "../../../lib/alerts";
import { adminControlClass, adminRequest } from "./adminApi";

/**
 * Admin panel for publishing and deleting campus-wide or department announcements.
 */
export default function AdminAnnouncements({ departments }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [form, setForm] = useState({ title: "", body: "", departmentId: "", priority: "normal" });

  const load = () =>
    adminRequest("/announcements")
      .then((data) => {
        setItems(data.announcements);
        setError("");
      })
      .catch((err) => setError(err.message));

  useEffect(() => {
    let active = true;
    adminRequest("/announcements")
      .then((data) => {
        if (active) setItems(data.announcements);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const remove = async (item) => {
    const confirm = await Swal.fire({
      title: "Delete announcement?",
      text: `"${item.title}" will be permanently removed.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Delete",
    });
    if (!confirm.isConfirmed) return;
    setDeletingId(item._id);
    setError("");
    setNotice("");
    try {
      await adminRequest(`/announcements/${item._id}`, { method: "DELETE" });
      setItems((prev) => (prev ? prev.filter((entry) => entry._id !== item._id) : prev));
      setNotice("Announcement deleted.");
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const target = form.departmentId
      ? departments.find((d) => d._id === form.departmentId)?.name || "the selected department"
      : "the entire university";
    const confirm = await Swal.fire({
      title: "Publish announcement?",
      text: `This ${form.priority} notice will be shared with ${target}.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Publish",
    });
    if (!confirm.isConfirmed) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await adminRequest("/announcements", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setForm({ title: "", body: "", departmentId: "", priority: "normal" });
      setNotice(
        data.notificationWarning
          ? "Announcement published, but notifications could not be sent."
          : `Announcement published; ${data.notified} account(s) notified.`
      );
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-[#102748] dark:text-slate-100">Announcements</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Publish campus-wide or department notices.
        </p>
      </div>
      {error && (
        <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-800 dark:text-red-300">
          {error}{" "}
          <button type="button" onClick={load} className="font-bold underline">
            Retry loading
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-4 text-sm text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-bold text-[#102748] dark:text-slate-100">Create announcement</h2>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Title
            <input
              className={`${adminControlClass} mt-1`}
              required
              maxLength={160}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Message
            <textarea
              className={`${adminControlClass} mt-1`}
              required
              rows={6}
              maxLength={3000}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </label>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Audience
            <select
              className={`${adminControlClass} mt-1`}
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            >
              <option value="">Entire university</option>
              {departments
                .filter((d) => !d.archived)
                .map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Priority
            <select
              className={`${adminControlClass} mt-1`}
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="normal">Normal</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>
          <button
            disabled={busy}
            className="rounded-xl bg-[#173b69] hover:bg-[#102b4c] px-4 py-2.5 text-center text-sm font-bold text-white disabled:opacity-50 transition"
          >
            {busy ? "Publishing…" : "Publish announcement"}
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-bold text-[#102748] dark:text-slate-100">Recent announcements</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Latest 100 notices</p>
          {items === null ? (
            !error && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Loading…</p>
          ) : items.length ? (
            items.map((item) => (
              <article key={item._id} className="border-b border-slate-100 dark:border-slate-800 py-4 last:border-b-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-[#102748] dark:text-slate-100">{item.title}</strong>
                    {item.priority === "urgent" && (
                      <span className="rounded bg-red-100 dark:bg-red-950/60 px-2 py-0.5 text-xs font-bold text-red-700 dark:text-red-300">
                        Urgent
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={deletingId === item._id}
                    onClick={() => remove(item)}
                    className="shrink-0 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-2.5 py-1 text-center text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 disabled:opacity-50"
                  >
                    {deletingId === item._id ? "Deleting…" : "Delete"}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {item.departmentId?.name || "University-wide"} · {new Date(item.createdAt).toLocaleString()} ·{" "}
                  {item.createdBy?.name || "Account unavailable"}
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-300">
                  {item.body}
                </p>
              </article>
            ))
          ) : (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No announcements yet.</p>
          )}
        </section>
      </div>
    </section>
  );
}
