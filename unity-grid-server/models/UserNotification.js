import mongoose from "mongoose";
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, maxlength: 200 },
  message: { type: String, required: true, maxlength: 500 },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", default: null },
  readAt: { type: Date, default: null },
}, { timestamps: true });
export const UserNotification = mongoose.models.UserNotification || mongoose.model("UserNotification", schema);
