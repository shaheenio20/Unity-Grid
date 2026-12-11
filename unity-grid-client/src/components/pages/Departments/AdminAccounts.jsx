import { useEffect, useMemo, useState } from "react";
import Swal from "../../../lib/alerts";
import Pagination from "../../shared/Pagination";
import { adminRequest } from "./adminApi";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const field =
  "rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-700 dark:text-slate-100";

export default function AdminAccounts() {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState("All");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(null);
  const [page, setPage] = useState(1);
  const load = async () => { try { setError(""); setUsers((await adminRequest("/users")).users); } catch (err) { setError(err.message); } };
  useEffect(() => {
    let active = true;
    fetch(`${API}/api/admin/users`, { credentials: "include" }).then(async response => {
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not load accounts.");
      if (active) setUsers(data.users);
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);
  const filtered = useMemo(() => (users || []).filter(u => {
    const identity = ["Admin", "Department"].includes(u.role) ? u.role : u.accountType || "Student";
    const matches = [u.name, u.email, u.studentId, u.department?.name, u.department?.code].some(v => String(v || "").toLowerCase().includes(query.toLowerCase()));
    return matches && (type === "All" || identity === type) && (status === "All" || (u.suspended ? "Suspended" : "Active") === status);
  }), [users, query, type, status]);
  const maxPage = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, maxPage);
  const change = async (u, action, value) => {
    const confirmed = await Swal.fire({ title: `${action === "role" ? "Change role for" : value ? "Suspend" : "Reactivate"} ${u.name}?`, text: action === "role" ? `Set permission role to ${value}.` : value ? "Their existing sessions will be revoked." : "The account can sign in again.", icon: "warning", showCancelButton: true, confirmButtonText: "Confirm" });
    if (!confirmed.isConfirmed) return;
    setBusy(true);
    try { await adminRequest(`/users/${u._id}/${action === "role" ? "role" : "status"}`, { method: "PATCH", body: JSON.stringify(action === "role" ? { role: value } : { suspended: value }) }); await load(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const reset = async u => {
    const result = await Swal.fire({ title: `Reset ${u.name} password`, text: "Choose a new password of at least 12 characters and share it securely. Existing sessions will be signed out.", input: "password", inputAttributes: { autocomplete: "new-password", minlength: "12", maxlength: "128" }, showCancelButton: true, confirmButtonText: "Reset password", inputValidator: value => !value || value.length < 12 ? "Enter at least 12 characters." : undefined });
    if (!result.isConfirmed) return;
    setBusy(true);
    try { await adminRequest(`/users/${u._id}/reset-password`, { method: "POST", body: JSON.stringify({ password: result.value }) }); await Swal.fire("Password updated", "The department account's sessions have been revoked.", "success"); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const showHistory = async u => { try { const data = await adminRequest(`/users/${u._id}/history`); setHistory({ name: u.name, items: data.history }); } catch (err) { setError(err.message); } };
  const remove = async u => {
    const confirmed = await Swal.fire({ title: `Delete ${u.name}?`, text: `This will permanently remove ${u.email} and cannot be undone.`, icon: "warning", showCancelButton: true, confirmButtonColor: "#dc2626", confirmButtonText: "Delete account" });
    if (!confirmed.isConfirmed) return;
    setBusy(true);
    try {
      await adminRequest(`/users/${u._id}`, { method: "DELETE" });
      setUsers(prev => (prev ? prev.filter(entry => entry._id !== u._id) : prev));
      if (history?.name === u.name) setHistory(null);
      await Swal.fire("Account deleted", `${u.name} has been permanently removed.`, "success");
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <section className="space-y-5">
    <div><h1 className="text-2xl font-black text-[#102748] dark:text-slate-100">Users &amp; Accounts</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Find accounts, check verification, and manage access.</p></div>
    <div className="flex flex-wrap gap-3"><input className={`${field} min-w-52 flex-1`} aria-label="Search accounts" placeholder="Search name, email, ID or department" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /><select className={field} aria-label="Account type" value={type} onChange={e => { setType(e.target.value); setPage(1); }}>{["All", "Student", "Faculty", "Department", "Admin"].map(v => <option key={v}>{v}</option>)}</select><select className={field} aria-label="Account status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>{["All", "Active", "Suspended"].map(v => <option key={v}>{v}</option>)}</select></div>
    {error && <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-800 dark:text-red-300">{error} <button className="font-bold underline" onClick={load}>Retry</button></div>}
    {!users ? !error && <p className="text-sm text-slate-500 dark:text-slate-400">Loading accounts…</p> : <><div className="grid gap-3">{filtered.slice((currentPage - 1) * 10, currentPage * 10).map(u => <article key={u._id} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5"><div className="flex flex-wrap justify-between gap-4"><div className="min-w-0"><h2 className="font-bold text-[#102748] dark:text-slate-100 break-words">{u.name}</h2><p className="text-sm text-slate-500 dark:text-slate-400 break-all">{u.email}</p><p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{u.department?.name || "No department"} {u.studentId ? `· ${u.studentId}` : ""}</p><p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{["Admin", "Department"].includes(u.role) ? u.role : u.accountType || "Student"} · Permission: {u.role} · Email {u.emailVerified ? "verified" : "unverified"}{u.accountType === "Faculty" ? ` · Faculty ${u.facultyVerification || "pending"}` : ""}</p></div><span className={`h-fit rounded-full px-3 py-1 text-xs font-bold ${u.suspended ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300" : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"}`}>{u.suspended ? "Suspended" : "Active"}</span></div><div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 dark:border-slate-800 pt-3"><button disabled={busy} className="text-xs font-bold text-[#173b69] dark:text-blue-400 hover:underline" onClick={() => showHistory(u)}>History</button>{u.role !== "Admin" && <button disabled={busy} className="text-xs font-bold text-[#173b69] dark:text-blue-400 hover:underline" onClick={() => change(u, "status", !u.suspended)}>{u.suspended ? "Reactivate" : "Suspend"}</button>}{!["Admin", "Department"].includes(u.role) && <button disabled={busy} className="text-xs font-bold text-[#173b69] dark:text-blue-400 hover:underline" onClick={() => change(u, "role", u.role === "Member" ? "Student" : "Member")}>Set {u.role === "Member" ? "Student" : "Member"} permission</button>}{u.role === "Department" && <button disabled={busy} className="text-xs font-bold text-[#173b69] dark:text-blue-400 hover:underline" onClick={() => reset(u)}>Reset password</button>}{u.role !== "Admin" && <button disabled={busy} className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline" onClick={() => remove(u)}>Delete</button>}</div></article>)}</div>{!filtered.length && <p className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-sm text-slate-500 dark:text-slate-400">No accounts match your filters.</p>}<Pagination total={filtered.length} page={currentPage} setPage={setPage} label="accounts" /></>}
    {history && <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5"><div className="flex justify-between gap-3"><h2 className="font-bold text-[#102748] dark:text-slate-100">Account history: {history.name}</h2><button onClick={() => setHistory(null)} className="text-sm text-slate-500 dark:text-slate-400 hover:underline">Close</button></div><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Changes recorded since this feature was added.</p>{history.items.length ? history.items.map(item => <p key={item._id} className="border-b border-slate-100 dark:border-slate-800 py-3 text-sm text-slate-600 dark:text-slate-300">{item.action.replaceAll("_", " ")} {item.from && item.to ? `(${item.from} → ${item.to})` : ""} · {item.actorId?.name || "Administrator"} · {new Date(item.createdAt).toLocaleString()}</p>) : <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No recorded changes.</p>}</div>}
  </section>;
}
