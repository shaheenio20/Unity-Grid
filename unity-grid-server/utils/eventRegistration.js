export function registrationRole(user, eventDepartmentId) {
  if (["Admin", "Department"].includes(user?.role)) return "Guest";
  if (user?.accountType === "Faculty") return "Advisor";
  if (user?.accountType === "Student" && eventDepartmentId && user.department && String(user.department) === String(eventDepartmentId)) return "Volunteer";
  return "Guest";
}
