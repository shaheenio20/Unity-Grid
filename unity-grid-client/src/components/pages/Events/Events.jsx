import ImageUpload from "../../shared/ImageUpload";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, X } from "lucide-react";
import { useCurrentUser } from "../../../lib/useCurrentUser";
import { showAlert, showConfirmDelete } from "../../../lib/alerts";
import EventsCatalog from "./EventsCatalog";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const Events = () => {
  const navigate = useNavigate();
  const { session, user, isAdmin, loading: authLoading, error: authError } = useCurrentUser();

  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [volunteeringId, setVolunteeringId] = useState(null);

  // Create / Edit Event Modal State
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: "",
    clubId: "",
    startDate: "",
    endDate: "",
    location: "",
    status: "Upcoming",
    description: "",
    banner: "",
  });

  const fetchEvents = async () => {
    try {
      setError("");
      const url =
        selectedStatus === "All"
          ? `${API_BASE}/api/events`
          : `${API_BASE}/api/events?status=${selectedStatus}`;

      const res = await fetch(url, { credentials: "include" });
      const data = await res.json();
      if (data.success) {
        setEvents(data.events);
      } else {
        setError(data.message || "Failed to load events.");
      }
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const url = selectedStatus === "All" ? `${API_BASE}/api/events` : `${API_BASE}/api/events?status=${selectedStatus}`;
    fetch(url, { credentials: "include", signal: controller.signal }).then(async response => { const data = await response.json(); if (!response.ok || !data.success) throw new Error(data.message || "Failed to load events."); return data; }).then(data => { setEvents(data.events); setError(""); }).catch(err => { if (err.name !== "AbortError") setError(err.message || "Unable to connect to the server."); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    fetch(`${API_BASE}/api/clubs`, { signal: controller.signal }).then(response => response.json()).then(data => { if (!controller.signal.aborted && data.success) setClubs(data.clubs); }).catch(() => {});
    return () => controller.abort();
  }, [selectedStatus, user?._id, user?.id]);

  const handleOpenEditEvent = (evt) => {
    setEditingEventId(evt._id);
    const startFormatted = evt.startDate
      ? new Date(evt.startDate).toISOString().slice(0, 16)
      : "";
    const endFormatted = evt.endDate
      ? new Date(evt.endDate).toISOString().slice(0, 16)
      : "";

    setEventForm({
      title: evt.title,
      clubId: evt.clubId?._id || evt.clubId || "",
      startDate: startFormatted,
      endDate: endFormatted,
      location: evt.location || "",
      status: evt.status || "Upcoming",
      description: evt.description || "",
      banner: evt.banner || "",
    });
    setShowEventModal(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!session?.user) {
      navigate("/login");
      return;
    }

    setFormSubmitting(true);

    try {
      const isEdit = Boolean(editingEventId);
      const url = isEdit
        ? `${API_BASE}/api/events/${editingEventId}`
        : `${API_BASE}/api/events`;
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(eventForm),
      });
      const data = await res.json();

      if (data.success) {
        setEventForm({
          title: "",
          clubId: "",
          startDate: "",
          endDate: "",
          location: "",
          status: "Upcoming",
          description: "",
          banner: "",
        });
        await fetchEvents();
        setShowEventModal(false);
        setEditingEventId(null);
        showAlert.success(
          isEdit ? "Event Updated!" : "Event Published!",
          isEdit ? "Event details have been updated." : "New event has been published successfully."
        );
      } else {
        showAlert.error("Save Failed", data.message || "Failed to save event.");
      }
    } catch {
      showAlert.error("Error", "Error saving event. Please try again.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId, eventTitle) => {
    if (!session?.user) {
      navigate("/login");
      return;
    }

    const confirmed = await showConfirmDelete(`event '${eventTitle}'`);
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE}/api/events/${eventId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        await fetchEvents();
        showAlert.success("Deleted!", `Event '${eventTitle}' has been deleted.`);
      } else {
        showAlert.error("Delete Failed", data.message || "Failed to delete event.");
      }
    } catch {
      showAlert.error("Error", "Error deleting event.");
    }
  };

  const handleVolunteerJoin = async (eventId) => {
    if (!session?.user) {
      navigate("/login");
      return;
    }

    setVolunteeringId(eventId);

    try {
      const res = await fetch(`${API_BASE}/api/events/${eventId}/volunteer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await res.json();

      if (data.success) {
        fetchEvents();
        showAlert.success("Registration complete", `You joined as ${data.role}.`);
      } else {
        showAlert.error("Sign-up Failed", data.message || "Failed to sign up.");
      }
    } catch {
      showAlert.error("Error", "Error signing up. Please try again.");
    } finally {
      setVolunteeringId(null);
    }
  };

  const openCreateEvent = () => {
    setEditingEventId(null);
    setEventForm({ title: "", clubId: "", startDate: "", endDate: "", location: "", status: "Upcoming", description: "", banner: "" });
    setShowEventModal(true);
  };

  return (
    <>
      <EventsCatalog events={events} loading={loading} error={error} selectedStatus={selectedStatus} setSelectedStatus={(status) => { if (status !== selectedStatus) { setLoading(true); setSelectedStatus(status); } }} user={user} session={session} isAdmin={isAdmin} authLoading={authLoading} authError={authError} joiningId={volunteeringId} onJoin={handleVolunteerJoin} onEdit={handleOpenEditEvent} onDelete={handleDeleteEvent} onCreate={openCreateEvent} onRetry={() => { setLoading(true); fetchEvents(); }} />

      {/* CREATE / EDIT EVENT MODAL */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-label={editingEventId ? "Edit event" : "Create event"} className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-[#172337] flex items-center gap-2">
                <Calendar size={18} className="text-[#173b69]" />
                {editingEventId ? "Edit Campus Event" : "Create Campus Event"}
              </h2>
              <button
                onClick={() => {
                  setShowEventModal(false);
                  setEditingEventId(null);
                }}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual Campus Hackathon"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-800 outline-none focus:border-[#173b69]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Host Club (Optional)
                  </label>
                  <select
                    value={eventForm.clubId}
                    onChange={(e) => setEventForm({ ...eventForm, clubId: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-800 outline-none focus:border-[#173b69]"
                  >
                    <option value="">General Campus Event (No Club)</option>
                    {clubs.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={eventForm.status}
                    onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-800 outline-none focus:border-[#173b69]"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.startDate}
                    onChange={(e) => setEventForm({ ...eventForm, startDate: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-800 outline-none focus:border-[#173b69]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    End Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={eventForm.endDate}
                    onChange={(e) => setEventForm({ ...eventForm, endDate: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-800 outline-none focus:border-[#173b69]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Location / Venue
                </label>
                <input
                  type="text"
                  placeholder="e.g. Central Auditorium or Online"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-800 outline-none focus:border-[#173b69]"
                />
              </div>

              <ImageUpload label="Event banner (optional)" value={eventForm.banner} onChange={(image) => setEventForm((current) => ({ ...current, banner: image }))} />

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Event details, schedule, agenda..."
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-800 outline-none focus:border-[#173b69]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowEventModal(false);
                    setEditingEventId(null);
                  }}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="rounded-xl bg-[#173b69] px-5 py-2 text-xs font-bold text-white hover:bg-[#122e53] disabled:opacity-50"
                >
                  {formSubmitting ? "Saving..." : editingEventId ? "Update Event" : "Save Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Events;
