import mongoose from "mongoose";
const schema = new mongoose.Schema({ actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, targetId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true }, action: { type: String, required: true }, from: mongoose.Schema.Types.Mixed, to: mongoose.Schema.Types.Mixed }, { timestamps: true });
export const AccountAudit = mongoose.models.AccountAudit || mongoose.model("AccountAudit", schema);
