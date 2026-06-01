import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getProfile, updateProfile } from "./adminApi";

// Field layout for the edit form.
const SECTIONS = [
  { title: "Personal", fields: ["name", "gender", "dob", "birthHour", "birthMin", "birthAmPm", "placeBirth", "nativity", "motherTongue", "maritalStatus"] },
  { title: "Physical", fields: ["height", "weight", "bloodGroup", "diet", "disability", "complexion"] },
  { title: "Education & Job", fields: ["qualification", "job", "placeJob", "incomeMonth"] },
  { title: "Astrology", fields: ["caste", "subCaste", "gothram", "star", "raasi", "padam", "laknam"] },
  { title: "Family", fields: ["fatherName", "fatherJob", "motherName", "motherJob"] },
  { title: "Partner Preference", fields: ["partnerQualification", "partnerJob", "partnerAgeFrom", "partnerAgeTo", "partnerCaste", "partnerSubCaste", "partnerDiet", "partnerOtherRequirement"] },
  { title: "Contact", fields: ["contactPerson", "contactNumber", "permanentAddress", "presentAddress", "others"] },
];
const TEXTAREAS = new Set(["permanentAddress", "presentAddress", "others", "partnerOtherRequirement"]);
const PHOTO_FIELDS = ["photo1", "photo2", "photo3", "rasiPhoto", "amsamPhoto"];

// "partnerAgeFrom" → "Partner Age From"
const humanize = (key) =>
  key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

export default function AdminProfileEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [photos, setPhotos] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile(id)
      .then((data) => {
        const p = data.profile;
        // dob → YYYY-MM-DD for the date input.
        const next = {};
        SECTIONS.forEach((s) => s.fields.forEach((f) => {
          next[f] = f === "dob" && p[f] ? String(p[f]).slice(0, 10) : (p[f] ?? "");
        }));
        setForm(next);
        setPhotos(Object.fromEntries(PHOTO_FIELDS.map((f) => [f, p[f]])));
      })
      .catch((err) => {
        if (err.unauthorized) navigate("/admin/login", { replace: true });
        else setError(err.message);
      });
  }, [id, navigate]);

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await updateProfile(id, form);
      setMessage("Profile saved successfully.");
      window.scrollTo(0, 0);
    } catch (err) {
      if (err.unauthorized) navigate("/admin/login", { replace: true });
      else setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (error && !form) return <div className="admin-msg admin-msg-error">{error}</div>;
  if (!form) return <div className="admin-loading">Loading profile…</div>;

  return (
    <form onSubmit={handleSave}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <h1 className="admin-page-title" style={{ marginBottom: 0 }}>
          Edit: {form.name || "Profile"}
        </h1>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" className="admin-btn admin-btn-ghost" onClick={() => navigate("/admin/profiles")}>
            ← Back
          </button>
          <button type="submit" className="admin-btn" disabled={saving}>
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      <div style={{ height: 18 }} />

      {error && <div className="admin-msg admin-msg-error">{error}</div>}
      {message && <div className="admin-msg admin-msg-success">{message}</div>}

      {SECTIONS.map((section) => (
        <div className="admin-form-section" key={section.title}>
          <h3>{section.title}</h3>
          <div className="admin-form-grid">
            {section.fields.map((field) => (
              <div className="admin-field" key={field} style={TEXTAREAS.has(field) ? { gridColumn: "1 / -1" } : undefined}>
                <label>{humanize(field)}</label>
                {TEXTAREAS.has(field) ? (
                  <textarea
                    rows={2}
                    value={form[field]}
                    onChange={(e) => setField(field, e.target.value)}
                  />
                ) : (
                  <input
                    type={field === "dob" ? "date" : "text"}
                    value={form[field]}
                    onChange={(e) => setField(field, e.target.value)}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="admin-form-section">
        <h3>Photos (read-only)</h3>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {PHOTO_FIELDS.filter((f) => photos[f]).map((f) => (
            <div key={f} style={{ textAlign: "center" }}>
              <img
                src={photos[f]}
                alt={f}
                style={{ width: 110, height: 110, objectFit: "cover", borderRadius: 8, border: "1px solid #ddd" }}
              />
              <div style={{ fontSize: 11, color: "#888", marginTop: 4 }}>{humanize(f)}</div>
            </div>
          ))}
          {PHOTO_FIELDS.every((f) => !photos[f]) && (
            <div style={{ color: "#aaa" }}>No photos uploaded.</div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 30 }}>
        <button type="submit" className="admin-btn" disabled={saving}>
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
