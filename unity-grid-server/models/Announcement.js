import mongoose from "mongoose";

const schema = new mongoose.Schema({
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null, index: true },
  priority: { type: String, enum: ["normal", "urgent"], default: "normal" },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  body: { type: String, required: true, trim: true, maxlength: 3000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
export const Announcement = mongoose.models.Announcement || mongoose.model("Announcement", schema);
