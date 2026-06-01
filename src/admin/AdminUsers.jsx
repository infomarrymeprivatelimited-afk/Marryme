import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getUsers, updateUser, deleteUser, resetUserPassword } from "./adminApi";

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : "—");

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // user object or null
  const [editForm, setEditForm] = useState({});
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);

  // Points management
  const [pointsUser, setPointsUser] = useState(null);   // user being credited
  const [pointsAmount, setPointsAmount] = useState("");
  const [pointsNote, setPointsNote] = useState("");
  const [pointsBusy, setPointsBusy] = useState(false);
  const [pointsError, setPointsError] = useState("");
  const [txnUser, setTxnUser] = useState(null);          // user whose ledger is open
  const [txns, setTxns] = useState([]);
  const [txnLoading, setTxnLoading] = useState(false);

  const guard = (err) => {
    if (err.unauthorized) navigate("/admin/login", { replace: true });
    return err;
  };

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    getUsers({ q, page, limit: 20 })
      .then((data) => {
        setUsers(data.users);
        setMeta({ total: data.total, page: data.page, pages: data.pages });
      })
      .catch((err) => { guard(err); setError(err.message); })
      .finally(() => setLoading(false));
  }, [q, page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => { e.preventDefault(); setPage(1); load(); };

  const openEdit = (user) => {
    setEditing(user);
    setEditForm({
      username: user.username || "",
      name: user.name || "",
      phone: user.phone || "",
      createdFor: user.createdFor || "",
    });
    setEditError("");
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setEditError("");
    setSaving(true);
    try {
      await updateUser(editing.id, editForm);
      setEditing(null);
      load();
    } catch (err) {
      guard(err);
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (user) => {
    const pwd = window.prompt(`Enter a new password for "${user.username}" (min 6 characters):`);
    if (pwd === null) return;
    if (pwd.length < 6) { alert("Password must be at least 6 characters."); return; }
    try {
      await resetUserPassword(user.id, pwd);
      alert(`Password reset for "${user.username}".`);
    } catch (err) {
      guard(err);
      alert(err.message);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete user "${user.username}"? This cannot be undone.`)) return;
    try {
      await deleteUser(user.id);
      load();
    } catch (err) {
      guard(err);
      alert(err.message);
    }
  };

  const openPoints = (user) => {
    setPointsUser(user);
    setPointsAmount("");
    setPointsNote("");
    setPointsError("");
  };

  const savePoints = async (e) => {
    e.preventDefault();
    const amt = parseInt(pointsAmount, 10);
    if (!Number.isInteger(amt) || amt === 0) {
      setPointsError("Enter a non-zero whole number (use a minus sign to deduct).");
      return;
    }
    setPointsBusy(true);
    setPointsError("");
    try {
      await addUserPoints(pointsUser.id, amt, pointsNote);
      setPointsUser(null);
      load();
    } catch (err) {
      guard(err);
      setPointsError(err.message);
    } finally {
      setPointsBusy(false);
    }
  };

  const openTxns = async (user) => {
    setTxnUser(user);
    setTxns([]);
    setTxnLoading(true);
    try {
      const data = await getUserTransactions(user.id);
      setTxns(data.transactions || []);
    } catch (err) {
      guard(err);
      alert(err.message);
    } finally {
      setTxnLoading(false);
    }
  };

  return (
    <>
      <h1 className="admin-page-title">Users ({meta.total})</h1>

      <form className="admin-toolbar" onSubmit={handleSearch}>
        <input
          className="admin-input"
          placeholder="Search username, name, phone…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ minWidth: 260 }}
        />
        <button className="admin-btn" type="submit">Search</button>
      </form>

      {error && <div className="admin-msg admin-msg-error">{error}</div>}

      {loading ? (
        <div className="admin-loading">Loading users…</div>
      ) : users.length === 0 ? (
        <div className="admin-empty">No users found.</div>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Profile For</th>
                  <th>Points</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.username}</strong></td>
                    <td>{u.name || "—"}</td>
                    <td>{u.phone ? `${u.countryCode || ""} ${u.phone}` : "—"}</td>
                    <td>{u.createdFor || "—"}</td>
                    <td><strong style={{ color: "#8B0000" }}>⭐ {u.points ?? 0}</strong></td>
                    <td>{fmtDate(u.createdAt)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button className="admin-btn admin-btn-sm" onClick={() => openPoints(u)} style={{ marginRight: 6 }}>
                        + Points
                      </button>
                      <button className="admin-btn admin-btn-sm admin-btn-ghost" onClick={() => openTxns(u)} style={{ marginRight: 6 }}>
                        History
                      </button>
                      <button className="admin-btn admin-btn-sm admin-btn-ghost"
                        onClick={() => openEdit(u)} style={{ marginRight: 6 }}>
                        Edit
                      </button>
                      <button className="admin-btn admin-btn-sm admin-btn-ghost"
                        onClick={() => handleResetPassword(u)} style={{ marginRight: 6 }}>
                        Reset Password
                      </button>
                      <button className="admin-btn admin-btn-sm admin-btn-danger"
                        onClick={() => handleDelete(u)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <button className="admin-btn admin-btn-ghost admin-btn-sm"
              disabled={meta.page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))}>
              ← Prev
            </button>
            <span>Page {meta.page} of {meta.pages}</span>
            <button className="admin-btn admin-btn-ghost admin-btn-sm"
              disabled={meta.page >= meta.pages} onClick={() => setPage((n) => n + 1)}>
              Next →
            </button>
          </div>
        </>
      )}

      {/* ── Edit user modal ── */}
      {editing && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
          onClick={() => setEditing(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveEdit}
            style={{ background: "#fff", borderRadius: 12, padding: 26, width: "100%", maxWidth: 420 }}
          >
            <h3 style={{ margin: "0 0 18px", color: "#8B0000" }}>Edit User</h3>

            {editError && <div className="admin-msg admin-msg-error">{editError}</div>}

            {[
              { key: "username", label: "Username" },
              { key: "name", label: "Name" },
              { key: "phone", label: "Phone" },
              { key: "createdFor", label: "Profile Created For" },
            ].map((f) => (
              <div className="admin-field" key={f.key} style={{ marginBottom: 14 }}>
                <label>{f.label}</label>
                <input
                  type="text"
                  value={editForm[f.key]}
                  onChange={(e) => setEditForm((s) => ({ ...s, [f.key]: e.target.value }))}
                />
              </div>
            ))}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
              <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="admin-btn" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Add / adjust points modal ── */}
      {pointsUser && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
          onClick={() => setPointsUser(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={savePoints}
            style={{ background: "#fff", borderRadius: 12, padding: 26, width: "100%", maxWidth: 400 }}
          >
            <h3 style={{ margin: "0 0 6px", color: "#8B0000" }}>Adjust Points</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#666" }}>
              {pointsUser.username} — current balance <strong>{pointsUser.points ?? 0}</strong> pts.
              Use a negative number to deduct.
            </p>

            {pointsError && <div className="admin-msg admin-msg-error">{pointsError}</div>}

            <div className="admin-field" style={{ marginBottom: 14 }}>
              <label>Amount (e.g. 100 or -10)</label>
              <input type="number" value={pointsAmount} autoFocus
                onChange={(e) => setPointsAmount(e.target.value)} />
            </div>
            <div className="admin-field" style={{ marginBottom: 14 }}>
              <label>Note (optional)</label>
              <input type="text" value={pointsNote} placeholder="Reason for adjustment"
                onChange={(e) => setPointsNote(e.target.value)} />
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
              <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setPointsUser(null)}>Cancel</button>
              <button type="submit" className="admin-btn" disabled={pointsBusy}>{pointsBusy ? "Saving…" : "Apply"}</button>
            </div>
          </form>
        </div>
      )}

      {/* ── Transactions history modal ── */}
      {txnUser && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
          onClick={() => setTxnUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 12, padding: 24, width: "100%", maxWidth: 560, maxHeight: "80vh", overflowY: "auto" }}
          >
            <h3 style={{ margin: "0 0 4px", color: "#8B0000" }}>Points History — {txnUser.username}</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#666" }}>Current balance: <strong>{txnUser.points ?? 0}</strong> pts</p>

            {txnLoading ? (
              <div className="admin-loading">Loading…</div>
            ) : txns.length === 0 ? (
              <div className="admin-empty">No transactions yet.</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr><th>Date</th><th>Type</th><th>Amount</th><th>Balance</th><th>Note</th></tr>
                </thead>
                <tbody>
                  {txns.map((t) => (
                    <tr key={t.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{fmtDate(t.createdAt)}</td>
                      <td>{t.type}</td>
                      <td style={{ color: t.amount >= 0 ? "#1a7a40" : "#c0392b", fontWeight: 700 }}>
                        {t.amount >= 0 ? `+${t.amount}` : t.amount}
                      </td>
                      <td>{t.balanceAfter}</td>
                      <td style={{ fontSize: 12, color: "#666" }}>{t.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setTxnUser(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
