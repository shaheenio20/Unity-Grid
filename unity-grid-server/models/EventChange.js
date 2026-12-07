import mongoose from "mongoose";
const schema = new mongoose.Schema({ eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true }, actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, changes: { type: mongoose.Schema.Types.Mixed, required: true } }, { timestamps: true });
export const EventChange = mongoose.models.EventChange || mongoose.model("EventChange", schema);
