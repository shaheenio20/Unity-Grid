import express from "express";
import { Event } from "../models/Event.js";
import { Club } from "../models/Club.js";
import { requireRole } from "../middleware/requireRole.js";
import { notifyEventChange } from "../utils/eventNotifications.js";
import { recordEventChange } from "../utils/eventHistory.js";
import { EventChange } from "../models/EventChange.js";
import { User } from "../models/User.js";
import { auth } from "../config/betterAuth.js";
import { fromNodeHeaders } from "better-auth/node";
import { registrationRole } from "../utils/eventRegistration.js";
import { isValidFacultyPhoto } from "../utils/facultyPhoto.js";

const router = express.Router();

// GET /api/events - Public
// Query filters: ?status=Upcoming|Ongoing|Completed & ?clubId=...
router.get("/", async (req, res) => {
  try {
    const { status, clubId } = req.query;
    const filter = {};

    if (status) {
      filter.status = status;
    }
    if (clubId) {
      filter.clubId = clubId;
    }

    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) }).catch(() => null);
    const userId = session?.user?.id || session?.user?._id;
    const events = await Event.find(filter).select("+registrationRoles")
      .populate("clubId", "name code logo departmentId")
      .populate("volunteers", "name email studentId phone department")
      .sort({ startDate: 1 })
      .lean();

    return res.json({ success: true, events: events.map(({ registrationRoles = [], ...event }) => ({ ...event, myRegistrationRole: userId ? (registrationRoles.find((entry) => String(entry.userId) === String(userId))?.role || (event.volunteers?.some((volunteer) => String(volunteer?._id || volunteer) === String(userId)) ? "Volunteer" : null)) : null })) });
  } catch (error) {
    console.error("Error fetching events:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch events." });
  }
});

router.get("/:eventId/history", requireRole(["Admin"]), async (req, res) => {
  try {
    const history = await EventChange.find({ eventId: req.params.eventId }).populate("actorId", "name").sort({ createdAt: -1 }).limit(50).lean();
    return res.json({ success: true, history });
  } catch { return res.status(400).json({ success: false, message: "Could not load event history." }); }
});

// GET /api/events/:eventId - Public
router.get("/:eventId", async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId)
      .populate("clubId", "name code logo departmentId description")
      .populate("volunteers", "name email studentId phone department")
      .lean();

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    return res.json({ success: true, event });
  } catch (error) {
    console.error("Error fetching event:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch event." });
  }
});

// POST /api/events - Admin or Member
router.post("/", requireRole(["Admin", "Member"]), async (req, res) => {
  try {
    const { title, description, clubId, banner, status, location, startDate, endDate, cancellationReason } =
      req.body;
    if (banner !== undefined && !isValidFacultyPhoto(banner)) return res.status(400).json({ success: false, message: "Use a valid JPEG, PNG or WebP banner up to 1 MB." });

    if (!title || !startDate) {
      return res.status(400).json({
        success: false,
        message: "Event title and startDate are required.",
      });
    }

    let validClubId = null;
    if (clubId) {
      const clubExists = await Club.findById(clubId);
      if (clubExists) {
        validClubId = clubExists._id;
      }
    }

    const event = new Event({
      title: title.trim(),
      description: description || "",
      clubId: validClubId,
      banner: banner || "",
      status: status || "Upcoming",
      location: location || "",
      cancellationReason: status === "Cancelled" ? (typeof cancellationReason === "string" ? cancellationReason.trim() : "") : "",
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : undefined,
      volunteers: [],
    });

    await event.save();
    if (validClubId) {
      await event.populate("clubId", "name code logo");
    }
    return res.status(201).json({ success: true, event });
  } catch (error) {
    console.error("Error creating event:", error);
    return res.status(500).json({ success: false, message: "Failed to create event." });
  }
});

// PATCH /api/events/:eventId - Admin or Member
router.patch("/:eventId", requireRole(["Admin", "Member"]), async (req, res) => {
  try {
    const { title, description, clubId, banner, status, location, startDate, endDate, cancellationReason } =
      req.body;
    if (banner !== undefined && !isValidFacultyPhoto(banner)) return res.status(400).json({ success: false, message: "Use a valid JPEG, PNG or WebP banner up to 1 MB." });
    const updates = {};

    if (title) updates.title = title.trim();
    if (description !== undefined) updates.description = description;
    if (clubId !== undefined) updates.clubId = clubId || null;
    if (banner !== undefined) updates.banner = banner;
    if (status) updates.status = status;
    if (cancellationReason !== undefined) {
      if (typeof cancellationReason !== "string" || cancellationReason.length > 500) return res.status(400).json({ success: false, message: "Invalid cancellation reason." });
      updates.cancellationReason = cancellationReason.trim();
    }
    if (status && status !== "Cancelled") updates.cancellationReason = "";
    if (location !== undefined) updates.location = location;
    if (startDate) updates.startDate = new Date(startDate);
    if (endDate !== undefined) updates.endDate = endDate ? new Date(endDate) : null;

    const before = await Event.findById(req.params.eventId).lean();
    const event = await Event.findByIdAndUpdate(req.params.eventId, updates, {
      returnDocument: "after",
      runValidators: true,
    }).populate("clubId", "name code logo");

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    try { await notifyEventChange(before, event); } catch (error) { console.error("Event notification failed:", error.message); }
    try { await recordEventChange(before, event, req.user.id || req.user._id); } catch (error) { console.error("Event history failed:", error.message); }

    return res.json({ success: true, event });
  } catch (error) {
    console.error("Error updating event:", error);
    return res.status(500).json({ success: false, message: "Failed to update event." });
  }
});

// DELETE /api/events/:eventId - Admin or Member
router.delete("/:eventId", requireRole(["Admin", "Member"]), async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    return res.json({ success: true, message: "Event deleted successfully." });
  } catch (error) {
    console.error("Error deleting event:", error);
    return res.status(500).json({ success: false, message: "Failed to delete event." });
  }
});

// POST /api/events/:eventId/volunteer - Authenticated Users (Student, Member, Admin)
// Register logged-in user as volunteer for the event
router.post(
  "/:eventId/volunteer",
  requireRole(["Student", "Member", "Admin", "Department"]),
  async (req, res) => {
    try {
      const event = await Event.findById(req.params.eventId);
      if (!event) {
        return res.status(404).json({ success: false, message: "Event not found." });
      }

      if (event.status === "Cancelled" || event.status === "Completed") return res.status(400).json({ success: false, message: "Registration is closed for this event." });

      const userId = req.user.id || req.user._id;

      const [user, club] = await Promise.all([User.findById(userId).select("role accountType department profileCompleted").lean(), event.clubId ? Club.findById(event.clubId).select("departmentId").lean() : null]);
      if (!user) return res.status(401).json({ success: false, message: "Account not found." });
      if (["Student", "Faculty"].includes(user.accountType) && !user.profileCompleted) return res.status(403).json({ success: false, message: "Complete your profile before joining an event." });
      const role = registrationRole(user, club?.departmentId);
      const updated = await Event.findOneAndUpdate({ _id: event._id, status: { $nin: ["Cancelled", "Completed"] }, volunteers: { $ne: userId } }, { $addToSet: { volunteers: userId }, $push: { registrationRoles: { userId, role } } }, { returnDocument: "after", runValidators: true });
      if (!updated) return res.status(409).json({ success: false, message: "Already registered or registration is closed." });

      return res.json({
        success: true,
        message: `Successfully registered as ${role}.`,
        role,
        volunteersCount: updated.volunteers.length,
      });
    } catch (error) {
      console.error("Error signing up as volunteer:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to register as volunteer.",
      });
    }
  }
);

router.delete("/:eventId/volunteer", requireRole(["Student", "Member", "Admin", "Department"]), async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });
    if (event.status !== "Upcoming" || event.startDate <= new Date()) return res.status(400).json({ success: false, message: "Registration can only be cancelled before an upcoming event starts." });
    const userId = req.user.id || req.user._id;
    const result = await Event.updateOne({ _id: event._id, volunteers: userId, status: "Upcoming", startDate: { $gt: new Date() } }, { $pull: { volunteers: userId, registrationRoles: { userId } } });
    if (!result.modifiedCount) return res.status(404).json({ success: false, message: "Active registration not found." });
    return res.json({ success: true, message: "Registration cancelled." });
  } catch { return res.status(500).json({ success: false, message: "Could not cancel registration." }); }
});

export default router;
