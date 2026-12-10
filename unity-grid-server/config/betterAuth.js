import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { db } from "./db.js";
import { APIError } from "better-auth/api";
import { User } from "../models/User.js";

const secret = process.env.BETTER_AUTH_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be configured with at least 32 characters.");
}

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
  secret,
  database: mongodbAdapter(db),
  databaseHooks: { session: { create: { before: async (session) => {
    const user = await User.findById(session.userId).select("suspended").lean();
    if (!user || user.suspended) throw new APIError("FORBIDDEN", { message: "This account is unavailable. Contact an administrator." });
  } } } },
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? { socialProviders: { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } } } : {}),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  trustedOrigins: [
    (process.env.CLIENT_URL || "http://localhost:5173").trim().replace(/\/$/, ""),
  ],
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    ...(process.env.NODE_ENV === "production"
      ? {
          defaultCookieAttributes: {
            sameSite: "none",
            secure: true,
          },
        }
      : {}),
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "Student",
        required: false,
        input: false,
      },
      department: {
        type: "string",
        required: false,
        input: false,
      },
      studentId: {
        type: "string",
        required: false,
        input: false,
      },
      bloodGroup: {
        type: "string",
        required: false,
      },
      phone: {
        type: "string",
        required: false,
      },
      lastDonatedAt: {
        type: "string",
        required: false,
      },
      isAvailableForDonation: {
        type: "boolean",
        defaultValue: true,
      },
    },
  },
});
