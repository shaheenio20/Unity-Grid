import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Search, ShieldCheck, Users, X } from "lucide-react";

export default function DepartmentClubs({ department, clubs, events, returnTab = "clubs" }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const term = search.trim().toLocaleLowerCase();
  const results = clubs.filter((club) => [club.name, club.code, club.description].some((value) => value?.toLocaleLowerCase().includes(term))).slice().sort((a, b) => (a[sort] || "").localeCompare(b[sort] || ""));
  const clubEvents = (id) => events.filter((event) => (event.clubId?._id || event.clubId) === id).length;

  return <div className="dw-clubs-page">
    <div className="dw-page-heading"><div><div className="dw-eyebrow"><span/> DEPARTMENT NETWORK</div><h1>{returnTab === "club-profiles" ? "Club profiles" : "Clubs & societies"}</h1><p>{returnTab === "club-profiles" ? "Choose a club to view its profile, committee and events." : "Discover the organisations and activities connected to your department."}</p></div></div>
    <section className="dw-clubs-hero"><div><span className="dw-clubs-hero-kicker">STUDENT COMMUNITY · {department.code}</span><h2>Ideas grow better together.</h2><p>Explore the communities bringing students together across {department.name}.</p></div><div className="dw-clubs-hero-stats"><div><strong>{clubs.length}</strong><span>{clubs.length === 1 ? "Club" : "Clubs"}</span></div><div><strong>{events.length}</strong><span>{events.length === 1 ? "Event" : "Events"}</span></div></div></section>
    <div className="dw-clubs-toolbar"><label className="dw-clubs-search"><Search size={17} aria-hidden="true"/><span className="sr-only">Search clubs</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by club name or code"/></label><label className="dw-clubs-sort"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">Name</option><option value="code">Code</option></select></label></div>
    <div className="dw-clubs-list-heading"><div><span className="dw-kicker">DEPARTMENT DIRECTORY</span><h2>Our clubs <span>{results.length}</span></h2></div><p aria-live="polite">{term ? `Showing ${results.length} of ${clubs.length}` : `${clubs.length} ${clubs.length === 1 ? "organisation" : "organisations"}`}</p></div>
    {results.length ? <div className="dw-clubs-directory">{results.map((club) => {
      const logo = club.forumLogo || club.logo;
      const eventCount = clubEvents(club._id);
      return <article className="dw-card dw-club-card" key={club._id}><div className="dw-club-card-banner"><span className="dw-club-card-banner-label">{department.code} · STUDENT COMMUNITY</span></div><div className="dw-club-card-body"><div className="dw-club-card-identity"><div className="dw-club-card-logo"><span aria-hidden="true">{(club.code || "CL").slice(0, 2)}</span>{logo && <img src={logo} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }}/>}</div><span className="dw-club-card-code">{club.code}</span></div><h3>{club.name}</h3><p className="dw-club-card-description">{club.description || "Explore this student organisation and its activities."}</p><div className="dw-club-card-meta"><span><CalendarDays size={15}/>{eventCount} {eventCount === 1 ? "event" : "events"}</span><span><Users size={15}/>{club.committee?.length || 0} committee</span></div><Link className="dw-club-card-link" to={`/clubs/${club._id}`} state={{ fromDepartmentDashboard: true, dashboardTab: returnTab }} aria-label={`View ${club.name} profile`}>View club profile <ArrowRight size={16}/></Link></div></article>;
    })}</div> : <div className="dw-card dw-clubs-empty"><span><Users size={23}/></span><h3>{term ? "No clubs found" : "No clubs have been assigned yet"}</h3><p>{term ? "Try a different name or code." : "An administrator can add clubs and societies to your department."}</p>{term && <button type="button" onClick={() => setSearch("")}><X size={14}/> Clear search</button>}</div>}
    <div className="dw-clubs-note"><ShieldCheck size={17}/><p>Club creation and deletion are managed by administrators. Club profiles show the latest available committee and event information.</p></div>
  </div>;
}
