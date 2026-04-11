import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { parseUserJSONFields } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

const GOOGLE_USERNAME_KEY = "nexus_pending_username";

const Auth = () => {
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"choose" | "callback">("choose");

  const navigate = useNavigate();
  const { login, users, isAuthenticated, isLoading } = useAuth() as any;

  // 0. Redirect if already authenticated to prevent login screen flashing
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, isLoading, navigate]);

  // Handle specific authentication errors from the backend
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    const message = params.get("message");

    if (error === "auth_failed") {
      const displayMsg = message ? decodeURIComponent(message) : "Authentication failed.";
      toast.error(`Login Error: ${displayMsg}`, {
        description: "Please check your Google connection and try again.",
        duration: 8000
      });
      // Clear URL to prevent repeated toasts
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Check if we just returned from Google OAuth
  useEffect(() => {
    // No manual body background needed, handled by index.css theme
    return () => {};
  }, []);

  // 1. Combine the logic into one clear effect
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const isGoogleAuth = params.get("google_auth") === "success";
  const token = params.get("token");
  const email = params.get("email");

  if (!isGoogleAuth || !token || !email) return;

  const performAuthExchange = async () => {
    setLoading(true);
    try {
      // Step A: Exchange the temp token for a real session cookie
      const exchangeRes = await fetch(`/api/auth/exchange?token=${token}&email=${encodeURIComponent(email)}`, { 
        credentials: "include" 
      });
      const exchangeData = await exchangeRes.json();
      
      if (!exchangeData.success) {
        toast.error("Session exchange failed. Please login again.");
        return;
      }

      // Step B: Check if the user is actually new or returning
      const statusRes = await fetch(`/api/auth/status`, { credentials: "include" });
      const statusData = await statusRes.json();

      if (statusData.isAuthenticated) {
        if (statusData.user?.username) {
          // Returning User: Log in and go to dashboard
          login(parseUserJSONFields(statusData.user), token);
          localStorage.removeItem(GOOGLE_USERNAME_KEY);
          // Clean the URL so the effect doesn't run again on re-render
          window.history.replaceState({}, document.title, "/auth");
          navigate("/dashboard");
        } else {
          // New User: Suggest a username from email
          const suggested = email.split("@")[0].replace(/[^a-zA-Z0-0]/g, "") + Math.floor(Math.random() * 100);
          setUsername(suggested);
          setStep("callback");
        }
      }
    } catch (err) {
      console.error("Auth Exchange Error:", err);
      toast.error("Could not connect to authentication server.");
    } finally {
      setLoading(false);
    }
  };

  performAuthExchange();
}, [navigate, login]); // Remove 'step' from dependencies to stop the loop, [step]);

  const isUsernameTaken = (u: string) => {
    return (users || []).some((user: any) =>
      user.username?.toLowerCase() === u.toLowerCase()
    );
  };

  const handleUsernameChange = (val: string) => {
    setUsername(val);
    if (val.length >= 3 && isUsernameTaken(val)) {
      setUsernameError("This username is already taken. Choose another.");
    } else {
      setUsernameError("");
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const res = await fetch("/api/auth/login");
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error("Could not start Google login. Is the backend running?");
      }
    } catch {
      toast.error("Backend not reachable. Start the Spring server first.");
    }
  };

  const handleConfirmUsername = async () => {
    if (!username.trim() || username.trim().length < 3) {
      setUsernameError("Username must be at least 3 characters.");
      return;
    }
    if (isUsernameTaken(username.trim())) {
      setUsernameError("This username is already taken. Choose another.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/set-username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim() }),
        credentials: "include"
      });
      const data = await res.json();
      
      if (data.success && data.user) {
        login(parseUserJSONFields(data.user), "session-token");
        localStorage.removeItem(GOOGLE_USERNAME_KEY);
        window.dispatchEvent(new Event("registeredUsersUpdated"));
        toast.success("Account setup complete! Welcome to Classroom+, " + username + "!");
        navigate("/");
      } else {
        toast.error(data.error || "Registration failed. Please try a different username.");
        if (data.error?.toLowerCase().includes("username already taken")) {
          setUsernameError("This username is already taken. Choose another.");
        }
      }
    } catch {
      toast.error("An error occurred connecting to the server. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0A0A0B", // Explicit fallback to ensure dark theme on load
      color: "white",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      transition: "all 0.5s ease"
    }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "80px",
            height: "80px",
            borderRadius: "24px",
            background: "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 80%), color-mix(in srgb, var(--secondary), transparent 80%))",
            border: "1px solid color-mix(in srgb, var(--primary), transparent 70%)",
            marginBottom: "20px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)"
          }}>
            <span style={{ fontSize: "40px" }}>🎓</span>
          </div>
          <h1 style={{
            fontSize: "36px",
            fontWeight: "900",
            background: "linear-gradient(135deg, var(--primary), var(--secondary))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            margin: "0 0 8px 0",
            letterSpacing: "-0.04em"
          }}>Classroom+</h1>
          <p style={{ fontSize: "16px", color: "var(--muted-foreground)", margin: 0, fontWeight: "600" }}>
            An Interactive Student Hub for Google Classroom
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: "color-mix(in srgb, var(--card), transparent 30%)",
          backdropFilter: "blur(16px)",
          border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
          borderRadius: "32px",
          padding: "40px",
          boxShadow: "0 40px 100px rgba(0,0,0,0.3)"
        }}>
          {step === "choose" ? (
            <>
              <h2 style={{ color: "var(--foreground)", fontWeight: "800", fontSize: "24px", marginBottom: "12px", textAlign: "center", letterSpacing: "-0.02em" }}>
                Welcome to Classroom+
              </h2>
              <p style={{ color: "var(--muted-foreground)", fontSize: "15px", textAlign: "center", marginBottom: "32px", fontWeight: "500" }}>
                Interactive Peer Study Hub & AI Quiz Tool
              </p>


              {/* Google button */}
              <button
                onClick={handleGoogleLogin}
                style={{
                  width: "100%",
                  padding: "18px",
                  borderRadius: "16px",
                  border: "1px solid var(--border)",
                  background: "color-mix(in srgb, var(--background), transparent 50%)",
                  color: "var(--foreground)",
                  fontSize: "16px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "12px",
                  transition: "all 0.3s",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "color-mix(in srgb, var(--muted), transparent 80%)"; e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "color-mix(in srgb, var(--background), transparent 50%)"; e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <svg width="22" height="22" viewBox="0 0 48 48">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.1 29.3 35 24 35c-6.1 0-11-4.9-11-11s4.9-11 11-11c2.8 0 5.3 1 7.2 2.7l5.7-5.7C33.5 6.5 29.1 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5c11 0 20-8 20-20 0-1.3-.1-2.5-.4-5z"/>
                  <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.6 16 19 13 24 13c2.8 0 5.3 1 7.2 2.7l5.7-5.7C33.5 6.5 29.1 4.5 24 4.5c-7.7 0-14.3 4.5-17.7 10.2z"/>
                  <path fill="#4CAF50" d="M24 45.5c5 0 9.5-1.9 12.9-5l-6-5.1C29.2 36.8 26.7 37.9 24 37.9c-5.2 0-9.6-2.9-11.3-7.1l-6.5 5C9.8 41 16.4 45.5 24 45.5z"/>
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.9 2.5-2.5 4.6-4.6 6l6 5c-.4.4 6.3-4.6 6.3-14 0-1.3-.1-2.5-.4-5z"/>
                </svg>
                Continue with Google
              </button>

              <p style={{ textAlign: "center", fontSize: "12px", color: "var(--muted-foreground)", marginTop: "24px", opacity: 0.8 }}>
                Your Google account connects Classroom+ to your Google Classroom data
              </p>
            </>
          ) : (
            /* Step 2: Back from Google, confirm username */
            <>
              <div style={{ textAlign: "center", marginBottom: "24px" }}>
                <div style={{ fontSize: "48px", marginBottom: "12px" }}>🎉</div>
                <h2 style={{ color: "var(--foreground)", fontWeight: "800", fontSize: "24px", marginBottom: "8px" }}>
                  Google Connected!
                </h2>
                <p style={{ color: "var(--muted-foreground)", fontSize: "15px", fontWeight: "500" }}>
                  Confirm your username to complete setup
                </p>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", fontSize: "14px", fontWeight: "700", color: "var(--foreground)", marginBottom: "8px" }}>
                  Username (visible on Scoreboard)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={e => handleUsernameChange(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "16px",
                    borderRadius: "14px",
                    border: usernameError ? "2px solid var(--destructive)" : "1px solid var(--border)",
                    background: "color-mix(in srgb, var(--background), transparent 50%)",
                    color: "var(--foreground)",
                    fontSize: "16px",
                    outline: "none",
                    boxSizing: "border-box",
                    fontWeight: "600",
                    transition: "all 0.2s"
                  }}
                />
                {usernameError && (
                  <p style={{ color: "var(--destructive)", fontSize: "13px", marginTop: "6px", fontWeight: "600" }}>{usernameError}</p>
                )}
                {username.length >= 3 && !usernameError && (
                  <p style={{ color: "var(--secondary)", fontSize: "13px", marginTop: "6px", fontWeight: "600" }}>✓ Username available!</p>
                )}
              </div>

              <button
                onClick={handleConfirmUsername}
                disabled={loading || !!usernameError}
                style={{
                  width: "100%",
                  padding: "18px",
                  borderRadius: "16px",
                  border: "none",
                  cursor: loading ? "not-allowed" : "pointer",
                  fontSize: "18px",
                  fontWeight: "800",
                  background: "linear-gradient(135deg, var(--primary), var(--secondary))",
                  color: "var(--primary-foreground)",
                  opacity: (loading || !!usernameError) ? 0.6 : 1,
                  boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                  transition: "all 0.3s",
                  transform: loading ? "none" : "scale(1)"
                }}
              >
                {loading ? "Setting up..." : "Enter Classroom+ →"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;

