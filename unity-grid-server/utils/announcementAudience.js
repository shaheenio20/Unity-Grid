import mongoose from "mongoose";

export function announcementRecipients(departmentId) {
  const filter = { suspended: { $ne: true }, $or: [{ role: "Department" }, { accountType: { $in: ["Student", "Faculty"] }, profileCompleted: true }] };
  if (departmentId) filter.department = { $in: [String(departmentId), new mongoose.Types.ObjectId(departmentId)] };
  return filter;
}
export function announcementFeed(departmentId) {
  return { $or: [{ departmentId: null }, ...(departmentId ? [{ departmentId }] : [])] };
}
