import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowDownRight, ArrowRight, Building2, CalendarDays, CheckCircle2, ChevronRight, Clock3, ExternalLink, GraduationCap, LayoutGrid, LogOut, MessageCircle, Pencil, Plus, ShieldCheck, Users, X } from "lucide-react";
import { useCurrentUser } from "../../../lib/useCurrentUser";
import { authClient } from "../../../lib/authClient";
import { useDialogFocus } from "../../../lib/useDialogFocus";
import DepartmentMembers from "./DepartmentMembers";
import ClubDetails from "../Clubs/ClubDetails";
import DepartmentReviews from "./DepartmentReviews";
import DepartmentAnnouncements from "./DepartmentAnnouncements";
import universityFaculty from "../../../data/universityFaculty.json";
import campusImage from "../../../assets/metropolitan-university-campus.jpg";
import universityLogo from "../../../assets/metropolitan-university-logo.png";
import "./DepartmentDashboard.css";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/department-workspace`;
const initialEvent = { title: "", clubId: "", startDate: "", endDate: "", location: "", description: "", status: "Upcoming" };
const normalizeHeadName = (name = "") => name.toLowerCase().replace(/\b(professor|prof|dr|mr|mrs|ms)\b\.?/g, " ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
const normalizeDepartment = (name = "") => name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const dateParts = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? { day: "—", month: "—", full: "Date not set" } : { day: date.toLocaleDateString("en-GB", { day: "2-digit" }), month: date.toLocaleDateString("en-US", { month: "short" }).toUpperCase(), full: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) };
};

function EmptyState({ icon: Icon, title, children }) {
  return <div className="dw-empty"><span className="dw-empty-icon"><Icon size={21}/></span><h3>{title}</h3><p>{children}</p></div>;
}

export default function DepartmentDashboard() {
  const { user, session, loading } = useCurrentUser();
  const navigate = useNavigate();
  const location = useLocation();
  const [workspace, setWorkspace] = useState(null);
  const [tab, setTab] = useState(() => location.state?.dashboardTab === "clubs" ? "club-profiles" : ["club-profiles", "forum"].includes(location.state?.dashboardTab) ? location.state.dashboardTab : "overview");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [form, setForm] = useState(initialEvent);
  const [profile, setProfile] = useState({ headOfDept: "", description: "" });
  const [editing, setEditing] = useState(false);
  const [directoryMembers, setDirectoryMembers] = useState(null);
  const [facultyLoadError, setFacultyLoadError] = useState(false);
  const [selectedClubId, setSelectedClubId] = useState("");
  useDialogFocus(dialog, '[aria-labelledby="event-title"]', () => setDialog(false), busy);
  const request = useCallback(async (path = "", options = {}) => {
    const response = await fetch(`${API}${path}`, { credentials: "include", ...options, headers: { "Content-Type": "application/json", ...options.headers } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  }, []);
  const reload = useCallback(async () => {
    const data = await request();
    setWorkspace(data);
    setProfile({ headOfDept: data.department.headOfDept || "", description: data.department.description || "" });
  }, [request]);
  useEffect(() => {
    if (user?.role !== "Department") return;
    let active = true;
    request().then((data) => {
      if (!active) return;
      setWorkspace(data);
      setProfile({ headOfDept: data.department.headOfDept || "", description: data.department.description || "" });
    }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [user?.role, request]);
  useEffect(() => {
    if (user?.role !== "Department" || !["overview", "profile"].includes(tab)) return;
    let active = true;
    request("/members?lightweight=1").then((data) => {
      if (!Array.isArray(data.members)) throw new Error("Invalid member directory response.");
      if (active) { setDirectoryMembers(data.members); setFacultyLoadError(false); }
    }).catch(() => { if (active) { setDirectoryMembers(null); setFacultyLoadError(true); } });
    return () => { active = false; };
  }, [user?.role, tab, request]);
  const perform = async (action, message) => {
    setBusy(true); setError(""); setNotice("");
    try { await action(); await reload(); setNotice(message); return true; }
    catch (err) { setError(err.message); return false; }
    finally { setBusy(false); }
  };
  const saveEvent = async (event) => {
    event.preventDefault();
    if (await perform(() => request(editingEventId ? `/events/${editingEventId}` : "/events", { method: editingEventId ? "PATCH" : "POST", body: JSON.stringify(form) }), editingEventId ? "Event updated successfully." : "Event created successfully.")) { setDialog(false); setEditingEventId(null); setForm(initialEvent); }
  };
  const saveProfile = async (event) => {
    event.preventDefault();
    if (await perform(() => request("/profile", { method: "PATCH", body: JSON.stringify(profile) }), "Department profile updated.")) setEditing(false);
  };
  if (loading) return <main className="dw-loading">Checking session…</main>;
  if (!session?.user) return <Navigate to="/login" replace />;
  if (user?.role !== "Department") return <main className="dw-loading">This workspace is available to department accounts. <Link to="/">Return home</Link></main>;

  const department = workspace?.department;
  const clubs = workspace?.clubs || [];
  const events = workspace?.events || [];
  const upcoming = events.filter((event) => event.status === "Upcoming");
  const deptCode = department?.code?.trim().toUpperCase();
  const deptName = normalizeDepartment(department?.name);
  const universityDepartment = universityFaculty.find((entry) => {
    const officialName = normalizeDepartment(entry.name);
    return entry.code === deptCode || (deptName && (deptName.includes(officialName) || officialName.includes(deptName)));
  });
  const facultyMembers = (directoryMembers || []).filter((member) => member.type === "faculty");
  const forumMembers = (directoryMembers || []).filter((member) => member.type === "forum");
  const headName = normalizeHeadName(department?.headOfDept);
  const managedHeads = headName ? facultyMembers.filter((member) => normalizeHeadName(member.name) === headName) : [];
  const universityHeads = headName ? (universityDepartment?.members || []).filter((member) => normalizeHeadName(member.name) === headName) : [];
  const headProfile = managedHeads.length === 1 ? managedHeads[0] : universityHeads.length === 1 ? universityHeads[0] : null;
  const navigation = [["overview", "Overview", LayoutGrid], ["faculty", "Faculty members", GraduationCap], ["forum", "Forum members", Users], ["club-profiles", "Club profiles", ShieldCheck], ["events", "Events", CalendarDays], ["reviews", "Account reviews", ShieldCheck], ["announcements", "Announcements", MessageCircle], ["profile", "Department profile", Building2]];
  const toLocalInput = (value) => { if (!value) return ""; const date = new Date(value); if (Number.isNaN(date.getTime())) return ""; return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const openEvent = (event = null) => { setError(""); setEditingEventId(event?._id || null); setForm(event ? { title: event.title, clubId: event.clubId?._id || event.clubId, startDate: toLocalInput(event.startDate), endDate: toLocalInput(event.endDate), location: event.location || "", description: event.description || "", status: event.status, cancellationReason: event.cancellationReason || "" } : { ...initialEvent, clubId: clubs[0]?._id || "" }); setDialog(true); };
  const EventRow = ({ event, manage = false }) => {
    const date = dateParts(event.startDate);
    return <article className="dw-event-row"><div className="dw-date"><strong>{date.day}</strong><span>{date.month}</span></div><div className="dw-event-info"><h4>{event.title}</h4><p>{event.clubId?.name || "Department event"}<span> · </span>{date.full}{event.location && <> <span>·</span> {event.location}</>}</p></div>{manage ? <div className="dw-status-label"><span>Status</span><select aria-label={`Status for ${event.title}`} disabled={busy} value={event.status} onChange={(e) => { const status = e.target.value; const cancellationReason = status === "Cancelled" ? window.prompt("Cancellation reason (optional):", event.cancellationReason || "") : ""; if (cancellationReason === null) return; perform(() => request(`/events/${event._id}/status`, { method: "PATCH", body: JSON.stringify({ status, cancellationReason }) }), "Event status updated."); }}>{["Upcoming", "Ongoing", "Completed", "Cancelled"].map((status) => <option key={status}>{status}</option>)}</select><button type="button" className="dw-outline" onClick={() => openEvent(event)}><Pencil size={14}/> Edit</button></div> : <span className="dw-status"><span/>Upcoming</span>}</article>;
  };

  return <main className="dw-shell">
    <aside className="dw-sidebar"><div className="dw-side-label">DEPARTMENT WORKSPACE</div><nav className="dw-nav" aria-label="Department navigation">{navigation.map(([key, label, Icon]) => <button key={key} type="button" aria-current={tab === key ? "page" : undefined} onClick={() => { setTab(key); setNotice(""); window.scrollTo({ top: 0, behavior: "instant" }); }} className={tab === key ? "active" : ""}><Icon size={18}/><span>{label}</span>{tab === key && <ChevronRight className="dw-nav-arrow" size={15}/>}</button>)}</nav><div className="dw-side-bottom"><div className="dw-side-account"><span className="dw-avatar">{(department?.code || user.name || "D").slice(0, 2).toUpperCase()}</span><span><strong>{department?.code || "Department"}</strong><small>Department account</small></span></div><button className="dw-signout" onClick={async () => { await authClient.signOut(); navigate("/login"); }}><LogOut size={16}/> Sign out</button></div></aside>
    <div className="dw-main">
      <div className="dw-content">{error && <div role="alert" className="dw-alert dw-alert-error">{error} <button onClick={() => reload().then(() => setError("")).catch((err) => setError(err.message))}>Try again</button></div>}{notice && <div role="status" className="dw-alert dw-alert-success"><CheckCircle2 size={17}/>{notice}</div>}{!workspace && !error && <div className="dw-loading">Loading your workspace…</div>}
      {workspace && <>
        {(tab === "faculty" || tab === "forum") && <DepartmentMembers key={tab} type={tab} department={department} clubs={clubs} request={request} reloadWorkspace={reload} />}
        {tab === "reviews" && <DepartmentReviews request={request}/>}
        {tab === "announcements" && <DepartmentAnnouncements request={request}/>}
        {tab === "overview" && <><div className="dw-page-heading"><div><div className="dw-eyebrow"><span/> DEPARTMENT WORKSPACE</div><h1>Welcome to {department.name}</h1><p>Here’s what’s happening across your department.</p></div><button className="dw-primary" disabled={!clubs.length} title={!clubs.length ? "A department club is needed first" : undefined} onClick={() => openEvent()}><Plus size={17}/> Create event</button></div>
          <div className="dw-stats dw-overview-stats">{[["Clubs & societies", clubs.length, Users, "Your department network", null], ["Total events", events.length, CalendarDays, "Across your clubs", null], ["Upcoming events", upcoming.length, Clock3, "Ready to look forward to", null], ["Faculty profiles", directoryMembers ? (universityDepartment?.members.length || 0) + facultyMembers.length : null, GraduationCap, facultyLoadError ? "Directory unavailable" : "University & department profiles", "faculty"], ["Forum members", directoryMembers ? forumMembers.length : null, Users, facultyLoadError ? "Directory unavailable" : "Department forum profiles", "forum"]].map(([label, count, Icon, caption, target], i) => {
            const content = <><div className="dw-stat-top"><span>{label}</span><span className={`dw-stat-icon tone-${i}`}><Icon size={19}/></span></div><strong>{count === null ? "—" : String(count).padStart(2, "0")}</strong><p>{caption}</p></>;
            return target ? <button type="button" className="dw-stat dw-stat-link" key={label} onClick={() => { setTab(target); window.scrollTo({ top: 0, behavior: "instant" }); }} aria-label={`View ${label.toLowerCase()}`}>{content}</button> : <div className="dw-stat" key={label}>{content}</div>;
          })}</div>
          <div className="dw-overview-grid"><section className="dw-card dw-events-card"><div className="dw-card-head"><div><span className="dw-kicker">YOUR CALENDAR</span><h2>Upcoming events</h2><p>What’s coming up in your department</p></div><button className="dw-text-button" onClick={() => setTab("events")}>View all <ArrowRight size={15}/></button></div>{upcoming.length ? <div className="dw-event-list">{upcoming.slice(0, 4).map((event) => <EventRow key={event._id} event={event}/>)}</div> : <EmptyState icon={CalendarDays} title="No upcoming events">When your clubs schedule an event, it will appear here.</EmptyState>}</section>
          <div className="dw-overview-side"><section className="dw-card dw-dept-card"><div className="dw-card-head"><div><span className="dw-kicker">YOUR DEPARTMENT</span><h2>Department details</h2></div><span className="dw-card-icon"><Building2 size={18}/></span></div><div className="dw-detail"><span>Department code</span><strong>{department.code}</strong></div><div className="dw-detail"><span>Head of department</span><strong>{department.headOfDept || "Not added yet"}</strong></div><button className="dw-outline dw-full" onClick={() => setTab("profile")}>View department profile <ArrowRight size={15}/></button></section><section className="dw-quick-card"><div className="dw-quick-icon"><GraduationCap size={20}/></div><div><strong>Stronger together.</strong><p>Explore the clubs that bring your department to life.</p><button onClick={() => setTab("club-profiles")}>Explore clubs <ArrowRight size={14}/></button></div><ArrowDownRight className="dw-quick-decoration" size={84}/></section></div></div></>}
        {tab === "club-profiles" && (clubs.length ? <>
          {clubs.length > 1 && <div className="dw-club-profile-selector"><label htmlFor="department-club-profile">Choose a club</label><select id="department-club-profile" value={clubs.some((club) => club._id === selectedClubId) ? selectedClubId : clubs[0]._id} onChange={(event) => setSelectedClubId(event.target.value)}>{clubs.map((club) => <option key={club._id} value={club._id}>{club.name}</option>)}</select></div>}
          <ClubDetails key={clubs.some((club) => club._id === selectedClubId) ? selectedClubId : clubs[0]._id} embeddedClubId={clubs.some((club) => club._id === selectedClubId) ? selectedClubId : clubs[0]._id}/>
        </> : <section className="dw-card"><EmptyState icon={Users} title="No club profiles yet">Ask an administrator to add a club to your department.</EmptyState></section>)}
        {tab === "events" && <><div className="dw-page-heading"><div><div className="dw-eyebrow"><span/> DEPARTMENT CALENDAR</div><h1>Events</h1><p>Plan and keep track of your department’s club events.</p></div><button disabled={!clubs.length} title={!clubs.length ? "A department club is needed first" : undefined} onClick={() => openEvent()} className="dw-primary"><Plus size={17}/> Create event</button></div>{!clubs.length && <div className="dw-info">A club must be assigned to your department before you can create an event.</div>}<section className="dw-card"><div className="dw-card-head"><div><span className="dw-kicker">EVENT DIRECTORY</span><h2>All events <span className="dw-heading-count">{events.length}</span></h2><p>Update the status as events progress.</p></div></div>{events.length ? <div className="dw-event-list">{events.map((event) => <EventRow key={event._id} event={event} manage/>)}</div> : <EmptyState icon={CalendarDays} title="No events yet">Events created for your department’s clubs will appear here.</EmptyState>}</section></>}
        {tab === "profile" && <>
          <div className="dw-page-heading"><div><div className="dw-eyebrow"><span/> DEPARTMENT SETTINGS</div><h1>Department profile</h1><p>Your department’s identity and information, all in one place.</p></div>{!editing && <button type="button" className="dw-outline" onClick={() => setEditing(true)}><Pencil size={15}/> Edit profile</button>}</div>
          <section className="dw-profile-hero" aria-label="Department identity"><img className="dw-profile-campus" src={campusImage} alt=""/><div className="dw-profile-emblem"><img src={universityLogo} alt="Metropolitan University logo"/></div><div className="dw-profile-hero-copy"><span className="dw-profile-hero-label">METROPOLITAN UNIVERSITY · DEPARTMENT</span><h2>{department.name}</h2><p><span>{department.code}</span> Academic department</p></div></section>
          <div className="dw-profile-layout"><div className="dw-profile-primary"><section className="dw-card dw-profile-panel"><div className="dw-profile-panel-heading"><div><span className="dw-kicker">DEPARTMENT OVERVIEW</span><h2>About the department</h2></div><span className="dw-profile-panel-icon"><GraduationCap size={19}/></span></div>{editing ? <form onSubmit={saveProfile} className="dw-form dw-profile-edit-form"><p className="dw-profile-edit-note">Update your department’s public information. Name and code are managed by administrators.</p><label htmlFor="department-head">Head of department<input id="department-head" maxLength={150} value={profile.headOfDept} onChange={(e) => setProfile({ ...profile, headOfDept: e.target.value })} placeholder="Enter the head of department"/></label><label htmlFor="department-description">About the department<textarea id="department-description" maxLength={2000} rows={6} value={profile.description} onChange={(e) => setProfile({ ...profile, description: e.target.value })} placeholder="Share a short overview of your department"/></label><div className="dw-form-actions"><button disabled={busy} className="dw-primary">{busy ? "Saving…" : "Save changes"}</button><button type="button" className="dw-outline" disabled={busy} onClick={() => { setProfile({ headOfDept: department.headOfDept || "", description: department.description || "" }); setEditing(false); }}>Cancel</button></div></form> : <><p className={`dw-profile-description${department.description ? "" : " is-empty"}`}>{department.description || "Add a description to introduce your department, its academic focus and activities."}</p>{!department.description && <button type="button" className="dw-text-button dw-profile-add" onClick={() => setEditing(true)}><Plus size={15}/> Add description</button>}<div className="dw-profile-information"><div><span className="dw-profile-info-icon"><Users size={17}/></span><div><span>HEAD OF DEPARTMENT</span><strong>{department.headOfDept || "Not added yet"}</strong></div></div><div><span className="dw-profile-info-icon"><Building2 size={17}/></span><div><span>DEPARTMENT CODE</span><strong>{department.code}</strong></div></div></div></>}</section></div>
          <aside className="dw-profile-side"><section className="dw-card dw-profile-head"><div className="dw-profile-panel-heading"><div><span className="dw-kicker">LEADERSHIP</span><h2>Head of department</h2></div><span className="dw-profile-panel-icon"><GraduationCap size={19}/></span></div><div className="dw-head-person"><div className="dw-head-photo"><span aria-hidden="true">{department.headOfDept?.trim().charAt(0).toUpperCase() || "H"}</span>{headProfile?.photo && <img src={headProfile.photo.startsWith("/api/member-photos/") ? `${API.replace(/\/api\/department-workspace$/, "")}${headProfile.photo}` : headProfile.photo} alt={`Portrait of ${headProfile.name}`} onError={(event) => { event.currentTarget.hidden = true; }}/>}</div><div className="dw-head-person-copy"><h3>{department.headOfDept || "Not added yet"}</h3><p>{headProfile?.designation || (department.headOfDept ? "Head of department" : "Add the department head in your profile settings.")}</p></div></div>{headProfile?.profileUrl ? <a className="dw-head-link" href={headProfile.profileUrl} target="_blank" rel="noopener noreferrer">View faculty profile <ExternalLink size={14}/></a> : headProfile?.email ? <a className="dw-head-link" href={`mailto:${headProfile.email}`}>Contact department head <ArrowRight size={14}/></a> : department.headOfDept && <p className="dw-head-note">{facultyLoadError ? "Department-added profiles are temporarily unavailable." : "Add or update a faculty profile with this exact name to show more details."}</p>}</section><section className="dw-card dw-profile-activity"><div className="dw-profile-panel-heading"><div><span className="dw-kicker">AT A GLANCE</span><h2>Department activity</h2></div></div><div className="dw-profile-metric"><span className="dw-profile-metric-icon"><Users size={17}/></span><div><strong>{clubs.length}</strong><span>Clubs & societies</span></div><button type="button" onClick={() => setTab("club-profiles")} aria-label="View clubs"><ArrowRight size={17}/></button></div><div className="dw-profile-metric"><span className="dw-profile-metric-icon"><CalendarDays size={17}/></span><div><strong>{events.length}</strong><span>Department events</span></div><button type="button" onClick={() => setTab("events")} aria-label="View events"><ArrowRight size={17}/></button></div></section><div className="dw-profile-admin-note"><Building2 size={17}/><p><strong>Need to update the name or code?</strong><br/>Contact an administrator for changes to your department’s identity.</p></div></aside></div>
        </>}
      </>}</div>
    </div>
    {dialog && <div className="dw-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="event-title" onClick={(e) => { if (e.target === e.currentTarget && !busy) setDialog(false); }}><form onSubmit={saveEvent} className="dw-modal dw-form"><div className="dw-modal-head"><div><span className="dw-kicker">DEPARTMENT CALENDAR</span><h2 id="event-title">{editingEventId ? "Edit event" : "Create an event"}</h2><p>Share a new event from one of your department clubs.</p></div><button type="button" aria-label="Close" disabled={busy} onClick={() => setDialog(false)}><X size={20}/></button></div><label>Event title<input required autoFocus maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Annual technology showcase"/></label><label>Organising club<select required value={form.clubId} onChange={(e) => setForm({ ...form, clubId: e.target.value })}>{clubs.map((club) => <option key={club._id} value={club._id}>{club.name}</option>)}</select></label><div className="dw-form-grid"><label>Starts<input type="datetime-local" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })}/></label><label>Ends <span className="dw-optional">Optional</span><input type="datetime-local" min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })}/></label></div><label>Location <span className="dw-optional">Optional</span><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. University auditorium"/></label><label>Description <span className="dw-optional">Optional</span><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell people a little about the event"/></label><label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{["Upcoming", "Ongoing", "Completed", "Cancelled"].map((status) => <option key={status}>{status}</option>)}</select></label>{form.status === "Cancelled" && <label>Cancellation reason <span className="dw-optional">Optional</span><textarea maxLength={500} value={form.cancellationReason || ""} onChange={(e) => setForm({ ...form, cancellationReason: e.target.value })}/></label>}{error && <p role="alert" className="dw-modal-error">{error}</p>}<div className="dw-form-actions"><button type="button" className="dw-outline" disabled={busy} onClick={() => setDialog(false)}>Cancel</button><button disabled={busy} className="dw-primary">{busy ? "Saving…" : editingEventId ? "Save changes" : "Create event"} <ArrowRight size={15}/></button></div></form></div>}
  </main>;
}
