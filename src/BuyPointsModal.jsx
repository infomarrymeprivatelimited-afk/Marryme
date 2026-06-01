import { useState } from "react";
import { buyPoints, getPoints } from "./userAuth";

// Mock top-up packages (no real payment — points are added instantly).
const PACKAGES = [
  { amount: 50,  price: "₹50" },
  { amount: 100, price: "₹100", popular: true },
  { amount: 250, price: "₹250" },
  { amount: 500, price: "₹500" },
];

/**
 * Points top-up modal. `intro` shows an optional message at the top
 * (e.g. "You need more points to view this contact"). `onBought` fires
 * after a successful purchase with the API response.
 */
export default function BuyPointsModal({ onClose, onBought, intro }) {
  const [busy, setBusy] = useState(null);   // amount currently processing
  const [done, setDone] = useState(null);   // { amount, balance } after success
  const [error, setError] = useState("");

  const handleBuy = async (amount) => {
    setError("");
    setBusy(amount);
    try {
      const data = await buyPoints(amount);
      setDone({ amount, balance: data.user?.points ?? getPoints() });
      onBought?.(data);
    } catch (err) {
      setError(err.message || "Purchase failed. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 10000, padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff", borderRadius: 16, padding: "28px 26px",
          width: "100%", maxWidth: 440, position: "relative",
          boxShadow: "0 24px 70px rgba(0,0,0,0.35)", fontFamily: "Georgia, serif",
          borderTop: "5px solid #8B0000",
        }}
      >
        <button
          type="button" onClick={onClose} aria-label="Close"
          style={{ position: "absolute", top: 12, right: 16, background: "none", border: "none", fontSize: 24, color: "#999", cursor: "pointer", lineHeight: 1 }}
        >×</button>

        {done ? (
          <div style={{ textAlign: "center" }}>
            <div style={{ width: 64, height: 64, borderRadius: "50%", margin: "4px auto 14px", background: "linear-gradient(135deg,#1a7a40,#27ae60)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>✓</div>
            <h2 style={{ margin: "0 0 8px", fontSize: 22, color: "#1a7a40", fontFamily: "'Merriweather',serif" }}>Points Added!</h2>
            <p style={{ margin: "0 0 22px", color: "#666", fontSize: 14 }}>
              <strong style={{ color: "#8B0000" }}>+{done.amount} points</strong> added. Your balance is now <strong>{done.balance} pts</strong>.
            </p>
            <button type="button" onClick={onClose} style={primaryBtn}>Done</button>
          </div>
        ) : (
          <>
            <h2 style={{ margin: "0 0 4px", fontSize: 22, color: "#8B0000", fontFamily: "'Merriweather',serif", textAlign: "center" }}>
              Buy Points
            </h2>
            <p style={{ margin: "0 0 6px", textAlign: "center", color: "#999", fontSize: 13 }}>
              Current balance: <strong style={{ color: "#8B0000" }}>{getPoints()} pts</strong>
            </p>
            {intro && (
              <div style={{ background: "#fff3e0", color: "#b35900", padding: "10px 14px", borderRadius: 8, fontSize: 13, margin: "8px 0 14px", textAlign: "center" }}>
                {intro}
              </div>
            )}
            {error && (
              <div style={{ background: "#fdecea", color: "#c0392b", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                {error}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 8 }}>
              {PACKAGES.map((pkg) => (
                <button
                  key={pkg.amount}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleBuy(pkg.amount)}
                  style={{
                    position: "relative", padding: "18px 12px", borderRadius: 12,
                    border: pkg.popular ? "2px solid #8B0000" : "1.5px solid #e0c8c8",
                    background: pkg.popular ? "linear-gradient(135deg,#fff8f8,#fff0f0)" : "#fff",
                    cursor: busy !== null ? "wait" : "pointer", textAlign: "center",
                    transition: "all 0.2s", opacity: busy !== null && busy !== pkg.amount ? 0.5 : 1,
                  }}
                >
                  {pkg.popular && (
                    <span style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", background: "#8B0000", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 10px", borderRadius: 10, letterSpacing: "0.04em" }}>
                      POPULAR
                    </span>
                  )}
                  <div style={{ fontSize: 26, fontWeight: 700, color: "#8B0000", fontFamily: "'Merriweather',serif" }}>
                    {busy === pkg.amount ? "…" : pkg.amount}
                  </div>
                  <div style={{ fontSize: 12, color: "#999", marginTop: 2 }}>points</div>
                  <div style={{ marginTop: 8, fontSize: 14, fontWeight: 700, color: "#1a7a40" }}>{pkg.price}</div>
                </button>
              ))}
            </div>

            <p style={{ marginTop: 16, textAlign: "center", fontSize: 11, color: "#bbb" }}>
              Demo top-up — points are added instantly without real payment.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const primaryBtn = {
  width: "100%", padding: 12, border: "none", borderRadius: 8,
  background: "linear-gradient(135deg,#8B0000,#c0392b)", color: "#fff",
  fontSize: 15, fontWeight: 700, fontFamily: "Georgia,serif", cursor: "pointer",
};
