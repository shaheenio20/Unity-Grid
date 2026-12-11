import { useEffect, useState } from "react";
import { adminControlClass, adminRequest } from "./adminApi";

/**
 * Admin panel for managing global crisis mode, helpline, relief camp, and registration settings.
 */
export default function AdminSettings({ onSaved }) {
  const [form, setForm] = useState(null);
  const [meta, setMeta] = useState({ updatedAt: null, updatedBy: null });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    adminRequest("/settings")
      .then((data) => {
        const s = data.setting || {};
        setForm({
          isCrisisModeActive: Boolean(s.isCrisisModeActive),
          crisisTitle: s.crisisTitle || "Sylhet Regional Flood Relief Operation",
          emergencyHotline: s.emergencyHotline || "01792345238",
          reliefCampLocation: s.reliefCampLocation || "Metropolitan University Student Center, Sylhet",
          allowRegistrations: s.allowRegistrations !== false,
        });
        setMeta({ updatedAt: s.updatedAt || null, updatedBy: s.updatedBy || null });
        setError("");
      })
      .catch((err) => setError(err.message));

  useEffect(() => {
    let active = true;
    adminRequest("/settings")
      .then((data) => {
        if (!active) return;
        const s = data.setting || {};
        setForm({
          isCrisisModeActive: Boolean(s.isCrisisModeActive),
          crisisTitle: s.crisisTitle || "Sylhet Regional Flood Relief Operation",
          emergencyHotline: s.emergencyHotline || "01792345238",
          reliefCampLocation: s.reliefCampLocation || "Metropolitan University Student Center, Sylhet",
          allowRegistrations: s.allowRegistrations !== false,
        });
        setMeta({ updatedAt: s.updatedAt || null, updatedBy: s.updatedBy || null });
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async (e) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await adminRequest("/settings", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setMeta({ updatedAt: data.setting?.updatedAt || null, updatedBy: data.setting?.updatedBy || null });
      setNotice("System settings saved.");
      if (typeof onSaved === "function") onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-[#102748] dark:text-slate-100">System Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage crisis mode, emergency helpline, relief camp, and platform access.
        </p>
      </div>
      {error && (
        <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-800 dark:text-red-300">
          {error}{" "}
          <button type="button" onClick={load} className="font-bold underline">
            Retry
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-4 text-sm text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {!form ? (
        !error && <p className="text-sm text-slate-500 dark:text-slate-400">Loading settings…</p>
      ) : (
        <form onSubmit={save} className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
            <h2 className="font-bold text-[#102748] dark:text-slate-100">Crisis &amp; Emergency Controls</h2>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 cursor-pointer">
              <div>
                <span className="block text-sm font-bold text-[#102748] dark:text-slate-100">
                  Crisis / Emergency Mode
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Highlights emergency response across Home &amp; Crisis Hub.
                </span>
              </div>
              <input
                type="checkbox"
                className="toggle toggle-error"
                checked={form.isCrisisModeActive}
                onChange={(e) => setForm({ ...form, isCrisisModeActive: e.target.checked })}
              />
            </label>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Active Crisis Title
              <input
                className={`${adminControlClass} mt-1`}
                required
                maxLength={160}
                value={form.crisisTitle}
                onChange={(e) => setForm({ ...form, crisisTitle: e.target.value })}
              />
            </label>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Emergency Helpline Number
              <input
                className={`${adminControlClass} mt-1`}
                required
                maxLength={40}
                value={form.emergencyHotline}
                onChange={(e) => setForm({ ...form, emergencyHotline: e.target.value })}
              />
            </label>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Relief Camp Location
              <input
                className={`${adminControlClass} mt-1`}
                required
                maxLength={200}
                value={form.reliefCampLocation}
                onChange={(e) => setForm({ ...form, reliefCampLocation: e.target.value })}
              />
            </label>
          </div>

          <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
            <div className="space-y-4">
              <h2 className="font-bold text-[#102748] dark:text-slate-100">Platform Access &amp; Status</h2>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 cursor-pointer">
                <div>
                  <span className="block text-sm font-bold text-[#102748] dark:text-slate-100">
                    Allow New Registrations
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Controls whether new student &amp; faculty signups are open.
                  </span>
                </div>
                <input
                  type="checkbox"
                  className="toggle toggle-primary"
                  checked={form.allowRegistrations}
                  onChange={(e) => setForm({ ...form, allowRegistrations: e.target.checked })}
                />
              </label>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p>
                  <strong>Last updated:</strong>{" "}
                  {meta.updatedAt ? new Date(meta.updatedAt).toLocaleString() : "Using default settings"}
                </p>
                {meta.updatedBy?.name && (
                  <p>
                    <strong>Updated by:</strong> {meta.updatedBy.name}
                  </p>
                )}
              </div>
            </div>
            <button
              disabled={busy}
              className="w-full rounded-xl bg-[#173b69] px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-[#102b4c] disabled:opacity-50 transition"
            >
              {busy ? "Saving…" : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
