import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import {
  loginUser,
  isUserLoggedIn,
  verifyResetIdentity,
  resetPassword,
} from "./userAuth";

export default function UserLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  // Page the guard redirected from; fall back to home after login.
  const from = location.state?.from || "/";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [loggedInName, setLoggedInName] = useState(null); // set on success → shows confirmation popup

  // Already signed in? Go to the intended page (or home).
  if (isUserLoggedIn() && !loggedInName) {
    navigate(from, { replace: true });
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await loginUser(username.trim(), password);
      const name = data?.user?.name?.split(" ")[0] || data?.user?.username || username.trim();
      setLoggedInName(name);
      // Confirmation popup is shown; continue to the intended page shortly after.
      setTimeout(() => navigate(from, { replace: true }), 1800);
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const field = {
    width: "100%", padding: "11px 13px", border: "1.5px solid #e0c8c8",
    borderRadius: 8, fontSize: 14, fontFamily: "Georgia, serif", outline: "none",
    marginTop: 6, boxSizing: "border-box",
  };
  const label = {
    fontSize: 12, fontWeight: 700, color: "#8B0000",
    textTransform: "uppercase", letterSpacing: 0.8,
  };

  return (
    <div style={{
      minHeight: "70vh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: "40px 16px", background: "linear-gradient(150deg,#fff8f8,#fff,#fdf0f0)",
    }}>
      <form onSubmit={handleSubmit} style={{
        background: "#fff", borderRadius: 16, padding: "36px 30px", width: "100%", maxWidth: 400,
        boxShadow: "0 12px 40px rgba(139,0,0,0.14)", border: "1px solid rgba(139,0,0,0.1)",
      }}>
        <h1 style={{
          margin: "0 0 4px", fontSize: 24, color: "#8B0000",
          fontFamily: "'Merriweather',serif", textAlign: "center",
        }}>
          Welcome Back
        </h1>
        <p style={{ margin: "0 0 24px", textAlign: "center", color: "#999", fontSize: 13, fontFamily: "Georgia,serif" }}>
          Log in to your MarryMe account
        </p>

        {error && (
          <div style={{
            background: "#fdecea", color: "#c0392b", padding: "10px 14px",
            borderRadius: 8, fontSize: 13, marginBottom: 16, fontFamily: "Georgia,serif",
          }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <span style={label}>Username</span>
          <input style={field} type="text" value={username} autoFocus
            onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div style={{ marginBottom: 10 }}>
          <span style={label}>Password</span>
          <input style={field} type="password" value={password}
            onChange={(e) => setPassword(e.target.value)} required />
        </div>

        <div style={{ textAlign: "right", marginBottom: 18 }}>
          <button
            type="button"
            onClick={() => setShowForgot(true)}
            style={{
              background: "none", border: "none", padding: 0,
              color: "#c0392b", fontSize: 13, fontFamily: "Georgia,serif",
              cursor: "pointer", textDecoration: "underline",
            }}
          >
            Forgot password?
          </button>
        </div>

        <button type="submit" disabled={busy} style={{
          width: "100%", padding: 13, border: "none", borderRadius: 8,
          background: busy ? "#c9837b" : "linear-gradient(135deg,#8B0000,#c0392b)",
          color: "#fff", fontSize: 15, fontWeight: 700, fontFamily: "Georgia,serif",
          cursor: busy ? "not-allowed" : "pointer",
        }}>
          {busy ? "Logging in…" : "Log In"}
        </button>

        <p style={{ marginTop: 18, textAlign: "center", fontSize: 13, color: "#777", fontFamily: "Georgia,serif" }}>
          New here?{" "}
          <Link to="/signup" state={{ from }} style={{ color: "#c0392b", fontWeight: 700 }}>
            Create a profile
          </Link>
        </p>
      </form>

      {showForgot && (
        <ForgotPasswordModal onClose={() => setShowForgot(false)} />
      )}

      {/* ── Login success confirmation popup ─────────────────────────── */}
      {loggedInName && (
        <div
          onClick={() => navigate(from, { replace: true })}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 9999, padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff", borderRadius: 16, padding: "34px 30px",
              width: "100%", maxWidth: 380, textAlign: "center",
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
              borderTop: "5px solid #1a7a40", fontFamily: "Georgia,serif",
            }}
          >
            <div style={{
              width: 64, height: 64, borderRadius: "50%", margin: "0 auto 16px",
              background: "linear-gradient(135deg,#1a7a40,#27ae60)", color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34,
            }}>✓</div>
            <h2 style={{ margin: "0 0 8px", fontSize: 22, color: "#1a7a40", fontFamily: "'Merriweather',serif" }}>
              You're logged in!
            </h2>
            <p style={{ margin: "0 0 22px", color: "#666", fontSize: 14 }}>
              Welcome back, <strong style={{ color: "#8B0000" }}>{loggedInName}</strong>. Redirecting you to the home page…
            </p>
            <button
              type="button"
              onClick={() => navigate(from, { replace: true })}
              style={{
                width: "100%", padding: 12, border: "none", borderRadius: 8,
                background: "linear-gradient(135deg,#8B0000,#c0392b)", color: "#fff",
                fontSize: 15, fontWeight: 700, fontFamily: "Georgia,serif", cursor: "pointer",
              }}
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ForgotPasswordModal({ onClose }) {
  const [step, setStep] = useState(1); // 1: verify identity, 2: set new password, 3: done
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const field = {
    width: "100%", padding: "11px 13px", border: "1.5px solid #e0c8c8",
    borderRadius: 8, fontSize: 14, fontFamily: "Georgia, serif", outline: "none",
    marginTop: 6, boxSizing: "border-box",
  };
  const label = {
    fontSize: 12, fontWeight: 700, color: "#8B0000",
    textTransform: "uppercase", letterSpacing: 0.8,
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const token = await verifyResetIdentity(username.trim(), phone.trim());
      setResetToken(token);
      setStep(2);
    } catch (err) {
      setError(err.message || "Could not verify identity");
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    if (newPwd !== confirmPwd) {
      setError("Passwords do not match");
      return;
    }
    if (newPwd.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setBusy(true);
    try {
      await resetPassword(resetToken, newPwd);
      setStep(3);
    } catch (err) {
      setError(err.message || "Could not reset password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 9999, padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff", borderRadius: 16, padding: "30px 28px",
          width: "100%", maxWidth: 420, position: "relative",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{
            position: "absolute", top: 12, right: 14, background: "none",
            border: "none", fontSize: 24, color: "#999", cursor: "pointer",
            lineHeight: 1,
          }}
        >
          ×
        </button>

        <h2 style={{
          margin: "0 0 4px", fontSize: 22, color: "#8B0000",
          fontFamily: "'Merriweather',serif", textAlign: "center",
        }}>
          {step === 3 ? "All Done" : "Reset Password"}
        </h2>
        <p style={{ margin: "0 0 22px", textAlign: "center", color: "#999", fontSize: 13, fontFamily: "Georgia,serif" }}>
          {step === 1 && "Verify your identity to continue"}
          {step === 2 && "Choose a new password"}
          {step === 3 && "Your password has been updated"}
        </p>

        {error && (
          <div style={{
            background: "#fdecea", color: "#c0392b", padding: "10px 14px",
            borderRadius: 8, fontSize: 13, marginBottom: 16, fontFamily: "Georgia,serif",
          }}>
            {error}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleVerify}>
            <div style={{ marginBottom: 16 }}>
              <span style={label}>Username</span>
              <input style={field} type="text" value={username} autoFocus
                onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div style={{ marginBottom: 22 }}>
              <span style={label}>Registered phone</span>
              <input style={field} type="tel" value={phone} placeholder="10-digit mobile number"
                onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <button type="submit" disabled={busy} style={primaryBtn(busy)}>
              {busy ? "Verifying…" : "Verify"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleReset}>
            <div style={{ marginBottom: 16 }}>
              <span style={label}>New password</span>
              <input style={field} type="password" value={newPwd} autoFocus
                onChange={(e) => setNewPwd(e.target.value)} required />
            </div>
            <div style={{ marginBottom: 22 }}>
              <span style={label}>Confirm new password</span>
              <input style={field} type="password" value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)} required />
            </div>
            <button type="submit" disabled={busy} style={primaryBtn(busy)}>
              {busy ? "Updating…" : "Update Password"}
            </button>
          </form>
        )}

        {step === 3 && (
          <button type="button" onClick={onClose} style={primaryBtn(false)}>
            Back to Login
          </button>
        )}
      </div>
    </div>
  );
}

function primaryBtn(busy) {
  return {
    width: "100%", padding: 13, border: "none", borderRadius: 8,
    background: busy ? "#c9837b" : "linear-gradient(135deg,#8B0000,#c0392b)",
    color: "#fff", fontSize: 15, fontWeight: 700, fontFamily: "Georgia,serif",
    cursor: busy ? "not-allowed" : "pointer",
  };
}
