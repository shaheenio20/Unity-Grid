import { useEffect, useState } from "react";
import { ExternalLink, GraduationCap, Mail, Pencil, Phone, Plus, Search, Trash2, Users, X } from "lucide-react";
import { showConfirmDelete } from "../../../lib/alerts";
import universityFaculty from "../../../data/universityFaculty.json";
import { prepareFacultyPhoto } from "../../../lib/prepareFacultyPhoto";
import { useDialogFocus } from "../../../lib/useDialogFocus";
import universityLogo from "../../../assets/metropolitan-university-logo.png";
import campusImage from "../../../assets/metropolitan-university-campus.jpg";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const photoUrl = (photo) => photo?.startsWith("/api/member-photos/") ? `${API_BASE}${photo}` : photo;

const emptyProfile = { name: "", designation: "", batch: "", email: "", phone: "", photo: "", bio: "", profileUrl: "", clubId: "", committeeRole: "", committeeYear: "", committeeEndYear: "" };

const designationRank = (designation = "") => {
  const role = designation.toLowerCase();
  if (/professor\s+emeritus|emeritus\s+professor/.test(role)) return 0;
  if (/associate\s+professor/.test(role)) return 2;
  if (/assistant\s+professor/.test(role)) return 3;
  if (/professor|\bdean\b/.test(role)) return 1;
  if (/senior\s+lecturer/.test(role)) return 4;
  if (/lecturer/.test(role)) return 5;
  return 6;
};

export default function DepartmentMembers({ type, department, clubs, request, reloadWorkspace }) {
  const faculty = type === "faculty";
  const label = faculty ? "Faculty" : "Forum";
  const Icon = faculty ? GraduationCap : Users;
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyProfile);
  const [busy, setBusy] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [logoClubId, setLogoClubId] = useState(clubs[0]?._id || "");
  const [logoDraft, setLogoDraft] = useState("");
  const [logoBusy, setLogoBusy] = useState(false);
  useDialogFocus(dialog, '[aria-labelledby="member-title"]', () => setDialog(false), busy || readingPhoto);
  useDialogFocus(Boolean(selectedMember), '[aria-labelledby="faculty-details-title"]', () => setSelectedMember(null));

  const departmentCode = (department?.code || "").trim().toUpperCase();
  const departmentName = (department?.name || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
  const matchesDepartment = (entry) => {
    const officialName = entry.name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
    return departmentCode === entry.code || (departmentName && (departmentName.includes(officialName) || officialName.includes(departmentName)));
  };
  const officialDepartment = faculty ? universityFaculty.find(matchesDepartment) : null;
  const query = search.trim().toLowerCase();
  const matchesSearch = (member) => [member.name, member.designation, member.batch, member.email, member.clubId?.name].some((value) => value?.toLowerCase().includes(query));
  const officialMembers = officialDepartment?.members.filter(matchesSearch) || [];
  const filteredMembers = members.filter(matchesSearch);
  const facultyProfiles = [...officialMembers, ...filteredMembers].sort(
    (a, b) => designationRank(a.designation) - designationRank(b.designation)
  );
  const totalPages = Math.max(1, Math.ceil(facultyProfiles.length / 12));
  const currentPage = Math.min(page, totalPages);
  const visibleFaculty = facultyProfiles.slice((currentPage - 1) * 12, currentPage * 12);

  const load = async () => { const data = await request(`/members?type=${type}&lightweight=1`); setMembers(data.members); };
  useEffect(() => {
    let active = true;
    request(`/members?type=${type}&lightweight=1`).then((data) => { if (active) setMembers(data.members); }).catch((err) => { if (active) setError(err.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, type]);

  const open = (member) => {
    setError(""); setNotice(""); setEditingId(member?._id || null);
    setForm(member ? { name: member.name, designation: member.designation, batch: member.batch || "", email: member.email || "", phone: member.phone || "", photo: member.photo || "", bio: member.bio || "", profileUrl: member.profileUrl || "", clubId: member.clubId?._id || "", committeeRole: member.committeeRole || "", committeeYear: member.committeeYear || "", committeeEndYear: member.committeeEndYear || "" } : { ...emptyProfile, clubId: clubs[0]?._id || "" });
    setDialog(true);
  };
  const handlePhotoFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const input = event.target;
    setError("");
    setReadingPhoto(true);
    try {
      const photo = await prepareFacultyPhoto(file);
      setForm((previous) => ({ ...previous, photo }));
    } catch (photoError) {
      input.value = "";
      setError(photoError.message || "Could not process the image.");
    } finally { setReadingPhoto(false); }
  };
  const handleLogoFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const input = event.target;
    setError(""); setNotice(""); setLogoBusy(true);
    try { setLogoDraft(await prepareFacultyPhoto(file)); }
    catch (photoError) { input.value = ""; setError(photoError.message || "Could not process the logo."); }
    finally { setLogoBusy(false); }
  };
  const saveForumLogo = async () => {
    if (!logoClubId || !logoDraft) return;
    setLogoBusy(true); setError(""); setNotice("");
    try {
      await request(`/forums/${logoClubId}/logo`, { method: "PUT", body: JSON.stringify({ logo: logoDraft }) });
      await reloadWorkspace();
      setLogoDraft(""); setNotice("Forum logo saved.");
    } catch (err) { setError(err.message); }
    finally { setLogoBusy(false); }
  };
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await request(editingId ? `/members/${editingId}` : "/members", { method: editingId ? "PATCH" : "POST", body: JSON.stringify({ ...form, type, ...(editingId && form.photo?.startsWith("/api/member-photos/") ? { photo: undefined } : {}) }) });
      setDialog(false); setNotice(`${label} profile ${editingId ? "updated" : "created"}.`); await load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const remove = async (member) => {
    if (!await showConfirmDelete(`${label.toLowerCase()} profile for ${member.name}`)) return;
    setBusy(true); setError(""); setNotice("");
    try { await request(`/members/${member._id}`, { method: "DELETE" }); setNotice("Profile deleted."); await load(); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <>
    <div className="dw-page-heading"><div><div className="dw-eyebrow"><span/> PEOPLE DIRECTORY</div><h1>{label} members</h1><p>{faculty ? "Manage the faculty profiles in your department." : "Manage profiles for members of your department's clubs and forums."}</p></div><button className="dw-primary" onClick={() => open(null)} disabled={!faculty && !clubs.length}><Plus size={17}/> Add {label.toLowerCase()} member</button></div>
    {!faculty && !clubs.length && <div className="dw-info">Ask an administrator to add a club or forum to this department before adding forum members.</div>}
    {!faculty && clubs.length > 0 && <section className="dw-card dw-forum-logo-panel"><div className="dw-forum-logo-title"><div><span className="dw-kicker">FORUM IDENTITY</span><h2>Forum logo</h2><p>Choose a forum and upload its logo. It will appear behind its members’ profiles.</p></div></div><div className="dw-forum-logo-controls"><label>Forum<select value={logoClubId} disabled={logoBusy} onChange={(e) => { setLogoClubId(e.target.value); setLogoDraft(""); }}><option value="">Select a forum</option>{clubs.map((club) => <option key={club._id} value={club._id}>{club.name}</option>)}</select></label><label>Logo image <span className="dw-optional">JPEG, PNG or WebP · up to 15 MB</span><input key={logoClubId} type="file" accept="image/jpeg,image/png,image/webp" disabled={logoBusy} onChange={handleLogoFile}/></label><div className="dw-forum-logo-preview">{(logoDraft || clubs.find((club) => club._id === logoClubId)?.forumLogo) ? <img src={logoDraft || clubs.find((club) => club._id === logoClubId)?.forumLogo} alt="Selected forum logo"/> : <span>No logo</span>}</div><button type="button" className="dw-primary" disabled={!logoClubId || !logoDraft || logoBusy} onClick={saveForumLogo}>{logoBusy ? "Processing…" : "Save logo"}</button></div></section>}
    <div className="dw-directory-toolbar"><label className="dw-directory-search"><Search size={18} aria-hidden="true"/><span className="sr-only">Search {label.toLowerCase()} members</span><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={`Search ${label.toLowerCase()} by name or role...`}/></label><span className="dw-directory-results" aria-live="polite">{officialMembers.length + filteredMembers.length} {officialMembers.length + filteredMembers.length === 1 ? "profile" : "profiles"}</span></div>
    {faculty && !officialDepartment && <div className="dw-info">No university directory is matched to this department. You can still add profiles below.</div>}
    {error && !dialog && <div role="alert" className="dw-alert dw-alert-error">{error} <button onClick={() => { setError(""); setLoading(true); load().catch((err) => setError(err.message)).finally(() => setLoading(false)); }}>Try again</button></div>}
    {notice && <div role="status" className="dw-alert dw-alert-success">{notice}</div>}
    {faculty && <section className="dw-faculty-directory"><div className="dw-faculty-heading"><div><span className="dw-kicker">METROPOLITAN UNIVERSITY</span><h2>Faculty directory</h2><p>{officialDepartment ? <>Faculty for {officialDepartment.name}. Directory snapshot; last verified date unavailable. <a href={officialDepartment.sourceUrl} target="_blank" rel="noopener noreferrer">View source <ExternalLink size={12}/></a></> : "Faculty profiles for your department."}</p></div></div>{loading ? <div className="dw-loading">Loading profiles…</div> : visibleFaculty.length ? <><div className="dw-faculty-grid">{visibleFaculty.map((member) => <article className="dw-card dw-faculty-card" key={member.profileUrl || member._id}>
      <div className="dw-faculty-banner" aria-hidden="true"><img src={universityLogo} alt="" /></div>
      <div className="dw-faculty-photo">{member.photo && <img src={photoUrl(member.photo)} alt={`Portrait of ${member.name}`} loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }}/>}<span aria-hidden="true">{member.name.charAt(0)}</span></div>
      {member._id && <div className="dw-faculty-actions"><button type="button" disabled={busy} aria-label={`Edit ${member.name}`} title="Edit profile" onClick={() => open(member)}><Pencil size={16}/></button><button type="button" disabled={busy} aria-label={`Delete ${member.name}`} title="Delete profile" onClick={() => remove(member)}><Trash2 size={16}/></button></div>}
      <div className="dw-faculty-content"><h3>{member.name}</h3><p className="dw-faculty-role">{member.designation || "Faculty member"}</p><p className="dw-faculty-affiliation">{department.name}<br/>Metropolitan University</p>{member.bio && <div className="dw-faculty-bio"><span>About</span><p>{member.bio}</p></div>}{member.profileUrl ? <a className="dw-faculty-profile-link" href={member.profileUrl} target="_blank" rel="noopener noreferrer" aria-label={`View ${member.name}'s university profile (opens in a new tab)`}>View profile <span aria-hidden="true">→</span></a> : <button type="button" onClick={() => setSelectedMember(member)} aria-label={`View details for ${member.name}`}>View profile <span aria-hidden="true">→</span></button>}</div>
    </article>)}</div><nav className="dw-pagination" aria-label="Faculty directory pages"><span>Showing {(currentPage - 1) * 12 + 1}–{Math.min(currentPage * 12, facultyProfiles.length)} of {facultyProfiles.length}</span><div><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button><span aria-live="polite">Page {currentPage} of {totalPages}</span><button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Next</button></div></nav></> : !error && <div className="dw-card dw-directory-empty">{query ? "No faculty profiles match your search." : "No faculty profiles yet."}</div>}</section>}
    {!faculty && (loading ? <div className="dw-loading">Loading profiles…</div> : filteredMembers.length ? <div className="dw-member-grid">{filteredMembers.map((member) => { const club = clubs.find((item) => item._id === member.clubId?._id); const forumLogo = club?.forumLogo || club?.logo; return <article className="dw-card dw-member dw-forum-member" key={member._id}>
      <div className="dw-forum-card-header"><div className="dw-forum-identity"><span className="dw-forum-logo">{forumLogo ? <img src={forumLogo} alt="" onError={(e) => { e.currentTarget.hidden = true; }}/> : <Users size={20}/>}</span><span className="dw-forum-name">{member.clubId?.name || "Forum unavailable"}</span></div><img className="dw-forum-campus" src={campusImage} alt=""/><div className="dw-forum-card-actions"><button type="button" disabled={busy} aria-label={`Edit ${member.name}`} title="Edit profile" onClick={() => open(member)}><Pencil size={16}/></button><button type="button" disabled={busy} aria-label={`Delete ${member.name}`} title="Delete profile" onClick={() => remove(member)}><Trash2 size={16}/></button></div></div><div className="dw-forum-member-body"><div className="dw-forum-person"><div className="dw-forum-portrait"><span aria-hidden="true">{member.name.slice(0, 1).toUpperCase()}</span>{member.photo && <img src={photoUrl(member.photo)} alt={`Portrait of ${member.name}`} loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }}/>}</div><div className="dw-forum-person-text"><span className="dw-forum-label">Executive Committee {member.committeeYear ? `${member.committeeYear}${member.committeeEndYear && member.committeeEndYear !== member.committeeYear ? `–${member.committeeEndYear}` : ""}` : "· Term not set"}</span><h2>{member.name}</h2></div></div>
      <div className="dw-forum-meta"><div><span>Forum role</span><p className="dw-member-role">{member.designation}</p></div>{member.batch && <div><span>Batch</span><p className="dw-forum-batch">{member.batch}</p></div>}</div>{member.bio && <div className="dw-forum-about"><span>About</span><p className="dw-member-bio">{member.bio}</p></div>}<div className="dw-member-contact">{member.email && <a href={`mailto:${member.email}`}><Mail size={16}/>{member.email}</a>}{member.phone && <a href={`tel:${member.phone.replace(/[^+\d]/g, "")}`}><Phone size={16}/>{member.phone}</a>}</div></div>
    </article>; })}</div> : !error && <div className="dw-card"><div className="dw-empty"><span className="dw-empty-icon"><Icon size={21}/></span><h3>{query ? "No matching department profiles" : `No ${label.toLowerCase()} profiles yet`}</h3><p>{query ? "Try another name or role." : "Add a profile to start your department directory."}</p></div></div>)}
    {selectedMember && <div className="dw-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="faculty-details-title" onClick={(event) => { if (event.target === event.currentTarget) setSelectedMember(null); }}><div className="dw-modal dw-faculty-details"><div className="dw-modal-head"><div><span className="dw-kicker">{selectedMember.type === "forum" ? "FORUM MEMBER PROFILE" : "FACULTY PROFILE"}</span><h2 id="faculty-details-title">{selectedMember.name}</h2><p>{selectedMember.designation || "Faculty member"} · {selectedMember.type === "forum" ? (selectedMember.clubId?.name || department.name) : department.name}</p></div><button type="button" aria-label="Close" onClick={() => setSelectedMember(null)}><X size={20}/></button></div>{selectedMember.profileUrl ? <><p>For qualifications, research, contact information and other available details, visit the teacher’s official Metropolitan University profile.</p><a className="dw-primary" href={selectedMember.profileUrl} target="_blank" rel="noopener noreferrer">View full university profile <ExternalLink size={15}/></a></> : <div className="dw-faculty-manual-details">{selectedMember.batch && <p><strong>Batch:</strong> {selectedMember.batch}</p>}{selectedMember.bio && <p>{selectedMember.bio}</p>}{selectedMember.email && <p><strong>Email:</strong> <a href={`mailto:${selectedMember.email}`}>{selectedMember.email}</a></p>}{selectedMember.phone && <p><strong>Phone:</strong> {selectedMember.phone}</p>}{!selectedMember.batch && !selectedMember.bio && !selectedMember.email && !selectedMember.phone && <p>No additional details have been added yet.</p>}</div>}</div></div>}
    {dialog && <div className="dw-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="member-title" onClick={(event) => { if (event.target === event.currentTarget && !busy && !readingPhoto) setDialog(false); }}><form onSubmit={save} className="dw-modal dw-form"><div className="dw-modal-head"><div><span className="dw-kicker">PEOPLE DIRECTORY</span><h2 id="member-title">{editingId ? "Edit" : "Add"} {label.toLowerCase()} member</h2><p>Profile details are available to this department workspace.</p></div><button type="button" aria-label="Close" disabled={busy || readingPhoto} onClick={() => setDialog(false)}><X size={20}/></button></div>
      <label>Full name<input required autoFocus maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name"/></label><label>{faculty ? "Designation" : "Forum role"}<input required maxLength={120} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder={faculty ? "e.g. Assistant Professor" : "e.g. President"}/></label>
      {!faculty && <><label>Forum or club<select required value={form.clubId} onChange={(e) => setForm({ ...form, clubId: e.target.value })}><option value="">Select a forum</option>{clubs.map((club) => <option value={club._id} key={club._id}>{club.name}</option>)}</select></label><label>Committee role<select required value={form.committeeRole} onChange={(e) => setForm({ ...form, committeeRole: e.target.value, designation: ({ VP: "Vice President", GS: "General Secretary", OS: "Organizing Secretary" })[e.target.value] || form.designation })}><option value="">Select role</option><option value="VP">Vice President (VP)</option><option value="GS">General Secretary (GS)</option><option value="OS">Organizing Secretary (OS)</option><option value="other">Other role</option></select></label><div className="dw-form-grid"><label>Committee start year<input required type="number" min="1900" max="2100" value={form.committeeYear} onChange={(e) => setForm({ ...form, committeeYear: e.target.value })}/></label><label>Committee end year <span className="dw-optional">Optional</span><input type="number" min={form.committeeYear || 1900} max="2100" value={form.committeeEndYear} onChange={(e) => setForm({ ...form, committeeEndYear: e.target.value })}/></label></div><label>Batch <span className="dw-optional">Optional</span><input maxLength={80} value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })} placeholder="e.g. 59th batch"/></label></>}
      <div className="dw-form-grid"><label>Email <span className="dw-optional">Optional</span><input type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}/></label><label>Phone <span className="dw-optional">Optional</span><input type="tel" maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}/></label></div><label>Upload photo <span className="dw-optional">Optional · JPEG, PNG or WebP, up to 15 MB</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoFile} disabled={readingPhoto}/></label>{form.photo && <div className="dw-photo-preview"><img src={photoUrl(form.photo)} alt="Selected profile preview"/><button type="button" disabled={readingPhoto} onClick={() => setForm({ ...form, photo: "" })}>Remove photo</button></div>}{faculty ? <label>University profile link <span className="dw-optional">Optional</span><input type="url" maxLength={2048} value={form.profileUrl} onChange={(e) => setForm({ ...form, profileUrl: e.target.value })} placeholder="https://metrouni.edu.bd/..."/></label> : <label>About <span className="dw-optional">Optional</span><textarea rows={3} maxLength={1000} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}/></label>}
      {error && <p className="dw-modal-error" role="alert">{error}</p>}<div className="dw-form-actions"><button type="button" className="dw-outline" disabled={busy || readingPhoto} onClick={() => setDialog(false)}>Cancel</button><button disabled={busy || readingPhoto} className="dw-primary">{readingPhoto ? "Reading image…" : busy ? "Saving…" : editingId ? "Save changes" : "Add profile"}</button></div>
    </form></div>}
  </>;
}
