import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Club",
      required: false,
      default: null,
    },
    banner: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Upcoming", "Ongoing", "Completed", "Cancelled"],
      default: "Upcoming",
    },
    location: { type: String, default: "" },
    cancellationReason: { type: String, trim: true, maxlength: 500, default: "" },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    volunteers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    registrationRoles: { type: [{ userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, role: { type: String, enum: ["Volunteer", "Advisor", "Guest"], required: true }, _id: false }], default: [], select: false },
  },
  { timestamps: true }
);

export const Event = mongoose.models.Event || mongoose.model("Event", eventSchema);
