import test from "node:test";
import assert from "node:assert/strict";
import { auditMutations } from "../middleware/auditMutations.js";
import { AuditLog } from "../models/AuditLog.js";

test("audit records successful admin changes without sensitive request fields", async () => {
  const original = AuditLog.create;
  let recorded;
  AuditLog.create = async value => { recorded = value; };
  try {
    const req = { method: "PATCH", path: "/admin/users/507f1f77bcf86cd799439011/status", body: { suspended: true, password: "secret", body: "private notice" }, user: { id: "507f1f77bcf86cd799439012", name: "Admin", role: "Admin" } };
    const res = { statusCode: 200, json: value => value };
    auditMutations(req, res, () => {});
    assert.deepEqual(res.json({ success: true }), { success: true });
    assert.equal(recorded.targetId, "507f1f77bcf86cd799439011");
    assert.deepEqual(recorded.details, { suspended: true });
    assert.equal(JSON.stringify(recorded).includes("secret"), false);
  } finally { AuditLog.create = original; }
});

test("audit does not record failed or unauthenticated changes", () => {
  const original = AuditLog.create;
  let count = 0;
  AuditLog.create = async () => { count++; };
  try {
    for (const [statusCode, user] of [[403, { id: "507f1f77bcf86cd799439012", role: "Admin" }], [200, null]]) {
      const req = { method: "DELETE", path: "/departments/507f1f77bcf86cd799439011", user };
      const res = { statusCode, json: value => value };
      auditMutations(req, res, () => {});
      res.json({ success: statusCode === 200 });
    }
    assert.equal(count, 0);
  } finally { AuditLog.create = original; }
});
