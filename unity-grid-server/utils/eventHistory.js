import { EventChange } from "../models/EventChange.js";
export async function recordEventChange(before, after, actorId) {
  if (!before || !after) return;
  const changes = {};
  for (const key of ["title", "description", "clubId", "status", "cancellationReason", "location", "startDate", "endDate", "banner"]) {
    const oldValue = before[key]?._id || before[key] || "";
    const newValue = after[key]?._id || after[key] || "";
    if (String(oldValue) !== String(newValue)) changes[key] = { from: oldValue, to: newValue };
  }
  if (Object.keys(changes).length) await EventChange.create({ eventId: after._id, actorId, changes });
}
