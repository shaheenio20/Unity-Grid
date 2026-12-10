import test from "node:test";
import assert from "node:assert/strict";
import { requireRole } from "../middleware/requireRole.js";
import { User } from "../models/User.js";

test("admin routes use current database role and deny suspended accounts", async () => {
  const original = User.findById;
  try {
    for (const [dbUser, expected] of [[{ role: "Admin", suspended: false }, 200], [{ role: "Student", suspended: false }, 403], [{ role: "Admin", suspended: true }, 403]]) {
      User.findById = () => ({ select: () => ({ lean: async () => dbUser }) });
      const req = { user: { id: "507f1f77bcf86cd799439012", role: "Admin" } };
      const res = { code: 200, status(code) { this.code = code; return this; }, json(value) { this.body = value; return this; } };
      let nextCalled = false;
      await requireRole(["Admin"])(req, res, () => { nextCalled = true; });
      assert.equal(res.code, expected);
      assert.equal(nextCalled, expected === 200);
    }
  } finally { User.findById = original; }
});
