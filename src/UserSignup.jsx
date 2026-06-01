import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { registerUser, isUserLoggedIn } from "./userAuth";

// Turn a display name into a clean username suggestion:
// lower-case, letters/numbers only, spaces collapsed.
const toUsername = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20);

export default function UserSignup() {
  const navigate = useNavigate();
  const location = useLocation();
  // Page the user was originally headed to; fall back to home.
  const from = location.state?.from || "/";
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Once the user edits the username by hand, stop auto-filling it.
  const [usernameEdited, setUsernameEdited] = useState(false);

  // Already signed in? Go to the intended page (or home).
  if (isUserLoggedIn()) {
    navigate(from, { replace: true });
    return null;
  }

  const handleNameChange = (e) => {
    const value = e.target.value;
    setName(value);
    if (!usernameEdited) setUsername(toUsername(value));
  };

  const handleUsernameChange = (e) => {
    setUsernameEdited(true);
    setUsername(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await registerUser({
        name: name.trim(),
        username: username.trim(),
        phone: phone.trim(),
        password,
      });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Sign up failed");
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
          Create a Profile
        </h1>
        <p style={{ margin: "0 0 24px", textAlign: "center", color: "#999", fontSize: 13, fontFamily: "Georgia,serif" }}>
          Join MarryMe to find your perfect match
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
          <span style={label}>Name</span>
          <input style={field} type="text" value={name} autoFocus
            onChange={handleNameChange} required />
        </div>
        <div style={{ marginBottom: 16 }}>
          <span style={label}>Phone Number</span>
          <input style={field} type="tel" value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ""))}
            maxLength={10} required />
        </div>
        <div style={{ marginBottom: 16 }}>
          <span style={label}>Username</span>
          <input style={field} type="text" value={username}
            onChange={handleUsernameChange} required minLength={3} />
        </div>
        <div style={{ marginBottom: 22 }}>
          <span style={label}>Password</span>
          <input style={field} type="password" value={password}
            onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        </div>

        <button type="submit" disabled={busy} style={{
          width: "100%", padding: 13, border: "none", borderRadius: 8,
          background: busy ? "#c9837b" : "linear-gradient(135deg,#8B0000,#c0392b)",
          color: "#fff", fontSize: 15, fontWeight: 700, fontFamily: "Georgia,serif",
          cursor: busy ? "not-allowed" : "pointer",
        }}>
          {busy ? "Creating profile…" : "Create Profile"}
        </button>

        <p style={{ marginTop: 18, textAlign: "center", fontSize: 13, color: "#777", fontFamily: "Georgia,serif" }}>
          Already have an account?{" "}
          <Link to="/login" state={{ from }} style={{ color: "#c0392b", fontWeight: 700 }}>
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
