import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    emailVerified: { type: Boolean, default: false },
    image: { type: String },
    role: {
      type: String,
      enum: ["Admin", "Member", "Student", "Department"],
      default: "Student",
    },
    department: {
      type: mongoose.Schema.Types.Mixed,
      ref: "Department",
      required: false,
    },
    studentId: { type: String },
    accountType: { type: String, enum: ["Student", "Faculty"] },
    designation: { type: String, trim: true, maxlength: 120 },
    forumRole: { type: String, trim: true, maxlength: 120 },
    profileCompleted: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
    suspended: { type: Boolean, default: false },
    facultyVerification: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    facultyVerifiedAt: { type: Date, default: null },
    facultyVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    universityProfileUrl: { type: String, trim: true, maxlength: 2048, default: "" },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    lastDonatedAt: { type: Date },
    phone: { type: String },
    isAvailableForDonation: { type: Boolean, default: true },
  },
  { collection: "user", timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);

