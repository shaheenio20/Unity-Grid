import "./demoConfig.js";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { auth } from "../config/betterAuth.js";
import { Department } from "../models/Department.js";
import { User } from "../models/User.js";
import { Club } from "../models/Club.js";
import { Event } from "../models/Event.js";
import { DepartmentMember } from "../models/DepartmentMember.js";

const accounts = [
  { email: "student@demo.com", password: "student@2026", name: "Demo Student", role: "Student", accountType: "Student", studentId: "DEMO-2026", bloodGroup: "B+" },
  { email: "faculty@demo.com", password: "faculty@2026", name: "Demo Faculty", role: "Student", accountType: "Faculty", designation: "Lecturer", bloodGroup: "O+" },
  { email: "dept@demo.com", password: "dept@2026", name: "Demo Department", role: "Department" },
];

try {
  await connectDB();
  if (mongoose.connection.name !== "unitygrid_isolated_demo") throw new Error("Refusing to seed a non-demo database.");
  let department = await Department.findOne({ code: "DEMO" });
  if (department && !department.isDemo) throw new Error("The demo department code is already used by another record.");
  if (!department) department = await Department.create({ name: "Demo Department", code: "DEMO", headOfDept: "Demo Faculty", isDemo: true });
  for (const account of accounts) {
    let user = await User.findOne({ email: account.email });
    if (user && !user.isDemo) throw new Error(`The address ${account.email} is already used by a non-demo account.`);
    if (!user) {
      const result = await auth.api.signUpEmail({ body: { email: account.email, password: account.password, name: account.name } });
      user = await User.findById(result.user.id);
      if (!user) throw new Error(`Could not create ${account.email}.`);
      Object.assign(user, { role: account.role, accountType: account.accountType, department: String(department._id), studentId: account.studentId, designation: account.designation, bloodGroup: account.bloodGroup, profileCompleted: true, isDemo: true });
      await user.save();
    } else {
      try { await auth.api.signInEmail({ body: { email: account.email, password: account.password } }); }
      catch { throw new Error(`Existing ${account.email} does not use the requested demo password; it was not changed.`); }
    }
  }
  let club = await Club.findOne({ departmentId: department._id, code: "DEMO" });
  if (!club) club = await Club.create({ name: "Demo Student Forum", code: "DEMO", departmentId: department._id, description: "A separate club for testing UnityGrid." });
  await DepartmentMember.updateOne({ departmentId: department._id, type: "faculty", name: "Demo Faculty" }, { $setOnInsert: { departmentId: department._id, type: "faculty", name: "Demo Faculty", designation: "Lecturer" } }, { upsert: true, runValidators: true });
  await DepartmentMember.updateOne({ departmentId: department._id, type: "forum", name: "Demo Forum Member" }, { $setOnInsert: { departmentId: department._id, type: "forum", name: "Demo Forum Member", designation: "Vice President", committeeRole: "VP", committeeYear: new Date().getFullYear(), batch: "Demo batch", clubId: club._id } }, { upsert: true, runValidators: true });
  if (!await Event.exists({ clubId: club._id, title: "Demo Campus Event" })) await Event.create({ title: "Demo Campus Event", clubId: club._id, description: "A sample event for testing volunteer registration.", startDate: new Date(Date.now() + 14 * 86400000), location: "Demo campus", status: "Upcoming" });
  console.log("Isolated demo department, accounts and sample event are ready.");
} catch (error) { console.error("Demo setup failed:", error.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); await dbClose(); }

async function dbClose() {
  // Better Auth uses the native MongoDB client; close its connection after setup.
  const { closeDB } = await import("../config/db.js");
  await closeDB();
}
