import express from "express";
import mongoose from "mongoose";
import { requireRole } from "../middleware/requireRole.js";
import { User } from "../models/User.js";
import { Department } from "../models/Department.js";
import { Club } from "../models/Club.js";
import { Event } from "../models/Event.js";
import { DepartmentMember } from "../models/DepartmentMember.js";
import { isValidFacultyPhoto } from "../utils/facultyPhoto.js";
import { ProfileChangeRequest } from "../models/ProfileChangeRequest.js";
import { Announcement } from "../models/Announcement.js";
import { notifyEventChange } from "../utils/eventNotifications.js";
import { recordEventChange } from "../utils/eventHistory.js";
import { UserNotification } from "../models/UserNotification.js";
import { lightweightMembers } from "../utils/memberDirectory.js";
import { announcementFeed } from "../utils/announcementAudience.js";

const router = express.Router();
router.use(requireRole(["Department"]));
router.use(async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id || req.user._id).select("department").lean();
    if (!user?.department || !mongoose.isValidObjectId(user.department)) return res.status(403).json({ success: false, message: "No valid department is assigned to this account." });
    req.departmentId = user.department;
    next();
  } catch { return res.status(500).json({ success: false, message: "Could not verify department access." }); }
});

router.get("/", async (req, res) => {
  try {
    const department = await Department.findById(req.departmentId).lean();
    if (!department) return res.status(404).json({ success: false, message: "Department not found." });
    const clubs = await Club.find({ departmentId: department._id }).select("+forumLogo").sort({ name: 1 }).lean();
    const events = await Event.find({ clubId: { $in: clubs.map((club) => club._id) } }).populate("clubId", "name code").sort({ startDate: 1 }).lean();
    return res.json({ success: true, department, clubs, events });
  } catch { return res.status(500).json({ success: false, message: "Could not load department workspace." }); }
});

router.patch("/profile", async (req, res) => {
  try {
    const { description, headOfDept } = req.body;
    if (typeof description !== "string" || typeof headOfDept !== "string" || description.length > 2000 || headOfDept.length > 150) return res.status(400).json({ success: false, message: "Please provide valid department details." });
    const department = await Department.findByIdAndUpdate(req.departmentId, { description: description.trim(), headOfDept: headOfDept.trim() }, { returnDocument: "after", runValidators: true });
    if (!department) return res.status(404).json({ success: false, message: "Department not found." });
    return res.json({ success: true, department });
  } catch { return res.status(500).json({ success: false, message: "Could not update department." }); }
});

router.get("/members", async (req, res) => {
  try {
    const { type, lightweight } = req.query;
    if (type && !["faculty", "forum"].includes(type)) return res.status(400).json({ success: false, message: "Invalid member type." });
    const members = lightweight === "1" ? await lightweightMembers(req.departmentId, type) : await DepartmentMember.find({ departmentId: req.departmentId, ...(type ? { type } : {}) }).populate("clubId", "name code").sort({ name: 1 }).lean();
    return res.json({ success: true, members });
  } catch { return res.status(500).json({ success: false, message: "Could not load member profiles." }); }
});

router.get("/reviews", async (req, res) => {
  try {
    const departmentIds = [String(req.departmentId), new mongoose.Types.ObjectId(req.departmentId)];
    const [faculty, profileRequests] = await Promise.all([
      User.find({ department: { $in: departmentIds }, accountType: "Faculty", profileCompleted: true, facultyVerification: { $ne: "approved" } }).select("name email emailVerified designation facultyVerification").sort({ name: 1 }).lean(),
      ProfileChangeRequest.find({ departmentId: req.departmentId, status: "pending" }).populate("userId", "name email studentId").populate("requestedDepartmentId", "name code").sort({ createdAt: 1 }).lean(),
    ]);
    return res.json({ success: true, faculty, profileRequests });
  } catch { return res.status(500).json({ success: false, message: "Could not load review requests." }); }
});

router.patch("/reviews/faculty/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !["approved", "rejected"].includes(req.body.status)) return res.status(400).json({ success: false, message: "Invalid review." });
    const departmentIds = [String(req.departmentId), new mongoose.Types.ObjectId(req.departmentId)];
    const user = await User.findOneAndUpdate({ _id: req.params.id, department: { $in: departmentIds }, accountType: "Faculty", profileCompleted: true, facultyVerification: { $ne: "approved" } }, { facultyVerification: req.body.status, facultyVerifiedAt: new Date(), facultyVerifiedBy: req.user.id || req.user._id }, { returnDocument: "after", runValidators: true }).select("name facultyVerification").lean();
    if (!user) return res.status(404).json({ success: false, message: "Faculty request not found in your department." });
    return res.json({ success: true, user });
  } catch { return res.status(500).json({ success: false, message: "Could not save the review." }); }
});

router.patch("/reviews/profile/:id", async (req, res) => {
  let session;
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !["approved", "rejected"].includes(req.body.status)) return res.status(400).json({ success: false, message: "Invalid review." });
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const review = await ProfileChangeRequest.findOne({ _id: req.params.id, departmentId: req.departmentId, status: "pending" }).session(session);
      if (!review) { const error = new Error("Pending request not found."); error.status = 404; throw error; }
      if (req.body.status === "approved") {
        const departmentIds = [String(req.departmentId), new mongoose.Types.ObjectId(req.departmentId)];
        const user = await User.findOneAndUpdate({ _id: review.userId, department: { $in: departmentIds }, accountType: "Student" }, { department: String(review.requestedDepartmentId), studentId: review.requestedStudentId }, { returnDocument: "after", runValidators: true, session });
        if (!user) { const error = new Error("Account or department changed; review the request again."); error.status = 409; throw error; }
      }
      review.status = req.body.status; review.reviewedBy = req.user.id || req.user._id; review.reviewedAt = new Date(); await review.save({ session });
    });
    return res.json({ success: true });
  } catch (error) { return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Could not save the review." }); }
  finally { if (session) await session.endSession(); }
});

router.get("/announcements", async (req, res) => {
  try { return res.json({ success: true, announcements: await Announcement.find(announcementFeed(req.departmentId)).sort({ createdAt: -1 }).limit(50).lean() }); }
  catch { return res.status(500).json({ success: false, message: "Could not load announcements." }); }
});
router.post("/announcements", async (req, res) => {
  try {
    const { title, body } = req.body;
    if (typeof title !== "string" || !title.trim() || title.length > 160 || typeof body !== "string" || !body.trim() || body.length > 3000) return res.status(400).json({ success: false, message: "Enter a valid title and announcement." });
    const announcement = await Announcement.create({ departmentId: req.departmentId, title: title.trim(), body: body.trim(), createdBy: req.user.id || req.user._id });
    try {
      const recipients = await User.find({ department: { $in: [String(req.departmentId), new mongoose.Types.ObjectId(req.departmentId)] }, accountType: { $in: ["Student", "Faculty"] }, profileCompleted: true }).select("_id").lean();
      if (recipients.length) await UserNotification.insertMany(recipients.map((user) => ({ userId: user._id, title: "Department announcement", message: announcement.title })));
    } catch (error) { console.error("Announcement notification failed:", error.message); }
    return res.status(201).json({ success: true, announcement });
  } catch { return res.status(500).json({ success: false, message: "Could not publish announcement." }); }
});

const validateMember = async (body, departmentId) => {
  const { type, name, designation, email = "", phone = "", photo = "", bio = "", profileUrl = "", batch = "", clubId, committeeRole = "", committeeYear = null, committeeEndYear = null } = body;
  if (!["faculty", "forum"].includes(type) || typeof name !== "string" || !name.trim() || name.length > 120 || typeof designation !== "string" || !designation.trim() || designation.length > 120 || [email, phone, photo, bio, profileUrl, batch].some((value) => typeof value !== "string") || email.length > 254 || phone.length > 40 || bio.length > 1000 || profileUrl.length > 2048 || batch.length > 80) return { error: "Please check the profile fields." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return { error: "Please enter a valid email address." };
  if (!isValidFacultyPhoto(photo)) return { error: "Use a valid photo URL or a JPEG, PNG or WebP image up to 1 MB." };
  if (profileUrl.trim()) { try { if (!["http:", "https:"].includes(new URL(profileUrl.trim()).protocol)) return { error: "Please enter a valid university profile URL." }; } catch { return { error: "Please enter a valid university profile URL." }; } }
  if (type === "forum" && (!mongoose.isValidObjectId(clubId) || !await Club.exists({ _id: clubId, departmentId }))) return { error: "Choose a forum belonging to your department." };
  if (type === "forum" && (!["", "VP", "GS", "OS", "other"].includes(committeeRole) || (committeeYear && (!Number.isInteger(Number(committeeYear)) || committeeYear < 1900 || committeeYear > 2100)) || (committeeEndYear && (!committeeYear || !Number.isInteger(Number(committeeEndYear)) || committeeEndYear < committeeYear || committeeEndYear > 2100)))) return { error: "Please check the committee role and term years." };
  return { data: { type, name: name.trim(), designation: designation.trim(), email: email.trim(), phone: phone.trim(), photo: photo.trim(), bio: bio.trim(), profileUrl: type === "faculty" ? profileUrl.trim() : "", batch: type === "forum" ? batch.trim() : "", clubId: type === "forum" ? clubId : null, committeeRole: type === "forum" ? committeeRole : "", committeeYear: type === "forum" && committeeYear ? Number(committeeYear) : null, committeeEndYear: type === "forum" && committeeEndYear ? Number(committeeEndYear) : null } };
};

router.put("/forums/:clubId/logo", async (req, res) => {
  try {
    const { logo } = req.body;
    if (!mongoose.isValidObjectId(req.params.clubId) || typeof logo !== "string" || !logo.startsWith("data:") || !isValidFacultyPhoto(logo)) return res.status(400).json({ success: false, message: "Choose a valid JPEG, PNG or WebP image up to 1 MB." });
    const club = await Club.findOneAndUpdate({ _id: req.params.clubId, departmentId: req.departmentId }, { forumLogo: logo }, { returnDocument: "after", runValidators: true }).select("name code +forumLogo");
    if (!club) return res.status(404).json({ success: false, message: "Forum not found in your department." });
    return res.json({ success: true, club });
  } catch { return res.status(500).json({ success: false, message: "Could not save the forum logo." }); }
});

router.post("/members", async (req, res) => {
  try {
    const { data, error } = await validateMember(req.body, req.departmentId);
    if (error) return res.status(400).json({ success: false, message: error });
    const member = await DepartmentMember.create({ ...data, departmentId: req.departmentId });
    return res.status(201).json({ success: true, member });
  } catch { return res.status(500).json({ success: false, message: "Could not create member profile." }); }
});

router.patch("/members/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid profile." });
    const existing = req.body.photo === undefined ? await DepartmentMember.findOne({ _id: req.params.id, departmentId: req.departmentId }).select("photo").lean() : null;
    if (req.body.photo === undefined && !existing) return res.status(404).json({ success: false, message: "Profile not found." });
    const { data, error } = await validateMember(existing ? { ...req.body, photo: existing.photo || "" } : req.body, req.departmentId);
    if (error) return res.status(400).json({ success: false, message: error });
    const member = await DepartmentMember.findOneAndUpdate({ _id: req.params.id, departmentId: req.departmentId }, data, { returnDocument: "after", runValidators: true });
    if (!member) return res.status(404).json({ success: false, message: "Profile not found." });
    return res.json({ success: true, member });
  } catch { return res.status(500).json({ success: false, message: "Could not update member profile." }); }
});

router.delete("/members/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid profile." });
    const member = await DepartmentMember.findOneAndDelete({ _id: req.params.id, departmentId: req.departmentId });
    if (!member) return res.status(404).json({ success: false, message: "Profile not found." });
    return res.json({ success: true });
  } catch { return res.status(500).json({ success: false, message: "Could not delete member profile." }); }
});

router.post("/events", async (req, res) => {
  try {
    const { title, clubId, startDate, endDate, location, description, status, cancellationReason = "" } = req.body;
    if (typeof cancellationReason !== "string" || cancellationReason.length > 500) return res.status(400).json({ success: false, message: "Invalid cancellation reason." });
    if (typeof title !== "string" || !title.trim() || title.length > 200 || !mongoose.isValidObjectId(clubId) || !startDate || Number.isNaN(Date.parse(startDate)) || (endDate && (Number.isNaN(Date.parse(endDate)) || new Date(endDate) < new Date(startDate))) || !["Upcoming", "Ongoing", "Completed", "Cancelled"].includes(status)) return res.status(400).json({ success: false, message: "Please check the event details and dates." });
    const club = await Club.findOne({ _id: clubId, departmentId: req.departmentId });
    if (!club) return res.status(403).json({ success: false, message: "Choose a club belonging to your department." });
    const event = await Event.create({ title: title.trim(), clubId, startDate, endDate: endDate || undefined, location: typeof location === "string" ? location.trim() : "", description: typeof description === "string" ? description.trim() : "", status, cancellationReason: status === "Cancelled" ? cancellationReason.trim() : "" });
    return res.status(201).json({ success: true, event });
  } catch { return res.status(500).json({ success: false, message: "Could not create event." }); }
});

router.patch("/events/:id/status", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !["Upcoming", "Ongoing", "Completed", "Cancelled"].includes(req.body.status)) return res.status(400).json({ success: false, message: "Invalid event or status." });
    const clubs = await Club.find({ departmentId: req.departmentId }).select("_id").lean();
    const filter = { _id: req.params.id, clubId: { $in: clubs.map((club) => club._id) } };
    const before = await Event.findOne(filter).lean();
    const reason = typeof req.body.cancellationReason === "string" ? req.body.cancellationReason.trim() : "";
    if (reason.length > 500) return res.status(400).json({ success: false, message: "Cancellation reason is too long." });
    const event = await Event.findOneAndUpdate(filter, { status: req.body.status, cancellationReason: req.body.status === "Cancelled" ? reason : "" }, { returnDocument: "after", runValidators: true });
    if (!event) return res.status(404).json({ success: false, message: "Event not found in your department." });
    try { await notifyEventChange(before, event); } catch (error) { console.error("Event notification failed:", error.message); }
    try { await recordEventChange(before, event, req.user.id || req.user._id); } catch (error) { console.error("Event history failed:", error.message); }
    return res.json({ success: true, event });
  } catch { return res.status(500).json({ success: false, message: "Could not update event." }); }
});

router.patch("/events/:id", async (req, res) => {
  try {
    const { title, clubId, startDate, endDate, location = "", description = "", status, cancellationReason = "" } = req.body;
    if (typeof cancellationReason !== "string" || cancellationReason.length > 500) return res.status(400).json({ success: false, message: "Invalid cancellation reason." });
    if (!mongoose.isValidObjectId(req.params.id) || typeof title !== "string" || !title.trim() || title.length > 200 || !mongoose.isValidObjectId(clubId) || !startDate || Number.isNaN(Date.parse(startDate)) || (endDate && (Number.isNaN(Date.parse(endDate)) || new Date(endDate) < new Date(startDate))) || typeof location !== "string" || location.length > 500 || typeof description !== "string" || description.length > 5000 || !["Upcoming", "Ongoing", "Completed", "Cancelled"].includes(status)) return res.status(400).json({ success: false, message: "Please check the event details and dates." });
    const clubs = await Club.find({ departmentId: req.departmentId }).select("_id").lean();
    const ids = clubs.map((club) => club._id);
    if (!ids.some((id) => String(id) === clubId)) return res.status(403).json({ success: false, message: "Choose a club belonging to your department." });
    const filter = { _id: req.params.id, clubId: { $in: ids } };
    const before = await Event.findOne(filter).lean();
    const event = await Event.findOneAndUpdate(filter, { title: title.trim(), clubId, startDate, endDate: endDate || null, location: location.trim(), description: description.trim(), status, cancellationReason: status === "Cancelled" ? cancellationReason.trim() : "" }, { returnDocument: "after", runValidators: true });
    if (!event) return res.status(404).json({ success: false, message: "Event not found in your department." });
    try { await notifyEventChange(before, event); } catch (error) { console.error("Event notification failed:", error.message); }
    try { await recordEventChange(before, event, req.user.id || req.user._id); } catch (error) { console.error("Event history failed:", error.message); }
    return res.json({ success: true, event });
  } catch { return res.status(500).json({ success: false, message: "Could not update event." }); }
});

export default router;
