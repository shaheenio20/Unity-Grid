import { UserNotification } from "../models/UserNotification.js";

export async function notifyEventChange(before, after) {
  if (!before || !after || !["title", "status", "location", "startDate", "endDate"].some((key) => String(before[key] || "") !== String(after[key] || ""))) return;
  const userIds = [...new Set((after.volunteers || []).map(String))];
  if (!userIds.length) return;
  await UserNotification.insertMany(userIds.map((userId) => ({ userId, title: "Event updated", message: `${after.title} was updated. Current status: ${after.status}.`, eventId: after._id })));
}
