import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProfiles, deleteProfile } from "./adminApi";

// Whole-years age from a date-of-birth value.
function age(dob) {
  if (!dob) return "—";
  const d = new Date(dob);
  if (isNaN(d.getTime())) return "—";
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return a;
}

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : "—");

export default function AdminProfiles() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [q, setQ] = useState("");
  const [gender, setGender] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    getProfiles({ q, gender, page, limit: 20 })
      .then((data) => {
        setProfiles(data.profiles);
        setMeta({ total: data.total, page: data.page, pages: data.pages });
      })
      .catch((err) => {
        if (err.unauthorized) navigate("/admin/login", { replace: true });
        else setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [q, gender, page, navigate]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    load();
  };

  const handleDelete = async (profile) => {
    if (!window.confirm(`Delete the profile of "${profile.name}"? This cannot be undone.`)) return;
    try {
      await deleteProfile(profile.id);
      load();
    } catch (err) {
      if (err.unauthorized) navigate("/admin/login", { replace: true });
      else alert(err.message);
    }
  };

  return (
    <>
      <h1 className="admin-page-title">Profiles ({meta.total})</h1>

      <form className="admin-toolbar" onSubmit={handleSearch}>
        <input
          className="admin-input"
          placeholder="Search name, phone, job, nativity…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ minWidth: 260 }}
        />
        <select
          className="admin-select"
          value={gender}
          onChange={(e) => { setGender(e.target.value); setPage(1); }}
        >
          <option value="">All genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
        </select>
        <button className="admin-btn" type="submit">Search</button>
      </form>

      {error && <div className="admin-msg admin-msg-error">{error}</div>}

      {loading ? (
        <div className="admin-loading">Loading profiles…</div>
      ) : profiles.length === 0 ? (
        <div className="admin-empty">No profiles found.</div>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Name</th>
                  <th>Gender</th>
                  <th>Age</th>
                  <th>Contact</th>
                  <th>Nativity</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.photo1 ? (
                        <img className="admin-thumb" src={p.photo1} alt={p.name} />
                      ) : (
                        <div className="admin-thumb" />
                      )}
                    </td>
                    <td><strong>{p.name}</strong></td>
                    <td>
                      <span className={`admin-pill ${p.gender === "Male" ? "admin-pill-male" : "admin-pill-female"}`}>
                        {p.gender || "—"}
                      </span>
                    </td>
                    <td>{age(p.dob)}</td>
                    <td>{p.contactNumber || "—"}</td>
                    <td>{p.nativity || "—"}</td>
                    <td>{fmtDate(p.createdAt)}</td>
                    <td>
                      <button
                        className="admin-btn admin-btn-sm admin-btn-ghost"
                        onClick={() => navigate(`/admin/profiles/${p.id}`)}
                        style={{ marginRight: 6 }}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-btn admin-btn-sm admin-btn-danger"
                        onClick={() => handleDelete(p)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <button
              className="admin-btn admin-btn-ghost admin-btn-sm"
              disabled={meta.page <= 1}
              onClick={() => setPage((n) => Math.max(1, n - 1))}
            >
              ← Prev
            </button>
            <span>Page {meta.page} of {meta.pages}</span>
            <button
              className="admin-btn admin-btn-ghost admin-btn-sm"
              disabled={meta.page >= meta.pages}
              onClick={() => setPage((n) => n + 1)}
            >
              Next →
            </button>
          </div>
        </>
      )}
    </>
  );
}
