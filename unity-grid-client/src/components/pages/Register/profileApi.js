const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const emptyDetails = { accountType: "Student", department: "", studentId: "", forumRole: "", designation: "", bloodGroup: "" };

export async function saveProfile(details) {
  const response = await fetch(`${API}/api/me/profile`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(details) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Could not save your profile.");
}
