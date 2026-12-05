import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true, index: true },
  requestedDepartmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  requestedStudentId: { type: String, required: true, maxlength: 80 },
  status: { type: String, enum: ["pending", "processing", "approved", "rejected"], default: "pending" },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ userId: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
export const ProfileChangeRequest = mongoose.models.ProfileChangeRequest || mongoose.model("ProfileChangeRequest", schema);
