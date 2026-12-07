import "dotenv/config";
import mongoose from "mongoose";
import { Department } from "../models/Department.js";

// Source: https://metrouni.edu.bd/ (academic departments, reviewed 2026-12-07).
// Preview by default; pass --apply to add missing records. No records are deleted.
const entries = [
  { name: "Computer Science & Engineering", codes: ["CSE"] },
  { name: "Software Engineering", codes: ["SWE"] },
  { name: "Data Science", codes: ["DS"] },
  { name: "Electrical & Electronic Engineering", codes: ["EEE"] },
  { name: "Business Administration", codes: ["BBA"], replaceName: "Bachelor Of Business Administration" },
  { name: "Economics", codes: ["ECO"] },
  { name: "English", codes: ["ENG"] },
  { name: "Law & Justice", codes: ["LLB", "LAW"], replaceName: "Bachelor Of Law And Logestic" },
  { name: "Journalism and Media Studies (Proposed)", codes: ["JMS"], status: "proposed" },
];
const apply = process.argv.includes("--apply");
const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
try {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not configured.");
  await mongoose.connect(process.env.MONGODB_URI);
  if (mongoose.connection.name === "unitygrid_isolated_demo") throw new Error("Refusing to modify the isolated demo database.");
  const existing = await Department.find().select("name code status").lean();
  const actions = [];
  for (const entry of entries) {
    const names = [entry.name, entry.replaceName].filter(Boolean).map(normalize);
    const matches = existing.filter((item) => entry.codes.includes(item.code?.toUpperCase()) || names.includes(normalize(item.name)));
    if (matches.length > 1) throw new Error(`Multiple existing records match ${entry.name}; resolve duplicates before applying.`);
    if (!matches.length) actions.push({ kind: "add", entry });
    else if (entry.replaceName && matches[0].name === entry.replaceName) actions.push({ kind: "rename", entry, record: matches[0] });
    else console.log(`Existing: ${matches[0].name} (${matches[0].code})`);
  }
  for (const action of actions) {
    if (action.kind === "add") {
      console.log(`${apply ? "Adding" : "Would add"}: ${action.entry.name} (${action.entry.codes[0]})`);
      if (apply) await Department.create({ name: action.entry.name, code: action.entry.codes[0], status: action.entry.status || "active" });
    } else {
      console.log(`${apply ? "Renaming" : "Would rename"}: ${action.record.name} → ${action.entry.name} (${action.record.code})`);
      if (apply) {
        const result = await Department.updateOne({ _id: action.record._id, name: action.record.name }, { $set: { name: action.entry.name } });
        if (result.modifiedCount !== 1) throw new Error(`The existing ${action.record.code} record changed; stop and review.`);
      }
    }
  }
  console.log(apply ? "Department sync complete." : "Preview only; no changes made.");
} catch (error) { console.error("Department sync failed:", error.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
