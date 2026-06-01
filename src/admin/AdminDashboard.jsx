import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStats } from "./adminApi";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStats()
      .then((data) => setStats(data.stats))
      .catch((err) => {
        if (err.unauthorized) navigate("/admin/login", { replace: true });
        else setError(err.message);
      });
  }, [navigate]);

  const tiles = stats
    ? [
        { label: "Total Profiles", value: stats.total },
        { label: "Grooms (Male)", value: stats.male },
        { label: "Brides (Female)", value: stats.female },
        { label: "New — last 7 days", value: stats.last7 },
        { label: "New — last 30 days", value: stats.last30 },
      ]
    : [];

  return (
    <>
      <h1 className="admin-page-title">Dashboard</h1>

      {error && <div className="admin-msg admin-msg-error">{error}</div>}

      {!stats && !error && <div className="admin-loading">Loading stats…</div>}

      {stats && (
        <div className="admin-stats">
          {tiles.map((t) => (
            <div className="admin-stat-card" key={t.label}>
              <div className="admin-stat-value">{t.value}</div>
              <div className="admin-stat-label">{t.label}</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
