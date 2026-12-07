import test from "node:test";
import assert from "node:assert/strict";
import { announcementFeed, announcementRecipients } from "../utils/announcementAudience.js";

test("department notices are scoped to the chosen department", () => {
  const id = "507f1f77bcf86cd799439011";
  const query = announcementRecipients(id);
  assert.equal(query.department.$in[0], id);
  assert.equal(String(query.department.$in[1]), id);
  assert.deepEqual(query.suspended, { $ne: true });
  assert.deepEqual(announcementFeed(id), { $or: [{ departmentId: null }, { departmentId: id }] });
});
test("campus announcements reach eligible users and feeds without a department", () => {
  assert.equal(announcementRecipients(null).department, undefined);
  assert.deepEqual(announcementFeed(null), { $or: [{ departmentId: null }] });
});
