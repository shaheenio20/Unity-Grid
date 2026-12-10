import { useEffect, useState } from "react";
import Swal from "../../../lib/alerts";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const control = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500";

async function request(path, options = {}) {
  const response = await fetch(`${API}/api/admin${path}`, { credentials: "include", ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data;
}

export function AdminAnnouncements({ departments }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [form, setForm] = useState({ title: "", body: "", departmentId: "", priority: "normal" });
  const load = () => request("/announcements").then(data => { setItems(data.announcements); setError(""); }).catch(err => setError(err.message));
  useEffect(() => { let active = true; request("/announcements").then(data => { if (active) setItems(data.announcements); }).catch(err => { if (active) setError(err.message); }); return () => { active = false; }; }, []);
  const remove = async item => {
    const confirm = await Swal.fire({ title: "Delete announcement?", text: `"${item.title}" will be permanently removed.`, icon: "warning", showCancelButton: true, confirmButtonColor: "#dc2626", confirmButtonText: "Delete" });
    if (!confirm.isConfirmed) return;
    setDeletingId(item._id); setError(""); setNotice("");
    try {
      await request(`/announcements/${item._id}`, { method: "DELETE" });
      setItems(prev => (prev ? prev.filter(entry => entry._id !== item._id) : prev));
      setNotice("Announcement deleted.");
    } catch (err) { setError(err.message); } finally { setDeletingId(null); }
  };
  const submit = async e => {
    e.preventDefault();
    const target = form.departmentId ? departments.find(d => d._id === form.departmentId)?.name || "the selected department" : "the entire university";
    const confirm = await Swal.fire({ title: "Publish announcement?", text: `This ${form.priority} notice will be shared with ${target}.`, icon: "question", showCancelButton: true, confirmButtonText: "Publish" });
    if (!confirm.isConfirmed) return;
    setBusy(true); setError(""); setNotice("");
    try { const data = await request("/announcements", { method: "POST", body: JSON.stringify(form) }); setForm({ title: "", body: "", departmentId: "", priority: "normal" }); setNotice(data.notificationWarning ? "Announcement published, but notifications could not be sent." : `Announcement published; ${data.notified} account(s) notified.`); await load(); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <section className="space-y-5"><div><h1 className="text-2xl font-black text-[#102748]">Announcements</h1><p className="mt-1 text-sm text-slate-500">Publish campus-wide or department notices.</p></div>
    {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error} <button type="button" onClick={load} className="font-bold underline">Retry loading</button></div>}{notice && <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}
    <div className="grid gap-5 lg:grid-cols-2"><form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-[#102748]">Create announcement</h2><label className="block text-xs font-bold text-slate-600">Title<input className={`${control} mt-1`} required maxLength={160} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><label className="block text-xs font-bold text-slate-600">Message<textarea className={`${control} mt-1`} required rows={6} maxLength={3000} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })}/></label><label className="block text-xs font-bold text-slate-600">Audience<select className={`${control} mt-1`} value={form.departmentId} onChange={e => setForm({ ...form, departmentId: e.target.value })}><option value="">Entire university</option>{departments.filter(d => !d.archived).map(d => <option key={d._id} value={d._id}>{d.name}</option>)}</select></label><label className="block text-xs font-bold text-slate-600">Priority<select className={`${control} mt-1`} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option value="normal">Normal</option><option value="urgent">Urgent</option></select></label><button disabled={busy} className="rounded-xl bg-[#173b69] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "Publishing…" : "Publish announcement"}</button></form>
      <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-[#102748]">Recent announcements</h2><p className="mt-1 text-xs text-slate-500">Latest 100 notices</p>{items === null ? !error && <p className="mt-4 text-sm text-slate-500">Loading…</p> : items.length ? items.map(item => <article key={item._id} className="border-b border-slate-100 py-4"><div className="flex items-start justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-[#102748]">{item.title}</strong>{item.priority === "urgent" && <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">Urgent</span>}</div><button type="button" disabled={deletingId === item._id} onClick={() => remove(item)} className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-center text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50">{deletingId === item._id ? "Deleting…" : "Delete"}</button></div><p className="mt-1 text-xs text-slate-500">{item.departmentId?.name || "University-wide"} · {new Date(item.createdAt).toLocaleString()} · {item.createdBy?.name || "Account unavailable"}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">{item.body}</p></article>) : <p className="mt-4 text-sm text-slate-500">No announcements yet.</p>}</section></div></section>;
}

export function AdminAuditLog() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [method, setMethod] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => { let active = true; request(`/audit-log?page=${page}&method=${method}`).then(result => { if (active) { setData(result); setError(""); } }).catch(err => { if (active) { setData(null); setError(err.message); } }); return () => { active = false; }; }, [page, method, retry]);
  return <section className="space-y-5"><div><h1 className="text-2xl font-black text-[#102748]">Audit log</h1><p className="mt-1 text-sm text-slate-500">Successful administrative and department changes recorded after this feature was enabled.</p></div><label className="block max-w-xs text-xs font-bold text-slate-600">Action type<select value={method} onChange={e => { setMethod(e.target.value); setPage(1); }} className={`${control} mt-1`}><option value="">All actions</option><option value="POST">Create</option><option value="PATCH">Update</option><option value="DELETE">Delete</option></select></label>{error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error} <button onClick={() => setRetry(retry + 1)} className="font-bold underline">Try again</button></div>}{data ? <><div className="grid gap-3">{data.items.map(item => <article key={item._id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm"><div className="flex flex-wrap justify-between gap-2"><strong className="text-[#102748]">{item.actorName} · {item.actorRole}</strong><time className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</time></div><p className="mt-2 break-all text-slate-600">{item.method} {item.path}</p>{item.targetId && <p className="mt-1 break-all text-xs text-slate-500">Record: {item.targetId}</p>}{Object.keys(item.details || {}).length > 0 && <p className="mt-1 text-xs text-slate-500">{Object.entries(item.details).map(([key, value]) => `${key}: ${value}`).join(" · ")}</p>}</article>)}{!data.items.length && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No recorded actions found.</p>}</div><div className="flex items-center justify-between text-sm text-slate-500"><span>{data.total} actions · Page {page}</span><div className="flex gap-2"><button disabled={page <= 1} className="rounded-lg border px-3 py-2 disabled:opacity-40" onClick={() => setPage(page - 1)}>Previous</button><button disabled={page * data.pageSize >= data.total} className="rounded-lg border px-3 py-2 disabled:opacity-40" onClick={() => setPage(page + 1)}>Next</button></div></div></> : !error && <p className="text-sm text-slate-500">Loading audit log…</p>}</section>;
}

export function AdminSettings({ onSaved }) {
  const [form, setForm] = useState(null);
  const [meta, setMeta] = useState({ updatedAt: null, updatedBy: null });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => request("/settings").then(data => {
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
  }).catch(err => setError(err.message));

  useEffect(() => {
    let active = true;
    request("/settings").then(data => {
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
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  const save = async e => {
    e.preventDefault();
    if (!form) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const data = await request("/settings", { method: "PATCH", body: JSON.stringify(form) });
      setMeta({ updatedAt: data.setting?.updatedAt || null, updatedBy: data.setting?.updatedBy || null });
      setNotice("System settings saved.");
      if (typeof onSaved === "function") onSaved();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-[#102748]">System Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage crisis mode, emergency helpline, relief camp, and platform access.</p>
      </div>
      {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error} <button type="button" onClick={load} className="font-bold underline">Retry</button></div>}
      {notice && <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}
      {!form ? !error && <p className="text-sm text-slate-500">Loading settings…</p> : (
        <form onSubmit={save} className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-[#102748]">Crisis &amp; Emergency Controls</h2>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer">
              <div>
                <span className="block text-sm font-bold text-[#102748]">Crisis / Emergency Mode</span>
                <span className="text-xs text-slate-500">Highlights emergency response across Home &amp; Crisis Hub.</span>
              </div>
              <input type="checkbox" className="toggle toggle-error" checked={form.isCrisisModeActive} onChange={e => setForm({ ...form, isCrisisModeActive: e.target.checked })} />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Active Crisis Title
              <input className={`${control} mt-1`} required maxLength={160} value={form.crisisTitle} onChange={e => setForm({ ...form, crisisTitle: e.target.value })} />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Emergency Helpline Number
              <input className={`${control} mt-1`} required maxLength={40} value={form.emergencyHotline} onChange={e => setForm({ ...form, emergencyHotline: e.target.value })} />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Relief Camp Location
              <input className={`${control} mt-1`} required maxLength={200} value={form.reliefCampLocation} onChange={e => setForm({ ...form, reliefCampLocation: e.target.value })} />
            </label>
          </div>
          <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="space-y-4">
              <h2 className="font-bold text-[#102748]">Platform Access &amp; Status</h2>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer">
                <div>
                  <span className="block text-sm font-bold text-[#102748]">Allow New Registrations</span>
                  <span className="text-xs text-slate-500">Controls whether new student &amp; faculty signups are open.</span>
                </div>
                <input type="checkbox" className="toggle toggle-primary" checked={form.allowRegistrations} onChange={e => setForm({ ...form, allowRegistrations: e.target.checked })} />
              </label>
              <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
                <p><strong>Last updated:</strong> {meta.updatedAt ? new Date(meta.updatedAt).toLocaleString() : "Using default settings"}</p>
                {meta.updatedBy?.name && <p><strong>Updated by:</strong> {meta.updatedBy.name}</p>}
              </div>
            </div>
            <button disabled={busy} className="w-full rounded-xl bg-[#173b69] px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-[#102b4c] disabled:opacity-50">
              {busy ? "Saving…" : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
