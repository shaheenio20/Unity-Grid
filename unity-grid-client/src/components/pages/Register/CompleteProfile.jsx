import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authClient } from "../../../lib/authClient";
import ProfileFields from "./ProfileFields";
import { emptyDetails, saveProfile } from "./profileApi";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
export default function CompleteProfile() {
  const navigate = useNavigate();
  const { data: session, isPending } = authClient.useSession();
  const [details, setDetails] = useState(() => ({ ...emptyDetails, accountType: sessionStorage.getItem("unitygrid-account-type") === "Faculty" ? "Faculty" : "Student" }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!session?.user) return;
    fetch(`${API}/api/me`, { credentials: "include" }).then((r) => r.json()).then((data) => { if (data.user?.profileCompleted || ["Admin", "Department"].includes(data.user?.role)) navigate(data.user?.role === "Admin" ? "/dashboard/admin" : data.user?.role === "Department" ? "/dashboard/department" : `/dashboard/${data.user.accountType === "Faculty" ? "faculty" : "student"}`, { replace: true }); }).catch(() => setError("Could not verify your account. Please refresh and try again."));
  }, [session, navigate]);
  const submit = async (event) => { event.preventDefault(); setBusy(true); setError(""); try { await saveProfile(details); sessionStorage.removeItem("unitygrid-account-type"); navigate(`/dashboard/${details.accountType.toLowerCase()}`, { replace: true }); } catch (err) { setError(err.message); } finally { setBusy(false); } };
  if (isPending) return <main className="min-h-screen grid place-items-center">Checking your account…</main>;
  if (!session?.user) return <main className="min-h-screen grid place-items-center"><Link to="/login">Please sign in to complete your profile.</Link></main>;
  return <main className="min-h-screen bg-base-200 p-4 sm:p-8"><div className="mx-auto max-w-xl rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8"><h1 className="text-2xl font-bold text-base-content">Complete your profile</h1><p className="mt-2 mb-6 text-sm text-base-content/70">Tell us about yourself to finish setting up your account.</p><form onSubmit={submit} className="space-y-4"><ProfileFields details={details} setDetails={setDetails}/>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<button disabled={busy} className="w-full rounded-xl bg-[#173b69] px-4 py-3 font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Complete profile"}</button></form></div></main>;
}
