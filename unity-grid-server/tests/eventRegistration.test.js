import test from "node:test";
import assert from "node:assert/strict";
import { registrationRole } from "../utils/eventRegistration.js";

test("students volunteer only for events hosted by their own department", () => {
  assert.equal(registrationRole({ role: "Student", accountType: "Student", department: "swe" }, "swe"), "Volunteer");
  assert.equal(registrationRole({ role: "Student", accountType: "Student", department: "cse" }, "swe"), "Guest");
  assert.equal(registrationRole({ role: "Student", accountType: "Student", department: "swe" }, null), "Guest");
});
test("faculty join as advisors and other accounts as guests", () => {
  assert.equal(registrationRole({ role: "Student", accountType: "Faculty", department: "cse" }, "swe"), "Advisor");
  assert.equal(registrationRole({ role: "Department", accountType: "Faculty", department: "swe" }, "swe"), "Guest");
  assert.equal(registrationRole({ role: "Admin" }, "swe"), "Guest");
});
