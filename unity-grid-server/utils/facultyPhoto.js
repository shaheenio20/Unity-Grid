const MAX_IMAGE_BYTES = 1024 * 1024;

export function isValidFacultyPhoto(photo) {
  if (!photo) return true;
  if (typeof photo !== "string") return false;
  if (!photo.startsWith("data:")) {
    if (photo.length > 2048) return false;
    try { return ["http:", "https:"].includes(new URL(photo).protocol); } catch { return false; }
  }
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(photo);
  if (!match || match[2].length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES || bytes.toString("base64") !== match[2]) return false;
  if (match[1] === "png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (match[1] === "jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}
