import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, Droplets, GraduationCap, HeartHandshake, Mail, MapPin, MessageCircle, Pencil, Users } from "lucide-react";
import { useCurrentUser } from "../../../lib/useCurrentUser";
import EditStudentProfile from "./EditStudentProfile";
import ProfileChangeRequest from "./ProfileChangeRequest";
import "./PersonalDashboard.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function PersonalDashboard({ accountType }) {
  const { session, user, loading: authLoading, error: authError } = useCurrentUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    if (!user?.profileCompleted || user.accountType !== accountType || ["Admin", "Department"].includes(user.role)) return;
    const controller = new AbortController();
    fetch(`${API}/api/my-dashboard`, { credentials: "include", signal: controller.signal })
      .then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.message || "Could not load your dashboard."); return result; })
      .then((result) => { setData(result); setError(""); })
      .catch((err) => { if (err.name !== "AbortError") setError(err.message || "Could not connect to the server."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [accountType, user?.accountType, user?.profileCompleted, user?.role, retry]);

  useEffect(() => {
    if (!user?.profileCompleted || user.accountType !== accountType || ["Admin", "Department"].includes(user.role)) return;
    const controller = new AbortController();
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`${API}/api/me/updates`, { credentials: "include", signal: controller.signal });
        if (!response.ok) return;
        const updates = await response.json();
        if (!controller.signal.aborted) setData((current) => current ? { ...current, unreadMessages: updates.unreadMessages, eventNotifications: updates.eventNotifications, announcements: updates.announcements } : current);
      } catch { /* The dashboard keeps its last successful state and retries. */ }
    };
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [accountType, user?.accountType, user?.profileCompleted, user?.role]);

  if (authLoading) return <main className="pd-loading">Checking your account…</main>;
  if (!session?.user) return <Navigate to="/login" replace state={{ from: `/dashboard/${accountType.toLowerCase()}` }} />;
  if (authError || !user) return <main className="pd-loading" role="alert">{authError || "Could not verify your account. Please refresh and try again."}</main>;
  if (user?.role === "Admin") return <Navigate to="/dashboard/admin" replace />;
  if (user?.role === "Department") return <Navigate to="/dashboard/department" replace />;
  if (!user?.profileCompleted) return <Navigate to="/complete-profile" replace />;
  if (user?.accountType !== accountType) return <Navigate to={`/dashboard/${user?.accountType === "Faculty" ? "faculty" : "student"}`} replace />;
  if (loading) return <main className="pd-loading" role="status">Loading your dashboard…</main>;
  if (error || !data) return <main className="pd-loading"><div role="alert"><p>{error || "Dashboard unavailable."}</p><button className="pd-retry" onClick={() => { setError(""); setLoading(true); setRetry((value) => value + 1); }}>Try again</button></div></main>;

  const { profile, upcoming, registeredEvents = [], announcements = [], unreadMessages = 0, profileRequest, eventNotifications = [], clubCount, registeredCount } = data;
  const isFaculty = accountType === "Faculty";
  const firstName = profile.name?.trim().split(/\s+/)[0] || accountType;
  const initials = profile.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U";
  const actions = [
    ...(isFaculty ? [{ icon: GraduationCap, title: "Faculty directory", text: "Meet faculty members in your department.", to: "/dashboard/faculty/directory" }, { icon: Users, title: "Forum members", text: "Explore your department’s forum members.", to: "/dashboard/faculty/forum" }] : []),
    ...(!isFaculty ? [{ icon: GraduationCap, title: "Faculty members", text: "Meet the faculty in your department.", to: "/dashboard/student/faculty" }, { icon: Users, title: "Forum members", text: "Explore your department’s forum members.", to: "/dashboard/student/forum" }] : []),
    { icon: CalendarDays, title: "Campus events", text: "Discover upcoming activities and opportunities.", to: "/events" },
    { icon: Droplets, title: "Blood network", text: "Connect with the campus blood community.", to: "/blood" },
    { icon: MessageCircle, title: "Messages", text: "Keep up with your conversations.", to: "/messages" },
    { icon: HeartHandshake, title: "Crisis & relief", text: "Find community support and relief updates.", to: "/crisis" },
  ];
  const cancelRegistration = async (event) => {
    if (!window.confirm(`Cancel your ${event.myRegistrationRole || "event"} registration for ${event.title}?`)) return;
    setBusyId(event._id); setActionError("");
    try { const response = await fetch(`${API}/api/events/${event._id}/volunteer`, { method: "DELETE", credentials: "include" }); const result = await response.json(); if (!response.ok) throw new Error(result.message); setData((current) => ({ ...current, registeredEvents: current.registeredEvents.filter((item) => item._id !== event._id), registeredCount: Math.max(0, current.registeredCount - 1) })); }
    catch (err) { setActionError(err.message || "Could not cancel registration."); } finally { setBusyId(""); }
  };
  const markRead = async (id) => { setBusyId(id); setActionError(""); try { const response = await fetch(`${API}/api/me/notifications/${id}/read`, { method: "PATCH", credentials: "include" }); if (!response.ok) throw new Error("Could not update notification."); setData((current) => ({ ...current, eventNotifications: current.eventNotifications.filter((item) => item._id !== id) })); } catch (err) { setActionError(err.message); } finally { setBusyId(""); } };
  return <main className="pd-shell"><div className="pd-container">
    <h1 className="sr-only">{accountType} dashboard</h1>
    <section className="pd-hero"><div><span className="pd-hero-label">UNITYGRID · {isFaculty ? "FACULTY" : "STUDENT"}</span><h2>Welcome back, {firstName}.</h2><p>{isFaculty ? "Stay connected with your department and campus community." : "Explore opportunities, stay connected and take part in campus life."}</p><Link to="/events">Explore events <ArrowRight size={16}/></Link></div><div className="pd-hero-icon" aria-hidden="true">{isFaculty ? <BookOpen/> : <GraduationCap/>}</div></section>
    <div className="pd-layout"><div className="pd-main">
      <div className="pd-stats"><div className="pd-stat"><span>DEPARTMENT CLUBS</span><strong>{clubCount}</strong><small>Connected to your department</small><Users size={19}/></div><div className="pd-stat"><span>EVENT REGISTRATIONS</span><strong>{registeredCount}</strong><small>Your event registrations</small><CalendarDays size={19}/></div><div className="pd-stat"><span>BLOOD GROUP</span><strong>{profile.bloodGroup || "—"}</strong><small>From your profile</small><Droplets className="pd-blood-icon" size={19}/></div></div>
      <section className="pd-panel"><div className="pd-panel-heading"><div><span className="pd-eyebrow">YOUR DEPARTMENT</span><h2>Upcoming events</h2><p>Events organised by your department’s clubs.</p></div><Link to="/events">View all <ArrowRight size={15}/></Link></div>{upcoming.length ? <div className="pd-events">{upcoming.map((event) => <article className="pd-event" key={event._id}><div className="pd-event-date"><strong>{new Date(event.startDate).toLocaleDateString("en-GB", { day: "2-digit" })}</strong><span>{new Date(event.startDate).toLocaleDateString("en-US", { month: "short" })}</span></div><div><h3>{event.title}</h3><p>{event.clubId?.name || "Department event"}{event.location && <> · <MapPin size={12}/> {event.location}</>}</p></div></article>)}</div> : <div className="pd-empty"><CalendarDays size={24}/><strong>No upcoming department events</strong><p>New events from your department’s clubs will appear here.</p></div>}</section>
      <section className="pd-panel"><div className="pd-panel-heading"><div><span className="pd-eyebrow">YOUR ACTIVITY</span><h2>My event registrations</h2><p>Events you joined as a volunteer, advisor or guest.</p></div><Link to="/events">Explore events <ArrowRight size={15}/></Link></div>{actionError && <p role="alert" className="pd-edit-error">{actionError}</p>}{registeredEvents.length ? <div className="pd-events">{registeredEvents.map((event) => <article className="pd-event" key={event._id}><div className="pd-event-date"><strong>{new Date(event.startDate).toLocaleDateString("en-GB", { day: "2-digit" })}</strong><span>{new Date(event.startDate).toLocaleDateString("en-US", { month: "short" })}</span></div><div><h3>{event.title}</h3><p>{event.clubId?.name || "Campus event"} · {event.status} · {event.myRegistrationRole || "Volunteer"} · {new Date(event.startDate).getFullYear()}</p></div>{event.status === "Upcoming" && new Date(event.startDate) > new Date() && <button className="pd-event-cancel" disabled={!!busyId} onClick={() => cancelRegistration(event)}>{busyId === event._id ? "Cancelling…" : "Cancel registration"}</button>}</article>)}</div> : <div className="pd-empty"><CalendarDays size={24}/><strong>No event registrations yet</strong><p>When you join an event, it will appear here.</p></div>}</section>
      <section className="pd-panel"><div className="pd-panel-heading"><div><span className="pd-eyebrow">CAMPUS NEWS</span><h2>Announcements</h2><p>Recent university and department notices.</p></div></div>{announcements.length ? <div className="pd-events">{announcements.map((item) => <article className="pd-announcement" key={item._id}><h3>{item.priority === "urgent" && <span className="pd-urgent">Urgent · </span>}{item.title}</h3><small>{new Date(item.createdAt).toLocaleDateString()}</small><p>{item.body}</p></article>)}</div> : <div className="pd-empty"><strong>No announcements yet</strong><p>Department notices will appear here.</p></div>}</section>
      <section><div className="pd-section-title"><div><span className="pd-eyebrow">EXPLORE UNITYGRID</span><h2>Quick access</h2></div></div><div className="pd-actions">{actions.map(({ icon: Icon, title, text, to }) => <Link key={to} to={to} className="pd-action"><span className="pd-action-icon"><Icon size={19}/></span><span><strong>{title}</strong><small>{text}</small></span><ArrowRight size={16}/></Link>)}</div></section>
    </div><aside className="pd-aside"><section className="pd-panel pd-profile"><div className="pd-profile-header"><span className="pd-eyebrow">YOUR PROFILE</span><button type="button" className="pd-edit-button" onClick={() => { setProfileNotice(""); setEditingProfile(true); }}><Pencil size={14}/> Edit profile</button></div><div className="pd-profile-person"><div className="pd-avatar">{profile.image ? <img src={profile.image} alt=""/> : initials}</div><div><h2>{profile.name}</h2><p>{isFaculty ? profile.designation || "Faculty" : "Student"}</p></div></div>{profileNotice && <p className="pd-profile-notice" role="status">{profileNotice}</p>}<dl><div><dt>Department</dt><dd>{profile.department?.name || "Not available"}</dd></div><div><dt>{isFaculty ? "Designation" : "Student ID"}</dt><dd>{(isFaculty ? profile.designation : profile.studentId) || "Not added"}</dd></div>{!isFaculty && <div><dt>Forum role</dt><dd>{profile.forumRole || "Not added"}</dd></div>}<div><dt>Blood group</dt><dd>{profile.bloodGroup || "Not added"}</dd></div>{isFaculty && <div><dt>Department verification</dt><dd>{profile.facultyVerification === "approved" ? "Approved" : profile.facultyVerification === "rejected" ? "Not approved" : "Pending review"}</dd></div>}</dl><div className="pd-email"><Mail size={15}/><span>{profile.email}</span></div>{isFaculty && profile.universityProfileUrl && <a className="pd-profile-external" href={profile.universityProfileUrl} target="_blank" rel="noopener noreferrer">University profile <ArrowRight size={14}/></a>}{!isFaculty && <ProfileChangeRequest profile={profile} pending={profileRequest} onSubmitted={() => setData((current) => ({ ...current, profileRequest: { status: "pending" } }))}/>}</section><section className="pd-panel pd-notifications"><span className="pd-eyebrow">UPDATES</span><h2>Notifications</h2>{unreadMessages > 0 && <Link to="/messages">{unreadMessages} conversation{unreadMessages === 1 ? "" : "s"} with unread messages <ArrowRight size={14}/></Link>}{eventNotifications.map((item) => <div className="pd-notification" key={item._id}><p><strong>{item.title}</strong><br/>{item.message}</p><button disabled={!!busyId} onClick={() => markRead(item._id)}>Mark read</button></div>)}{!unreadMessages && !eventNotifications.length && <p>No unread updates.</p>}</section><div className="pd-note"><HeartHandshake size={18}/><p><strong>Here for your community.</strong><br/>Discover ways to participate and support others.</p></div></aside></div>
  </div>{editingProfile && <EditStudentProfile profile={profile} accountType={accountType} onClose={() => setEditingProfile(false)} onSaved={(updated) => { setData((previous) => ({ ...previous, profile: { ...previous.profile, ...updated } })); setEditingProfile(false); setProfileNotice("Profile updated successfully."); window.dispatchEvent(new Event("unitygrid:profile-updated")); }}/>}</main>;
}
