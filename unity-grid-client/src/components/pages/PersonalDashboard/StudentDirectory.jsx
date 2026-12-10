import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, GraduationCap, Search, Users } from "lucide-react";
import { useCurrentUser } from "../../../lib/useCurrentUser";
import universityFaculty from "../../../data/universityFaculty.json";
import universityCampusCover from "../../../assets/metropolitan-university-campus.jpg";
import "./PersonalDashboard.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const normalize = (value = "") => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const safeUrl = (value) => { try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; } catch { return ""; } };
const rank = (designation = "") => { const role = designation.toLowerCase(); if (/emeritus/.test(role)) return 0; if (/associate\s+professor/.test(role)) return 2; if (/assistant\s+professor/.test(role)) return 3; if (/professor|\bdean\b/.test(role)) return 1; if (/senior\s+lecturer/.test(role)) return 4; if (/lecturer/.test(role)) return 5; return 6; };

export default function StudentDirectory({ type, accountType = "Student" }) {
  const { session, user, loading: authLoading, error: authError } = useCurrentUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const faculty = type === "faculty";
  useEffect(() => {
    if (!user?.profileCompleted || user.accountType !== accountType || ["Admin", "Department"].includes(user.role)) return;
    const controller = new AbortController();
    fetch(`${API}/api/student/department-members?type=${type}&lightweight=1`, { credentials: "include", signal: controller.signal }).then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.message || "Could not load directory."); return result; }).then((result) => { setData(result); setError(""); }).catch((err) => { if (err.name !== "AbortError") setError(err.message || "Could not connect to the server."); });
    return () => controller.abort();
  }, [accountType, type, user?.accountType, user?.profileCompleted, user?.role, retry]);
  if (authLoading) return <main className="pd-loading">Checking your account…</main>;
  if (!session?.user) return <Navigate to="/login" replace state={{ from: accountType === "Faculty" ? (faculty ? "/dashboard/faculty/directory" : "/dashboard/faculty/forum") : `/dashboard/student/${type}` }}/>;
  if (authError || !user) return <main className="pd-loading" role="alert">{authError || "Could not verify your account. Please refresh and try again."}</main>;
  if (user?.role === "Admin") return <Navigate to="/dashboard/admin" replace/>;
  if (user?.role === "Department") return <Navigate to="/dashboard/department" replace/>;
  if (!user?.profileCompleted) return <Navigate to="/complete-profile" replace/>;
  if (user?.accountType !== accountType) return <Navigate to={`/dashboard/${user?.accountType === "Faculty" ? "faculty" : "student"}`} replace/>;
  if (error) return <main className="pd-loading"><div role="alert"><p>{error}</p><button className="pd-retry" onClick={() => { setError(""); setRetry((n) => n + 1); }}>Try again</button></div></main>;
  if (!data) return <main className="pd-loading" role="status">Loading your department directory…</main>;
  const deptName = normalize(data.department.name);
  const official = faculty ? universityFaculty.find((entry) => entry.code === data.department.code || (deptName && (deptName.includes(normalize(entry.name)) || normalize(entry.name).includes(deptName)))) : null;
  const managed = data.members.filter((member) => member.type === type);
  const members = [...(official?.members || []), ...managed].filter((member) => [member.name, member.designation, member.clubId?.name].some((value) => value?.toLowerCase().includes(query.trim().toLowerCase())));
  if (faculty) members.sort((a, b) => rank(a.designation) - rank(b.designation));
  const pages = Math.max(1, Math.ceil(members.length / 12));
  const current = Math.min(page, pages);
  return <main className="pd-shell"><div className="pd-container"><Link className="sd-back" to={accountType === "Faculty" ? "/dashboard/faculty" : "/dashboard/student"}><ArrowLeft size={16}/> Back to dashboard</Link><header className="sd-heading"><div><span className="pd-eyebrow">{data.department.code} · DEPARTMENT DIRECTORY</span><h1>{faculty ? "Faculty members" : "Forum members"}</h1><p>{faculty ? "Meet the faculty members in your department." : "Meet the people involved in your department’s forums and clubs."}</p></div><span className="pd-account-pill">{members.length} {members.length === 1 ? "member" : "members"}</span></header><div className="sd-toolbar"><label className="sd-search"><Search size={18}/><span className="sr-only">Search directory</span><input type="search" placeholder="Search by name or role" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }}/></label></div>{faculty && official && <p className="sd-source">University directory snapshot · <a href={official.sourceUrl} target="_blank" rel="noopener noreferrer">University source <ExternalLink size={12}/></a></p>}{members.length ? <><div className="sd-grid">{members.slice((current - 1) * 12, current * 12).map((member, index) => { const profileUrl = faculty ? safeUrl(member.profileUrl) : ""; const photo = member.photo?.startsWith("/api/member-photos/") ? `${API}${member.photo}` : safeUrl(member.photo) || (member.photo?.startsWith("data:image/") ? member.photo : ""); return <article className="sd-card" key={member._id || member.profileUrl || `${member.name}-${index}`}><div className="sd-banner">{faculty ? <img src={universityCampusCover} alt=""/> : <span><Users size={16}/> {member.clubId?.name || "Department forum"}</span>}</div><div className="sd-card-body"><div className="sd-portrait"><span>{member.name?.charAt(0)}</span>{photo && <img src={photo} alt={`Portrait of ${member.name}`} loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }}/>}</div><h2>{member.name}</h2><p className="sd-role">{member.designation || (faculty ? "Faculty member" : "Forum member")}</p><p className="sd-affiliation">{faculty ? data.department.name : member.clubId?.name || data.department.name}</p>{!faculty && member.batch && <span className="sd-batch">{member.batch}</span>}{!faculty && member.committeeYear && <p className="sd-term">Committee term: {member.committeeYear}{member.committeeEndYear && member.committeeEndYear !== member.committeeYear ? `–${member.committeeEndYear}` : ""}</p>}{profileUrl && <a className="sd-profile-link" href={profileUrl} target="_blank" rel="noopener noreferrer">View university profile <ExternalLink size={14}/></a>}</div></article>; })}</div><nav className="sd-pagination" aria-label="Directory pages"><span>Showing {(current - 1) * 12 + 1}–{Math.min(current * 12, members.length)} of {members.length}</span><div><button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><span>Page {current} of {pages}</span><button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></div></nav></> : <div className="pd-panel pd-empty">{faculty ? <GraduationCap size={24}/> : <Users size={24}/>}<strong>{query ? "No matching members" : "No members available yet"}</strong><p>{query ? "Try another name or role." : "Profiles added by your department will appear here."}</p></div>}</div></main>;
}
