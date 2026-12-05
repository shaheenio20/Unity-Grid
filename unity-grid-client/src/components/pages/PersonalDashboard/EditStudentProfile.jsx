import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { prepareFacultyPhoto } from "../../../lib/prepareFacultyPhoto";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function EditStudentProfile({ profile, accountType, onClose, onSaved }) {
  const faculty = accountType === "Faculty";
  const [form, setForm] = useState({ name: profile.name || "", studentId: profile.studentId || "", forumRole: profile.forumRole || "", designation: profile.designation || "", universityProfileUrl: profile.universityProfileUrl || "", bloodGroup: profile.bloodGroup || "", image: profile.image || "" });
  const [imageChanged, setImageChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialogRef.current?.querySelector("input")?.focus();
    const onKey = (event) => {
      if (event.key === "Escape" && !busy && !reading) onClose();
      if (event.key === "Tab") {
        const controls = [...(dialogRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), [href]') || [])];
        if (!controls.length) return;
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus?.(); };
  }, [onClose, busy, reading]);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const choosePhoto = async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    setError(""); setReading(true);
    try { update("image", await prepareFacultyPhoto(file)); setImageChanged(true); }
    catch (err) { event.target.value = ""; setError(err.message || "Could not read your photo."); }
    finally { setReading(false); }
  };
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const { image, ...fields } = form;
      const response = await fetch(`${API}/api/${faculty ? "faculty" : "student"}/profile`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, ...(imageChanged ? { image } : {}) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not save your profile.");
      onSaved(result.profile);
    } catch (err) { setError(err.message || "Could not connect to the server."); }
    finally { setBusy(false); }
  };
  return <div className="pd-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy && !reading) onClose(); }}><div ref={dialogRef} className="pd-modal" role="dialog" aria-modal="true" aria-labelledby="edit-student-title"><div className="pd-modal-header"><div><span className="pd-eyebrow">YOUR ACCOUNT</span><h2 id="edit-student-title">Edit {faculty ? "faculty" : "student"} profile</h2><p>Update how your information appears in your workspace.</p></div><button type="button" onClick={onClose} disabled={busy || reading} aria-label="Close profile editor"><X size={20}/></button></div><form onSubmit={submit} className="pd-edit-form"><div className="pd-photo-editor"><div className="pd-avatar pd-edit-avatar">{form.image ? <img src={form.image} alt="Profile preview"/> : (form.name.trim().charAt(0).toUpperCase() || "U")}</div><div><label className="pd-upload"><Camera size={15}/> {reading ? "Preparing photo…" : "Upload photo"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} disabled={busy || reading}/></label><p>JPEG, PNG or WebP · up to 15 MB</p>{form.image && <button className="pd-remove-photo" type="button" disabled={busy || reading} onClick={() => { update("image", ""); setImageChanged(true); }}>Remove photo</button>}</div></div><label>Full name<input required maxLength={120} value={form.name} onChange={(event) => update("name", event.target.value)}/></label>{faculty ? <><label>Designation<input required maxLength={120} value={form.designation} onChange={(event) => update("designation", event.target.value)} placeholder="e.g. Lecturer"/></label><label>University profile link <span>(optional)</span><input type="url" maxLength={2048} value={form.universityProfileUrl} onChange={(event) => update("universityProfileUrl", event.target.value)} placeholder="https://metrouni.edu.bd/..."/></label></> : <><label>Student ID<input required readOnly maxLength={80} value={form.studentId}/></label><label>Forum role <span>(optional)</span><input maxLength={120} value={form.forumRole} onChange={(event) => update("forumRole", event.target.value)} placeholder="e.g. Member"/></label></>}<label>Blood group<select required value={form.bloodGroup} onChange={(event) => update("bloodGroup", event.target.value)}><option value="">Select blood group</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => <option key={group}>{group}</option>)}</select></label><p className="pd-edit-note">Department, email and student ID changes require a separate review.</p>{error && <p className="pd-edit-error" role="alert">{error}</p>}<div className="pd-edit-actions"><button type="button" disabled={busy || reading} onClick={onClose}>Cancel</button><button type="submit" disabled={busy || reading}>{busy ? "Saving…" : "Save changes"}</button></div></form></div></div>;
}
