import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import "dotenv/config";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { connectDB } from "./config/db.js";
import { auth } from "./config/betterAuth.js";
import { requireAuth } from "./middleware/requireRole.js";
import { User } from "./models/User.js";
import departmentRoutes from "./routes/department.routes.js";
import clubRoutes from "./routes/club.routes.js";
import eventRoutes from "./routes/event.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import bloodRoutes from "./routes/blood.routes.js";
import crisisRoutes from "./routes/crisis.routes.js";
import ledgerRoutes from "./routes/ledger.routes.js";
import departmentWorkspaceRoutes from "./routes/departmentWorkspace.routes.js";
import messageRoutes from "./routes/message.routes.js";
import { SystemSetting } from "./models/SystemSetting.js";
import { Department } from "./models/Department.js";
import { Club } from "./models/Club.js";
import { Event } from "./models/Event.js";
import { DepartmentMember } from "./models/DepartmentMember.js";
import { isValidFacultyPhoto } from "./utils/facultyPhoto.js";
import { ProfileChangeRequest } from "./models/ProfileChangeRequest.js";
import { Announcement } from "./models/Announcement.js";
import { Conversation } from "./models/Conversation.js";
import { UserNotification } from "./models/UserNotification.js";
import { lightweightMembers } from "./utils/memberDirectory.js";
import mongoose from "mongoose";
import { auditMutations } from "./middleware/auditMutations.js";
import { announcementFeed } from "./utils/announcementAudience.js";

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;
const CLIENT_URL = (process.env.CLIENT_URL || "http://localhost:5173").trim().replace(/\/$/, "");

// Create HTTP server & Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    credentials: true,
  },
});

// Attach Socket.io instance to all requests
app.use((req, res, next) => {
  req.io = io;
  next();
});

// CORS Setup (Frontend origin + credentials true)
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

// Better Auth Route (MUST be before express.json)
app.all("/api/auth{/*splat}", toNodeHandler(auth));

// JSON Body Parser
// Faculty photos are limited to 1 MiB before base64 encoding.
app.use("/api/department-workspace/members", express.json({ limit: "1500kb" }));
app.use("/api/department-workspace/forums", express.json({ limit: "1500kb" }));
app.use("/api/student/profile", express.json({ limit: "1500kb" }));
app.use("/api/faculty/profile", express.json({ limit: "1500kb" }));
app.use("/api/clubs", express.json({ limit: "1500kb" }));
app.use("/api/events", express.json({ limit: "1500kb" }));
app.use("/api/ledger/expenses", express.json({ limit: "1500kb" }));
app.use(express.json());

// Mount API Routes
app.use("/api", auditMutations);
app.use("/api/departments", departmentRoutes);
app.use("/api/clubs", clubRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/blood", bloodRoutes);
app.use("/api/crisis", crisisRoutes);
app.use("/api/ledger", ledgerRoutes);
app.use("/api/department-workspace", departmentWorkspaceRoutes);
app.use("/api/messages", messageRoutes);

// Public 1-Click Demo Login for Admin, Student, Faculty & Department
const DEMO_ROLE_CONFIG = {
  Admin: {
    email: process.env.DEMO_ADMIN_EMAIL || "demo-admin@unitygrid.app",
    password: process.env.DEMO_ADMIN_PASSWORD || "DemoAdmin#2026!",
    name: "Demo Admin",
    role: "Admin",
    redirectTo: "/dashboard/admin",
  },
  Student: {
    email: process.env.DEMO_STUDENT_EMAIL || "demo-student@unitygrid.app",
    password: process.env.DEMO_STUDENT_PASSWORD || "DemoStudent#2026!",
    name: "Demo Student",
    role: "Student",
    accountType: "Student",
    studentId: "MU-DEMO-2026",
    bloodGroup: "O+",
    redirectTo: "/dashboard/student",
  },
  Faculty: {
    email: process.env.DEMO_FACULTY_EMAIL || "demo-faculty@unitygrid.app",
    password: process.env.DEMO_FACULTY_PASSWORD || "DemoFaculty#2026!",
    name: "Demo Faculty",
    role: "Student",
    accountType: "Faculty",
    designation: "Lecturer",
    bloodGroup: "A+",
    redirectTo: "/dashboard/faculty",
  },
  Department: {
    email: process.env.DEMO_DEPARTMENT_EMAIL || "demo-department@unitygrid.app",
    password: process.env.DEMO_DEPARTMENT_PASSWORD || "DemoDept#2026!",
    name: "Demo Department",
    role: "Department",
    redirectTo: "/dashboard/department",
  },
};

const handleDemoRoleLogin = async (req, res, requestedRole) => {
  try {
    const config = DEMO_ROLE_CONFIG[requestedRole];
    if (!config) {
      return res.status(400).json({
        success: false,
        message: "Invalid demo role. Choose Admin, Student, Faculty, or Department.",
      });
    }

    let existingUser = await User.findOne({ email: config.email });
    if (!existingUser) {
      await auth.api.signUpEmail({
        body: {
          name: config.name,
          email: config.email,
          password: config.password,
        },
      });
      existingUser = await User.findOne({ email: config.email });
    }

    if (existingUser) {
      const needsDept = ["Student", "Faculty", "Department"].includes(requestedRole);
      let defaultDeptId = existingUser.department || null;
      if (needsDept && !defaultDeptId) {
        const firstDept = await Department.findOne().sort({ createdAt: 1 }).lean();
        if (firstDept?._id) defaultDeptId = firstDept._id;
      }

      existingUser.role = config.role;
      existingUser.profileCompleted = true;
      existingUser.emailVerified = true;
      if (config.accountType) existingUser.accountType = config.accountType;
      if (config.studentId && !existingUser.studentId) existingUser.studentId = config.studentId;
      if (config.designation && !existingUser.designation) existingUser.designation = config.designation;
      if (config.bloodGroup && !existingUser.bloodGroup) existingUser.bloodGroup = config.bloodGroup;
      if (needsDept && defaultDeptId) existingUser.department = defaultDeptId;
      await existingUser.save();
    }

    const authRes = await auth.api.signInEmail({
      body: {
        email: config.email,
        password: config.password,
      },
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });

    if (!authRes.ok) {
      const errBody = await authRes.json().catch(() => ({}));
      return res.status(401).json({
        success: false,
        message: errBody.message || `Demo ${requestedRole} sign-in failed.`,
      });
    }

    const setCookies =
      typeof authRes.headers.getSetCookie === "function"
        ? authRes.headers.getSetCookie()
        : authRes.headers.get("set-cookie")
        ? [authRes.headers.get("set-cookie")]
        : [];

    if (setCookies.length > 0) {
      res.setHeader("Set-Cookie", setCookies);
    }

    const data = await authRes.json().catch(() => ({}));
    return res.json({
      success: true,
      redirectTo: config.redirectTo,
      user: data?.user || { email: config.email, name: config.name, role: config.role },
    });
  } catch (error) {
    console.error(`Demo ${requestedRole} login error:`, error);
    return res.status(500).json({
      success: false,
      message: `Could not complete demo ${requestedRole} login.`,
    });
  }
};

app.post("/api/demo-login", (req, res) => handleDemoRoleLogin(req, res, req.body?.role || "Student"));
app.post("/api/demo-admin-login", (req, res) => handleDemoRoleLogin(req, res, "Admin"));

// Public System Mode endpoint
app.get("/api/system/mode", async (req, res) => {
  try {
    let setting = await SystemSetting.findOne().lean();
    if (!setting) {
      setting = {
        isCrisisModeActive: false,
        crisisTitle: "Sylhet Regional Flood Relief Operation",
        emergencyHotline: "01792345238",
        reliefCampLocation: "Metropolitan University Student Center, Sylhet",
      };
    }
    return res.json({ success: true, setting });
  } catch (error) {
    return res.json({
      success: true,
      setting: { isCrisisModeActive: false, emergencyHotline: "01792345238" },
    });
  }
});

// Health Check & Test Routes
app.get("/", (req, res) => {
  res.json({ success: true, message: "UnityGrid Server is Running!" });
});

app.get("/api/me", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const dbUser = await User.findById(userId).lean();
    if (!dbUser) return res.status(404).json({ success: false, message: "Account not found." });
    return res.json({
      success: true,
      user: {
        ...req.user,
        role: dbUser?.role || req.user.role || "Student",
        name: dbUser?.name || req.user.name,
        image: dbUser?.image || null,
        department: dbUser?.department || null,
        accountType: dbUser?.accountType || null,
        profileCompleted: dbUser?.profileCompleted === true,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Could not verify your account." });
  }
});

app.get("/api/auth-options", (_req, res) => res.json({ google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) }));

app.get("/api/my-dashboard", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id || req.user._id).select("name email image role accountType profileCompleted department studentId designation forumRole bloodGroup facultyVerification universityProfileUrl").lean();
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    if (["Admin", "Department"].includes(user.role) || !["Student", "Faculty"].includes(user.accountType) || !user.profileCompleted) return res.status(403).json({ success: false, message: "A completed student or faculty profile is required." });
    const department = mongoose.isValidObjectId(user.department) ? await Department.findById(user.department).select("name code").lean() : null;
    const clubs = department ? await Club.find({ departmentId: department._id }).select("_id name code").lean() : [];
    const clubIds = clubs.map((club) => club._id);
    const [upcoming, registeredCount, registeredEvents, announcements, unreadMessages, profileRequest, eventNotifications] = await Promise.all([
      Event.find({ clubId: { $in: clubIds }, status: "Upcoming", startDate: { $gte: new Date() } }).select("title startDate location clubId").populate("clubId", "name").sort({ startDate: 1 }).limit(4).lean(),
      Event.countDocuments({ volunteers: user._id }),
      Event.find({ volunteers: user._id }).select("title startDate location status clubId +registrationRoles").populate("clubId", "name").sort({ startDate: -1 }).lean(),
      Announcement.find(announcementFeed(department?._id)).select("title body priority departmentId createdAt").sort({ createdAt: -1 }).limit(10).lean(),
      Conversation.countDocuments({ requesterId: { $in: [user._id, String(user._id)] }, unreadCountUser: { $gt: 0 } }),
      user.accountType === "Student" ? ProfileChangeRequest.findOne({ userId: user._id }).select("status createdAt reviewedAt").sort({ createdAt: -1 }).lean() : null,
      UserNotification.find({ userId: user._id, readAt: null }).select("title message createdAt").sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    const registrations = registeredEvents.map(({ registrationRoles = [], ...event }) => ({ ...event, myRegistrationRole: registrationRoles.find((entry) => String(entry.userId) === String(user._id))?.role || "Volunteer" }));
    return res.json({ success: true, profile: { name: user.name, email: user.email, image: user.image, accountType: user.accountType, studentId: user.studentId, designation: user.designation, forumRole: user.forumRole, bloodGroup: user.bloodGroup, facultyVerification: user.facultyVerification || "pending", universityProfileUrl: user.universityProfileUrl || "", department }, upcoming, registeredEvents: registrations, announcements, unreadMessages, profileRequest, eventNotifications, clubCount: clubs.length, registeredCount });
  } catch { return res.status(500).json({ success: false, message: "Could not load your dashboard. Please try again." }); }
});

app.patch("/api/me/notifications/:id/read", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid notification." });
    const notification = await UserNotification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id || req.user._id }, { readAt: new Date() }, { returnDocument: "after" });
    if (!notification) return res.status(404).json({ success: false, message: "Notification not found." });
    return res.json({ success: true });
  } catch { return res.status(500).json({ success: false, message: "Could not update notification." }); }
});

app.get("/api/me/updates", requireAuth, async (req, res) => {
  try {
    const id = req.user.id || req.user._id;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid account." });
    const objectId = new mongoose.Types.ObjectId(id);
    const user = await User.findById(objectId).select("department").lean();
    const [unreadMessages, eventNotifications, announcements] = await Promise.all([
      Conversation.countDocuments({ requesterId: { $in: [objectId, String(id)] }, unreadCountUser: { $gt: 0 } }),
      UserNotification.find({ userId: objectId, readAt: null }).select("title message createdAt").sort({ createdAt: -1 }).limit(20).lean(),
      Announcement.find(announcementFeed(mongoose.isValidObjectId(user?.department) ? user.department : null)).select("title body priority departmentId createdAt").sort({ createdAt: -1 }).limit(10).lean(),
    ]);
    return res.json({ success: true, unreadMessages, eventNotifications, announcements });
  } catch { return res.status(500).json({ success: false, message: "Could not load updates." }); }
});

// Completed student and faculty profiles can read their assigned department directory.
app.get("/api/student/department-members", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id || req.user._id).select("accountType profileCompleted department role").lean();
    if (!user || !["Student", "Faculty"].includes(user.accountType) || !user.profileCompleted || ["Admin", "Department"].includes(user.role) || !mongoose.isValidObjectId(user.department)) return res.status(403).json({ success: false, message: "A completed student or faculty profile is required." });
    const department = await Department.findById(user.department).select("name code").lean();
    if (!department) return res.status(404).json({ success: false, message: "Your department was not found." });
    const type = req.query.type;
    if (type && !["faculty", "forum"].includes(type)) return res.status(400).json({ success: false, message: "Invalid member type." });
    const requestedType = user.accountType === "Faculty" ? (type || "faculty") : type;
    const members = req.query.lightweight === "1" ? await lightweightMembers(department._id, requestedType, true) : await DepartmentMember.find({ departmentId: department._id, ...(requestedType ? { type: requestedType } : {}) }).select("type name designation batch photo profileUrl clubId committeeRole committeeYear committeeEndYear updatedAt").populate({ path: "clubId", select: "name code", match: { departmentId: department._id } }).sort({ name: 1 }).lean();
    return res.json({ success: true, department, members });
  } catch { return res.status(500).json({ success: false, message: "Could not load the department directory." }); }
});

app.get("/api/member-photos/:id", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
    const user = await User.findById(req.user.id || req.user._id).select("role accountType profileCompleted department").lean();
    if (!user || !mongoose.isValidObjectId(user.department)) return res.sendStatus(403);
    const isDepartment = user.role === "Department";
    if (!isDepartment && (!user.profileCompleted || !["Student", "Faculty"].includes(user.accountType) || ["Admin", "Department"].includes(user.role))) return res.sendStatus(403);
    const member = await DepartmentMember.findOne({ _id: req.params.id, departmentId: user.department }).select("photo").lean();
    if (member?.photo && !member.photo.startsWith("data:")) {
      try { const url = new URL(member.photo); if (["http:", "https:"].includes(url.protocol)) return res.redirect(302, url.href); } catch { /* Invalid legacy photo URL. */ }
    }
    const match = member?.photo?.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return res.sendStatus(404);
    res.set("Cache-Control", "private, max-age=3600");
    return res.type(match[1]).send(Buffer.from(match[2], "base64"));
  } catch { return res.sendStatus(500); }
});

app.patch("/api/student/profile", requireAuth, async (req, res) => {
  try {
    const { name, studentId, forumRole = "", bloodGroup, image } = req.body;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120 || typeof studentId !== "string" || !studentId.trim() || studentId.trim().length > 80 || typeof forumRole !== "string" || forumRole.trim().length > 120 || !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(bloodGroup) || (image !== undefined && (typeof image !== "string" || (image !== "" && (!image.startsWith("data:") || !isValidFacultyPhoto(image)))))) return res.status(400).json({ success: false, message: "Check your name, student ID, blood group and photo." });
    const existing = await User.findById(req.user.id || req.user._id).select("studentId").lean();
    if (existing?.studentId !== studentId.trim()) return res.status(400).json({ success: false, message: "Student ID changes require department approval. Submit a profile change request." });
    const changes = { name: name.trim(), forumRole: forumRole.trim(), bloodGroup };
    if (image !== undefined) changes.image = image || null;
    const user = await User.findOneAndUpdate({ _id: req.user.id || req.user._id, accountType: "Student", profileCompleted: true, role: { $nin: ["Admin", "Department"] } }, { $set: changes }, { returnDocument: "after", runValidators: true }).select("name image studentId forumRole bloodGroup").lean();
    if (!user) return res.status(403).json({ success: false, message: "A completed student account is required." });
    return res.json({ success: true, profile: user });
  } catch { return res.status(500).json({ success: false, message: "Could not update your profile. Please try again." }); }
});

app.patch("/api/faculty/profile", requireAuth, async (req, res) => {
  try {
    const { name, designation, bloodGroup, image, universityProfileUrl = "" } = req.body;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120 || typeof designation !== "string" || !designation.trim() || designation.trim().length > 120 || !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(bloodGroup) || (image !== undefined && (typeof image !== "string" || (image !== "" && (!image.startsWith("data:") || !isValidFacultyPhoto(image)))))) return res.status(400).json({ success: false, message: "Check your name, designation, blood group and photo." });
    if (typeof universityProfileUrl !== "string" || universityProfileUrl.length > 2048) return res.status(400).json({ success: false, message: "Enter a valid university profile link." });
    if (universityProfileUrl.trim()) { try { const url = new URL(universityProfileUrl.trim()); if (url.protocol !== "https:" || (url.hostname !== "metrouni.edu.bd" && !url.hostname.endsWith(".metrouni.edu.bd"))) throw new Error(); } catch { return res.status(400).json({ success: false, message: "Use an HTTPS Metropolitan University profile link." }); } }
    const changes = { name: name.trim(), designation: designation.trim(), bloodGroup, universityProfileUrl: universityProfileUrl.trim() };
    if (image !== undefined) changes.image = image || null;
    const user = await User.findOneAndUpdate({ _id: req.user.id || req.user._id, accountType: "Faculty", profileCompleted: true, role: { $nin: ["Admin", "Department"] } }, { $set: changes }, { returnDocument: "after", runValidators: true }).select("name image designation bloodGroup universityProfileUrl").lean();
    if (!user) return res.status(403).json({ success: false, message: "A completed faculty account is required." });
    return res.json({ success: true, profile: user });
  } catch { return res.status(500).json({ success: false, message: "Could not update your profile. Please try again." }); }
});

app.post("/api/student/profile-change-requests", requireAuth, async (req, res) => {
  try {
    const { departmentId, studentId } = req.body;
    const user = await User.findById(req.user.id || req.user._id).select("accountType role profileCompleted department studentId").lean();
    if (!user || user.accountType !== "Student" || !user.profileCompleted || ["Admin", "Department"].includes(user.role) || !mongoose.isValidObjectId(user.department)) return res.status(403).json({ success: false, message: "A completed student profile is required." });
    if (!mongoose.isValidObjectId(departmentId) || !await Department.exists({ _id: departmentId, status: { $ne: "proposed" }, archived: { $ne: true } }) || typeof studentId !== "string" || !studentId.trim() || studentId.trim().length > 80) return res.status(400).json({ success: false, message: "Select a valid department and student ID." });
    if (String(user.department) === departmentId && user.studentId === studentId.trim()) return res.status(400).json({ success: false, message: "Your requested details are unchanged." });
    await ProfileChangeRequest.create({ userId: user._id, departmentId: user.department, requestedDepartmentId: departmentId, requestedStudentId: studentId.trim() });
    return res.status(201).json({ success: true, message: "Your current department will review this request." });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ success: false, message: "You already have a pending request." }); return res.status(500).json({ success: false, message: "Could not submit your request." }); }
});

app.post("/api/me/profile", requireAuth, async (req, res) => {
  try {
    const { accountType, department, studentId = "", forumRole = "", designation = "", bloodGroup } = req.body;
    const user = await User.findById(req.user.id || req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    if (["Admin", "Department"].includes(user.role)) return res.status(403).json({ success: false, message: "This account cannot use student or faculty registration." });
    if (user.profileCompleted) return res.status(409).json({ success: false, message: "This profile has already been completed." });
    if (!["Student", "Faculty"].includes(accountType) || !mongoose.isValidObjectId(department) || !await Department.exists({ _id: department, status: { $ne: "proposed" }, archived: { $ne: true } }) || !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(bloodGroup) || typeof studentId !== "string" || typeof forumRole !== "string" || typeof designation !== "string" || studentId.length > 80 || forumRole.length > 120 || designation.length > 120 || (accountType === "Student" && !studentId.trim()) || (accountType === "Faculty" && !designation.trim())) return res.status(400).json({ success: false, message: "Please provide a valid department, blood group and required profile details." });
    user.accountType = accountType;
    user.department = department;
    user.bloodGroup = bloodGroup;
    user.studentId = accountType === "Student" ? studentId.trim() : "";
    user.forumRole = accountType === "Student" ? forumRole.trim() : "";
    user.designation = accountType === "Faculty" ? designation.trim() : "";
    user.profileCompleted = true;
    await user.save();
    return res.json({ success: true });
  } catch { return res.status(500).json({ success: false, message: "Could not save your profile. Please try again." }); }
});

// Socket.io Real-Time Event Handlers
io.on("connection", (socket) => {
  // Join user's personal alert room
  socket.on("join_user", (userId) => {
    if (userId) {
      socket.join(`user_${userId}`);
    }
  });

  // Join a specific conversation chat room
  socket.on("join_conversation", (conversationId) => {
    if (conversationId) {
      socket.join(`conversation_${conversationId}`);
    }
  });

  // Leave conversation room
  socket.on("leave_conversation", (conversationId) => {
    if (conversationId) {
      socket.leave(`conversation_${conversationId}`);
    }
  });

  // Join central Admin dispatch room
  socket.on("join_admin", () => {
    socket.join("admin_dispatch_room");
  });

  // Typing indicator
  socket.on("typing", ({ conversationId, userName, userRole }) => {
    if (conversationId) {
      socket.to(`conversation_${conversationId}`).emit("user_typing", {
        conversationId,
        userName,
        userRole,
      });
    }
  });

  // Stop typing
  socket.on("stop_typing", ({ conversationId }) => {
    if (conversationId) {
      socket.to(`conversation_${conversationId}`).emit("user_stop_typing", {
        conversationId,
      });
    }
  });

  socket.on("disconnect", () => {
    // Connection closed cleanly
  });
});

const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, process.env.UNITYGRID_DEMO_MODE === "true" ? "127.0.0.1" : undefined, () => {
      console.log(`UnityGrid Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start UnityGrid Server:", error);
    process.exit(1);
  }
};

startServer();
