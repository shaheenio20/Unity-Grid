import { UserNotification } from "../models/UserNotification.js";

export async function notifyEventChange(before, after) {
  if (!before || !after || !["title", "status", "cancellationReason", "location", "startDate", "endDate"].some((key) => String(before[key] || "") !== String(after[key] || ""))) return;
  const userIds = [...new Set((after.volunteers || []).map(String))];
  if (!userIds.length) return;
  await UserNotification.insertMany(userIds.map((userId) => ({ userId, title: after.status === "Cancelled" ? "Event cancelled" : "Event updated", message: `${after.title} was updated. Current status: ${after.status}.${after.status === "Cancelled" && after.cancellationReason ? ` Reason: ${after.cancellationReason}` : ""}`, eventId: after._id })));
}
