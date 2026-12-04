import { useEffect, useState } from "react";
import { authClient } from "./authClient";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const useCurrentUser = () => {
  const { data: session, isPending } = authClient.useSession();
  const sessionId = session?.user?.id || session?.user?._id || null;
  const sessionKey = sessionId ? `${sessionId}:${session?.session?.id || session?.session?.token || ""}` : null;
  const [result, setResult] = useState({ sessionId: null, user: null, error: "" });
  useEffect(() => {
    if (isPending || !sessionId) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/me`, { credentials: "include", cache: "no-store" });
        const data = await response.json();
        if (!response.ok || !data.success || !data.user) throw new Error("Account verification failed.");
        if (active) setResult({ sessionId: sessionKey, user: data.user, error: "" });
      } catch {
        if (active) setResult({ sessionId: sessionKey, user: null, error: "Could not verify your account. Please refresh and try again." });
      }
    };
    refresh();
    window.addEventListener("unitygrid:profile-updated", refresh);
    return () => { active = false; window.removeEventListener("unitygrid:profile-updated", refresh); };
  }, [sessionId, sessionKey, isPending]);
  const matchesSession = Boolean(sessionKey && result.sessionId === sessionKey);
  const user = matchesSession ? result.user : null;
  return {
    session, user,
    role: user?.role || "Guest",
    isAdmin: user?.role === "Admin",
    isMember: user?.role === "Member" || user?.role === "Admin",
    loading: isPending || Boolean(sessionId && !matchesSession),
    error: matchesSession ? result.error : "",
  };
};
