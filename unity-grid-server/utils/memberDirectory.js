import mongoose from "mongoose";
import { DepartmentMember } from "../models/DepartmentMember.js";
import { Club } from "../models/Club.js";

// Keep embedded image data inside MongoDB; transfer it only when an image is displayed.
export async function lightweightMembers(departmentId, type, publicFields = false) {
  const match = { departmentId: new mongoose.Types.ObjectId(departmentId), ...(type ? { type } : {}) };
  const members = await DepartmentMember.aggregate([
    { $match: match },
    { $sort: { name: 1, _id: 1 } },
    { $set: { hasPhoto: { $gt: [{ $strLenBytes: { $ifNull: ["$photo", ""] } }, 0] } } },
    { $project: publicFields ? { type: 1, name: 1, designation: 1, batch: 1, profileUrl: 1, clubId: 1, committeeRole: 1, committeeYear: 1, committeeEndYear: 1, updatedAt: 1, hasPhoto: 1 } : { photo: 0 } },
  ]);
  await DepartmentMember.populate(members, { path: "clubId", model: Club, select: "name code", match: { departmentId: match.departmentId } });
  return members.map(({ hasPhoto, ...member }) => ({ ...member, photo: hasPhoto ? `/api/member-photos/${member._id}?v=${new Date(member.updatedAt).getTime() || 0}` : "" }));
}
