import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const field = "w-full rounded-xl border border-base-300 bg-base-100 px-3 py-2.5 text-sm text-base-content";


export default function ProfileFields({ details, setDetails }) {
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/departments`, { signal: controller.signal }).then((response) => { if (!response.ok) throw new Error(); return response.json(); }).then((data) => setDepartments(data.departments || [])).catch((err) => { if (err.name !== "AbortError") setError("Could not load departments. Please refresh the page."); });
    return () => controller.abort();
  }, []);
  const update = (key, value) => setDetails((current) => ({ ...current, [key]: value }));
  return <div className="space-y-3">
    <fieldset><legend className="mb-2 text-xs font-bold text-base-content">Account type</legend><div className="grid grid-cols-2 gap-2">{["Student", "Faculty"].map((type) => <button key={type} type="button" aria-pressed={details.accountType === type} onClick={() => update("accountType", type)} className={`rounded-xl border px-3 py-2 text-sm font-bold ${details.accountType === type ? "bg-[#173b69] text-white" : "bg-base-100 text-base-content border-base-300"}`}>{type}</button>)}</div></fieldset>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    <label className="block text-xs font-bold text-base-content">Department *<select className={`${field} mt-1`} required value={details.department} onChange={(e) => update("department", e.target.value)}><option value="">Select department</option>{departments.filter((department) => department.status !== "proposed" && !department.archived).map((department) => <option key={department._id} value={department._id}>{department.name} ({department.code})</option>)}</select></label>
    {details.accountType === "Student" ? <><label className="block text-xs font-bold text-base-content">Student ID *<input className={`${field} mt-1`} required maxLength={80} value={details.studentId} onChange={(e) => update("studentId", e.target.value)} /></label><label className="block text-xs font-bold text-base-content">Forum role <span className="font-normal">(optional)</span><input className={`${field} mt-1`} maxLength={120} placeholder="e.g. Member, Vice President" value={details.forumRole} onChange={(e) => update("forumRole", e.target.value)} /></label></> : <label className="block text-xs font-bold text-base-content">Designation *<input className={`${field} mt-1`} required maxLength={120} placeholder="e.g. Lecturer" value={details.designation} onChange={(e) => update("designation", e.target.value)} /></label>}
    <label className="block text-xs font-bold text-base-content">Blood group *<select className={`${field} mt-1`} required value={details.bloodGroup} onChange={(e) => update("bloodGroup", e.target.value)}><option value="">Select blood group</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => <option key={group}>{group}</option>)}</select></label>
  </div>;
}
