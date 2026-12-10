import { useState, useEffect } from "react";
import { FcGoogle } from "react-icons/fc";
import { Link, useNavigate, useLocation } from "react-router-dom";

import { ShieldCheck, Mail, Eye, EyeOff, CheckCircle2, GraduationCap, Users, Building2 } from "lucide-react";
import { authClient } from "../../../lib/authClient";
import { useCurrentUser } from "../../../lib/useCurrentUser";
import { showAlert } from "../../../lib/alerts";
import "../Register/AuthPages.css";
import unityGridLogo from "../../../assets/unity-grid.png";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true" && window.location.hostname === "127.0.0.1";
const DEMO_CREDENTIALS = { Student: ["student@demo.com", "student@2026"], Faculty: ["faculty@demo.com", "faculty@2026"], Department: ["dept@demo.com", "dept@2026"] };

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, loading: authLoading } = useCurrentUser();
  const [email, setEmail] = useState(DEMO_MODE ? DEMO_CREDENTIALS.Student[0] : "");
  const [password, setPassword] = useState(DEMO_MODE ? DEMO_CREDENTIALS.Student[1] : "");
  const [showPassword, setShowPassword] = useState(DEMO_MODE);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);
  const [loginType, setLoginType] = useState("Student");
  const departmentLogin = loginType === "Department";
  const [googleAvailable, setGoogleAvailable] = useState(false);
  useEffect(() => { fetch(`${API_BASE}/api/auth-options`).then((r) => r.json()).then((data) => setGoogleAvailable(data.google)).catch(() => { }); }, []);
  const googleSignIn = async () => { sessionStorage.setItem("unitygrid-account-type", loginType); const result = await authClient.signIn.social({ provider: "google", callbackURL: `${window.location.origin}/complete-profile` }); if (result?.error) setError(result.error.message || "Google sign-in failed."); };

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      navigate("/dashboard/admin", { replace: true });
    }
  }, [authLoading, user, isAdmin, navigate]);

  const handleDemoLogin = async (role) => {
    setError("");
    setDemoLoadingRole(role);
    try {
      const res = await fetch(`${API_BASE}/api/demo-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || `Demo ${role} login failed.`);
        showAlert.error("Demo Login Failed", data.message || `Unable to sign in as Demo ${role}.`);
        return;
      }
      window.location.assign(data.redirectTo || "/");
    } catch {
      setError("Network error while connecting to server.");
      showAlert.error("Network Error", `Could not reach server for Demo ${role} login.`);
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        showAlert.error("Sign In Failed", signInError.message || "Invalid email or password.");
        return;
      }

      // If user is Admin -> redirect directly to /departments
      try {
        const meRes = await fetch(`${API_BASE}/api/me`, { credentials: "include" });
        const meData = await meRes.json();
        if (meData?.user?.role === "Department") {
          navigate("/dashboard/department", { replace: true });
          return;
        }
        if (departmentLogin) {
          await authClient.signOut();
          setError("This account is not a department account.");
          return;
        }
        if (meData?.user?.role === "Admin") {
          navigate("/dashboard/admin", { replace: true });
          return;
        }
        if (!meRes.ok || !meData?.user) throw new Error("Could not verify your account.");
        if (!meData.user.profileCompleted) { sessionStorage.setItem("unitygrid-account-type", loginType); navigate("/complete-profile", { replace: true }); return; }
        if (meData.user.accountType !== loginType) { await authClient.signOut(); setError(`Please choose ${meData.user.accountType || "the correct account type"} login for this account.`); return; }
      } catch {
        await authClient.signOut();
        setError("Could not verify the account. Please try again.");
        return;
      }

      const requested = location.state?.from;
      const expectedDashboard = `/dashboard/${loginType.toLowerCase()}`;
      const redirectTarget = typeof requested === "string" && requested.startsWith("/") && !requested.startsWith("//") && (!requested.startsWith("/dashboard/") || requested === expectedDashboard || requested.startsWith(`${expectedDashboard}/`)) ? requested : expectedDashboard;
      navigate(redirectTarget, { replace: true });
    } catch (requestError) {
      const errMsg =
        requestError instanceof Error
          ? requestError.message
          : "Unable to sign in. Please try again.";
      setError(errMsg);
      showAlert.error("Sign In Error", errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page bg-base-200 flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-[960px] md:min-h-[560px] bg-base-100 rounded-2xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* LEFT SIDE */}
        <div className="hidden md:flex flex-col justify-between p-8 lg:p-9 text-white bg-gradient-to-br from-[#2d6793] to-[#040d15]">
          {/* Logo */}
          <div className="flex flex-col items-center gap-3 text-center">
            <img src={unityGridLogo} alt="" className="h-[52px] w-[52px] rounded-2xl object-cover shadow-md" />

            <div>
              <h2 className="text-2xl font-bold">UnityGrid</h2>
              <p className="text-xs tracking-wide text-blue-100">
                COMMUNITY RESPONSE NETWORK
              </p>
            </div>
          </div>

          {/* Branding Content */}
          <div className="space-y-6">
            <h1 className="text-3xl lg:text-4xl font-extrabold leading-tight tracking-tight">
              Stronger communities start here.
              <br />
              <span className="text-blue-200">One grid. Ready to help.</span>
            </h1>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={19} />
                <p className="text-[15px]">
                  Find blood donors and support urgent requests
                </p>
              </div>

              <div className="flex items-center gap-3">
                <CheckCircle2 size={19} />
                <p className="text-[15px]">
                  Connect campus clubs, volunteers, and relief teams
                </p>
              </div>

              <div className="flex items-center gap-3">
                <CheckCircle2 size={19} />
                <p className="text-[15px]">
                  Coordinate community response when it matters most
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-blue-200">
            Connected · Community-led · Ready to help
          </p>
        </div>

        {/* RIGHT SIDE */}
        <div className="flex items-center justify-center px-5 py-7 sm:p-8 lg:p-10">
          <div className="w-full max-w-[440px]">
            {/* Heading */}
            <div className="mb-7 text-center md:text-left">
              <img src={unityGridLogo} alt="UnityGrid logo" className="mx-auto mb-4 h-12 w-12 rounded-xl object-cover md:hidden" />
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-base-content">
                Welcome to UnityGrid
              </h1>

              <p className="text-base-content/60 mt-3 text-sm sm:text-base">
                Sign in to connect with your campus and community.
              </p>
            </div>

            {/* Notice / Message */}
            {location.state?.message && (
              <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-[#173b69] flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#173b69] shrink-0" />
                <span>{location.state.message}</span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="border border-base-300 shadow-sm rounded-xl px-5 py-4 mb-4"
              >
                <p className="text-red-500 text-sm">{error}</p>
              </div>
            )}

            {/* Form */}
            {DEMO_MODE ? <div className="mb-4 rounded-xl bg-blue-50 px-4 py-3 text-center text-xs font-semibold text-blue-800 md:text-left"><p>Isolated demo environment. Changes here do not affect your main data.</p><a className="mt-2 inline-block font-bold underline" href="http://localhost:5173/login">Return to real login</a></div> : import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(window.location.hostname) && <p className="mb-4 text-center text-xs text-base-content/70 md:text-left">Testing? <a className="font-bold text-blue-600 underline" href="http://127.0.0.1:5174/login">Open isolated demo accounts</a></p>}
            <div className="grid grid-cols-3 gap-2 mb-5" aria-label="Login type">{["Student", "Faculty", "Department"].map((type) => <button key={type} type="button" aria-pressed={loginType === type} onClick={() => { setLoginType(type); setError(""); if (DEMO_MODE) { setEmail(DEMO_CREDENTIALS[type][0]); setPassword(DEMO_CREDENTIALS[type][1]); } }} className={`rounded-xl border p-2 text-xs sm:text-sm font-bold ${loginType === type ? "bg-[#173b69] text-white" : "bg-base-100 text-base-content border-base-300"}`}>{type}</button>)}</div>
            <form onSubmit={handleSubmit}>
              {/* Email */}
              <div className="form-control mb-4">
                <label className="label" htmlFor="login-email">
                  <span className="label-text font-semibold text-base-content">
                    Email
                  </span>
                </label>

                <div className="auth-input-wrap flex items-center gap-3 bg-[#e7f0ff] border border-base-300 rounded-xl px-4 h-12 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/25 transition">
                  <Mail size={19} className="text-gray-500 shrink-0" />

                  <input
                    id="login-email"
                    type="email"
                    placeholder="Enter your email"
                    className="w-full bg-transparent border-0 outline-none focus:outline-none focus:ring-0 text-sm text-gray-900 placeholder:text-gray-400"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="form-control">
                <label className="label" htmlFor="login-password">
                  <span className="label-text font-semibold text-base-content">
                    Password
                  </span>
                </label>

                <div className="auth-input-wrap flex items-center gap-3 bg-[#e7f0ff] border border-base-300 rounded-xl px-4 h-12 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/25 transition">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    className="w-full bg-transparent border-0 outline-none focus:outline-none focus:ring-0 text-sm text-gray-900 placeholder:text-gray-400"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-gray-500 hover:text-gray-800"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {/* Forgot Password */}
              <div className="flex justify-end mt-3 mb-5">
                <a
                  href="mailto:hello@unitygrid.example"
                  className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                >
                  Need help signing in?
                </a>
              </div>

              {/* Sign In */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn w-full h-12 min-h-12 rounded-xl border-0 bg-gradient-to-r from-[#2d6793] to-[#040d15] text-base font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
              >
                {isSubmitting ? "Signing in..." : "Sign in"}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="h-px bg-base-300 flex-1"></div>

              <span className="text-xs text-base-content/60 whitespace-nowrap">
                OR CONTINUE WITH
              </span>

              <div className="h-px bg-base-300 flex-1"></div>
            </div>

            {/* Google */}
            <button
              type="button"
              onClick={googleSignIn}
              disabled={!googleAvailable || departmentLogin}
              className="btn w-full h-12 min-h-12 rounded-xl border-[#435065]  bg-white hover:bg-black hover:text-white text-base font-medium text-[#34445c]"
            >
              <FcGoogle size={22} />
              Continue with Google
            </button>

            {!googleAvailable && <p className="mt-2 text-center text-xs text-base-content/60">Google sign-in is not configured yet.</p>}

            {/* 1-Click Demo Access for All Roles */}
            <div className="mt-4 p-3.5 rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#173b69] dark:text-blue-300 flex items-center gap-1.5">
                  <ShieldCheck size={15} />
                  Public Showcase Access
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                  1-Click
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { role: "Admin", label: "Admin", icon: ShieldCheck },
                  { role: "Student", label: "Student", icon: GraduationCap },
                  { role: "Faculty", label: "Faculty", icon: Users },
                  { role: "Department", label: "Department", icon: Building2 },
                ].map(({ role, label, icon: Icon }) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleDemoLogin(role)}
                    disabled={Boolean(demoLoadingRole)}
                    className="h-9 rounded-xl bg-[#173b69] hover:bg-[#122e53] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition active:scale-[0.98] disabled:opacity-60"
                  >
                    <Icon size={14} />
                    <span>{demoLoadingRole === role ? "Signing in..." : label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Divider */}
            <div className="divider mt-7 mb-5"></div>

            {/* Sign Up */}
            <p className="text-center text-sm text-base-content/60">
              New to UnityGrid?{" "}
              <Link
                to="/register"
                className="text-blue-600 font-semibold hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
