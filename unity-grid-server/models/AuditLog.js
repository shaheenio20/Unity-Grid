import mongoose from "mongoose";
const schema = new mongoose.Schema({ actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, actorName: { type: String, required: true }, actorRole: { type: String, required: true }, method: { type: String, required: true }, path: { type: String, required: true }, targetId: { type: String, default: "" }, details: { type: mongoose.Schema.Types.Mixed, default: {} } }, { timestamps: true });
schema.index({ createdAt: -1 });
export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", schema);
