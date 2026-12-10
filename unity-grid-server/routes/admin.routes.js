import express from "express";
import { User } from "../models/User.js";
import { Department } from "../models/Department.js";
import { Club } from "../models/Club.js";
import { Event } from "../models/Event.js";
import { Conversation } from "../models/Conversation.js";
import { ProfileChangeRequest } from "../models/ProfileChangeRequest.js";
import { SystemSetting } from "../models/SystemSetting.js";
import { AccountAudit } from "../models/AccountAudit.js";
import mongoose from "mongoose";
import { DepartmentMember } from "../models/DepartmentMember.js";
import { Announcement } from "../models/Announcement.js";
import { UserNotification } from "../models/UserNotification.js";
import { AuditLog } from "../models/AuditLog.js";
import { announcementRecipients } from "../utils/announcementAudience.js";
import { requireRole } from "../middleware/requireRole.js";
import { auth } from "../config/betterAuth.js";

const router = express.Router();

// All routes in this file require Admin role
router.use(requireRole(["Admin"]));

router.get("/announcements", async (_req, res) => {
  try { const announcements = await Announcement.find().populate("departmentId", "name code").populate("createdBy", "name role").sort({ createdAt: -1 }).limit(100).lean(); return res.json({ success: true, announcements }); }
  catch { return res.status(500).json({ success: false, message: "Could not load announcements." }); }
});

router.post("/announcements", async (req, res) => {
  try {
    const { title, body, departmentId = null, priority = "normal" } = req.body;
    if (typeof title !== "string" || !title.trim() || title.length > 160 || typeof body !== "string" || !body.trim() || body.length > 3000 || !["normal", "urgent"].includes(priority)) return res.status(400).json({ success: false, message: "Enter a valid title, message and priority." });
    if (departmentId && (!mongoose.isValidObjectId(departmentId) || !await Department.exists({ _id: departmentId }))) return res.status(400).json({ success: false, message: "Select a valid department." });
    const announcement = await Announcement.create({ title: title.trim(), body: body.trim(), priority, departmentId: departmentId || null, createdBy: req.user.id || req.user._id });
    let notified = 0, notificationWarning = false;
    try {
      const filter = announcementRecipients(departmentId);
      const recipients = await User.find(filter).select("_id").lean();
      if (recipients.length) await UserNotification.insertMany(recipients.map(user => ({ userId: user._id, title: priority === "urgent" ? "Urgent announcement" : "Campus announcement", message: announcement.title })));
      notified = recipients.length;
    } catch (error) { notificationWarning = true; console.error("Announcement notifications failed:", error.message); }
    return res.status(201).json({ success: true, announcement, notified, notificationWarning });
  } catch (error) { console.error("Announcement failed:", error); return res.status(500).json({ success: false, message: "Could not publish announcement." }); }
});

router.delete("/announcements/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid announcement ID." });
    const deleted = await Announcement.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Announcement not found." });
    return res.json({ success: true, message: "Announcement deleted." });
  } catch (error) { console.error("Delete announcement failed:", error); return res.status(500).json({ success: false, message: "Could not delete announcement." }); }
});

router.get("/audit-log", async (req, res) => {
  try {
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const filter = {};
    if (["POST", "PATCH", "PUT", "DELETE"].includes(req.query.method)) filter.method = req.query.method;
    const [items, total] = await Promise.all([AuditLog.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 25).limit(25).lean(), AuditLog.countDocuments(filter)]);
    return res.json({ success: true, items, total, page, pageSize: 25 });
  } catch { return res.status(500).json({ success: false, message: "Could not load audit log." }); }
});

router.get("/clubs/:id/committee", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid club." });
    const members = await DepartmentMember.find({ type: "forum", clubId: req.params.id }).select("name designation committeeRole committeeYear committeeEndYear").sort({ name: 1 }).lean();
    return res.json({ success: true, members });
  } catch { return res.status(500).json({ success: false, message: "Could not load committee." }); }
});

router.get("/department-summary", async (_req, res) => {
  try {
    const [departments, users, profiles] = await Promise.all([
      Department.find().select("_id").lean(),
      User.find({ department: { $exists: true, $ne: null } }).select("department role accountType suspended").lean(),
      DepartmentMember.aggregate([{ $group: { _id: { department: "$departmentId", type: "$type" }, count: { $sum: 1 } } }]),
    ]);
    const summary = Object.fromEntries(departments.map((d) => [String(d._id), { students: 0, facultyAccounts: 0, facultyProfiles: 0, departmentAccounts: 0, activeDepartmentAccounts: 0, suspendedDepartmentAccounts: 0 }]));
    for (const user of users) {
      const item = summary[String(user.department)];
      if (!item) continue;
      if (user.role === "Department") { item.departmentAccounts++; item[user.suspended ? "suspendedDepartmentAccounts" : "activeDepartmentAccounts"]++; }
      else if (user.accountType === "Faculty") item.facultyAccounts++;
      else if (user.accountType === "Student") item.students++;
    }
    for (const entry of profiles) if (entry._id.type === "faculty" && summary[String(entry._id.department)]) summary[String(entry._id.department)].facultyProfiles = entry.count;
    return res.json({ success: true, summary });
  } catch (error) { console.error("Department summary failed:", error); return res.status(500).json({ success: false, message: "Could not load department summary." }); }
});

router.post("/department-accounts", async (req, res) => {
  try {
    const { departmentId, email, password } = req.body;
    if (!departmentId || !email || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ success: false, message: "Department, email and a password of at least 8 characters are required." });
    }
    const department = await Department.findById(departmentId);
    if (!department) return res.status(404).json({ success: false, message: "Department not found." });
    const result = await auth.api.signUpEmail({ body: { name: department.name, email: email.trim(), password } });
    const user = await User.findByIdAndUpdate(result.user.id, { role: "Department", department: String(department._id) }, { returnDocument: "after", runValidators: true });
    if (!user) throw new Error("Created account could not be assigned to a department.");
    return res.status(201).json({ success: true, departmentId: String(department._id), message: "Department account created." });
  } catch (error) {
    console.error("Department account creation failed:", error);
    return res.status(400).json({ success: false, message: "Could not create account. Check the email and try again." });
  }
});

// Overview data is restricted to administrators and reports only recorded activity.
router.get("/overview", async (req, res) => {
  try {
    const [setting, pendingFaculty, pendingProfileChanges, pendingSupport, urgentSupport,
      departmentAccounts, recentUsers, upcomingEvents, cancelledEvents] = await Promise.all([
      SystemSetting.findOne().select("isCrisisModeActive").lean(),
      User.countDocuments({ accountType: "Faculty", profileCompleted: true, facultyVerification: { $in: ["pending", null] } }),
      ProfileChangeRequest.countDocuments({ status: "pending" }),
      Conversation.countDocuments({ status: "Pending" }),
      Conversation.countDocuments({ status: { $in: ["Pending", "Active"] }, urgency: { $in: ["High", "Critical"] } }),
      User.countDocuments({ role: "Department" }),
      User.find({}).select("name accountType role createdAt").sort({ createdAt: -1 }).limit(5).lean(),
      Event.find({ status: "Upcoming", startDate: { $gte: new Date() } }).select("title startDate").sort({ startDate: 1 }).limit(4).lean(),
      Event.find({ status: "Cancelled" }).select("title updatedAt").sort({ updatedAt: -1 }).limit(4).lean(),
    ]);
    return res.json({ success: true, overview: { mode: setting ? (setting.isCrisisModeActive ? "crisis" : "normal") : "not_configured", pendingFaculty, pendingProfileChanges, pendingSupport, urgentSupport, departmentAccounts, recentUsers, upcomingEvents, cancelledEvents } });
  } catch (error) {
    console.error("Error fetching admin overview:", error);
    return res.status(500).json({ success: false, message: "Failed to load overview." });
  }
});

// GET /api/admin/stats - Quick stats overview
router.get("/stats", async (req, res) => {
  try {
    const [departmentsCount, clubsCount, eventsCount, usersCount] = await Promise.all([
      Department.countDocuments(),
      Club.countDocuments(),
      Event.countDocuments(),
      User.countDocuments(),
    ]);

    return res.json({
      success: true,
      stats: {
        departmentsCount,
        clubsCount,
        eventsCount,
        usersCount,
      },
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch stats." });
  }
});

// GET /api/admin/users - List platform users
router.get("/users", async (req, res) => {
  try {
    const users = await User.find()
      .select("name email role accountType department studentId emailVerified facultyVerification suspended createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const departments = await Department.find().select("name code").lean();
    const departmentMap = new Map(departments.map((department) => [String(department._id), department]));
    return res.json({ success: true, users: users.map((user) => ({ ...user, department: departmentMap.get(String(user.department)) || null })) });
  } catch (error) {
    console.error("Error fetching users:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch users." });
  }
});

// PATCH /api/admin/users/:userId/role - Modify user role (Admin, Member, Student)
router.patch("/users/:userId/role", async (req, res) => {
  try {
    const { role } = req.body;
    const validRoles = ["Member", "Student"];

    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${validRoles.join(", ")}`,
      });
    }

    if (!mongoose.isValidObjectId(req.params.userId)) return res.status(400).json({ success: false, message: "Invalid user." });
    const existing = await User.findById(req.params.userId);
    if (!existing) return res.status(404).json({ success: false, message: "User not found." });
    if (["Admin", "Department"].includes(existing.role) || String(existing._id) === String(req.user.id || req.user._id)) return res.status(403).json({ success: false, message: "Administrative and department accounts cannot be changed here." });
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { role } },
      { returnDocument: "after" }
    ).select("name email role");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    await AccountAudit.create({ actorId: req.user.id || req.user._id, targetId: existing._id, action: "role_changed", from: existing.role, to: role });
    return res.json({ success: true, user });
  } catch (error) {
    console.error("Error updating user role:", error);
    return res.status(500).json({ success: false, message: "Failed to update role." });
  }
});

router.patch("/users/:userId/status", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId) || typeof req.body.suspended !== "boolean") return res.status(400).json({ success: false, message: "Invalid account or status." });
    const target = await User.findById(req.params.userId);
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "Admin" || String(target._id) === String(req.user.id || req.user._id)) return res.status(403).json({ success: false, message: "Admin accounts cannot be suspended here." });
    const previous = target.suspended === true;
    target.suspended = req.body.suspended;
    await target.save();
    if (target.suspended) { const context = await auth.$context; await context.internalAdapter.deleteUserSessions(String(target._id)); }
    await AccountAudit.create({ actorId: req.user.id || req.user._id, targetId: target._id, action: "status_changed", from: previous ? "suspended" : "active", to: target.suspended ? "suspended" : "active" });
    return res.json({ success: true });
  } catch (error) { console.error("Account status update failed:", error); return res.status(500).json({ success: false, message: "Could not update account status." }); }
});

router.post("/users/:userId/reset-password", async (req, res) => {
  try {
    const password = req.body.password;
    if (!mongoose.isValidObjectId(req.params.userId) || typeof password !== "string" || password.length < 12 || password.length > 128) return res.status(400).json({ success: false, message: "Enter a password between 12 and 128 characters." });
    const target = await User.findById(req.params.userId);
    if (!target || target.role !== "Department") return res.status(404).json({ success: false, message: "Department account not found." });
    const context = await auth.$context;
    const id = String(target._id);
    if (!await context.internalAdapter.findCredentialAccount(id)) return res.status(400).json({ success: false, message: "This account has no password login." });
    await context.internalAdapter.updatePassword(id, await context.password.hash(password));
    await context.internalAdapter.deleteUserSessions(id);
    await AccountAudit.create({ actorId: req.user.id || req.user._id, targetId: target._id, action: "password_reset" });
    return res.json({ success: true });
  } catch (error) { console.error("Department password reset failed:", error); return res.status(500).json({ success: false, message: "Could not reset password." }); }
});

router.get("/users/:userId/history", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) return res.status(400).json({ success: false, message: "Invalid account." });
    const history = await AccountAudit.find({ targetId: req.params.userId }).populate("actorId", "name").sort({ createdAt: -1 }).limit(30).lean();
    return res.json({ success: true, history });
  } catch { return res.status(500).json({ success: false, message: "Could not load account history." }); }
});

router.delete("/users/:userId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) return res.status(400).json({ success: false, message: "Invalid account." });
    const target = await User.findById(req.params.userId);
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "Admin" || String(target._id) === String(req.user.id || req.user._id)) return res.status(403).json({ success: false, message: "Admin accounts cannot be deleted here." });
    const targetId = String(target._id);
    try {
      const context = await auth.$context;
      await context.internalAdapter.deleteUserSessions(targetId);
      if (typeof context.internalAdapter.deleteAccounts === "function") await context.internalAdapter.deleteAccounts(targetId);
    } catch (authError) { console.error("Auth cleanup warning during user delete:", authError.message); }
    await Promise.all([
      UserNotification.deleteMany({ userId: target._id }),
      ProfileChangeRequest.deleteMany({ userId: target._id }),
      User.findByIdAndDelete(target._id),
    ]);
    return res.json({ success: true, message: "Account deleted." });
  } catch (error) { console.error("Account delete failed:", error); return res.status(500).json({ success: false, message: "Could not delete account." }); }
});

router.get("/settings", async (_req, res) => {
  try {
    let setting = await SystemSetting.findOne().populate("updatedBy", "name email").lean();
    if (!setting) {
      setting = {
        isCrisisModeActive: false,
        crisisTitle: "Sylhet Regional Flood Relief Operation",
        emergencyHotline: "01792345238",
        reliefCampLocation: "Metropolitan University Student Center, Sylhet",
        allowRegistrations: true,
        updatedBy: null,
        updatedAt: null,
      };
    }
    return res.json({ success: true, setting });
  } catch {
    return res.status(500).json({ success: false, message: "Could not load system settings." });
  }
});

router.patch("/settings", async (req, res) => {
  try {
    const { isCrisisModeActive, crisisTitle, emergencyHotline, reliefCampLocation, allowRegistrations } = req.body;
    const update = { updatedBy: req.user.id || req.user._id };
    if (typeof isCrisisModeActive === "boolean") update.isCrisisModeActive = isCrisisModeActive;
    if (typeof allowRegistrations === "boolean") update.allowRegistrations = allowRegistrations;
    if (typeof crisisTitle === "string") {
      if (!crisisTitle.trim() || crisisTitle.trim().length > 160) return res.status(400).json({ success: false, message: "Enter a valid crisis title (1-160 characters)." });
      update.crisisTitle = crisisTitle.trim();
    }
    if (typeof emergencyHotline === "string") {
      if (!emergencyHotline.trim() || emergencyHotline.trim().length > 40) return res.status(400).json({ success: false, message: "Enter a valid emergency hotline." });
      update.emergencyHotline = emergencyHotline.trim();
    }
    if (typeof reliefCampLocation === "string") {
      if (!reliefCampLocation.trim() || reliefCampLocation.trim().length > 200) return res.status(400).json({ success: false, message: "Enter a valid relief camp location." });
      update.reliefCampLocation = reliefCampLocation.trim();
    }
    const setting = await SystemSetting.findOneAndUpdate(
      {},
      { $set: update },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    ).populate("updatedBy", "name email").lean();
    return res.json({ success: true, setting });
  } catch (error) {
    console.error("Settings update failed:", error);
    return res.status(500).json({ success: false, message: "Could not save system settings." });
  }
});

export default router;

