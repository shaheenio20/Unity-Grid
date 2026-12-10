const base = "http://127.0.0.1:5001";
const origin = "http://127.0.0.1:5174";
const accounts = [
  { email: "student@demo.com", password: "student@2026", type: "Student", endpoint: "/api/my-dashboard" },
  { email: "faculty@demo.com", password: "faculty@2026", type: "Faculty", endpoint: "/api/my-dashboard" },
  { email: "dept@demo.com", password: "dept@2026", type: "Department", endpoint: "/api/department-workspace" },
];
for (const account of accounts) {
  const response = await fetch(`${base}/api/auth/sign-in/email`, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify({ email: account.email, password: account.password }) });
  if (!response.ok) throw new Error(`${account.type} demo sign-in failed (${response.status}).`);
  const cookies = response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
  if (!cookies) throw new Error(`${account.type} session cookie missing.`);
  const meResponse = await fetch(`${base}/api/me`, { headers: { Origin: origin, Cookie: cookies } });
  const me = await meResponse.json();
  if (!meResponse.ok || (account.type === "Department" ? me.user?.role !== "Department" : me.user?.accountType !== account.type)) throw new Error(`${account.type} account type mismatch.`);
  const dashboard = await fetch(`${base}${account.endpoint}`, { headers: { Origin: origin, Cookie: cookies } });
  if (!dashboard.ok) throw new Error(`${account.type} dashboard failed (${dashboard.status}).`);
  console.log(`${account.type}: sign-in and dashboard API passed.`);
  await fetch(`${base}/api/auth/sign-out`, { method: "POST", headers: { Origin: origin, Cookie: cookies, "Content-Type": "application/json" }, body: "{}" });
}
