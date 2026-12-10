import { AuditLog } from "../models/AuditLog.js";

// Records metadata only: never persist passwords, form contents or uploaded images.
export function auditMutations(req, res, next) {
  if (!["POST", "PATCH", "PUT", "DELETE"].includes(req.method) || !/^\/(admin|departments|clubs|events|department-workspace)(\/|$)/.test(req.path)) return next();
  const path = req.path;
  const originalJson = res.json.bind(res);
  res.json = function (payload) {
    const user = req.user;
    if (res.statusCode >= 200 && res.statusCode < 300 && payload?.success && user && ["Admin", "Department"].includes(user.role)) {
      const target = path.match(/\/[a-f\d]{24}(?=\/|$)/i)?.[0]?.slice(1) || payload.department?._id || payload.departmentId || payload.club?._id || payload.event?._id || payload.announcement?._id || "";
      const details = {};
      for (const key of ["status", "role", "suspended", "archived", "priority"]) if (["string", "boolean"].includes(typeof req.body?.[key])) details[key] = req.body[key];
      AuditLog.create({ actorId: user.id || user._id, actorName: user.name || "Unknown", actorRole: user.role, method: req.method, path, targetId: String(target), details }).catch((error) => console.error("Audit log failed:", error.message));
    }
    return originalJson(payload);
  };
  next();
}
