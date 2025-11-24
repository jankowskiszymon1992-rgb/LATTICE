import React, { useEffect, useState } from "react";
import { fetchJobAds, createJobAd, deleteJobAd } from "../api/jobAds";

export default function JobAds({ lastJobAdFromAi }) {
  const userId = "demo-user-001";
  const [ads, setAds] = useState([]);
  const [error, setError] = useState(null);

  const [type, setType] = useState("employee");
  const [role, setRole] = useState("Elektryk");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  async function loadAds() {
    try {
      setError(null);
      const data = await fetchJobAds(userId);
      setAds(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAds();
  }, []);

  useEffect(() => {
    if (lastJobAdFromAi) {
      setType(lastJobAdFromAi.type);
      setRole(lastJobAdFromAi.role || "Elektryk");
      setLocation(lastJobAdFromAi.location || "");
      setEmploymentType(lastJobAdFromAi.employment_type || "");
      setTitle(lastJobAdFromAi.title || "");
      setBody(lastJobAdFromAi.body || "");
    }
  }, [lastJobAdFromAi]);

  async function handleSave(e) {
    e.preventDefault();
    try {
      await createJobAd(userId, {
        type,
        role,
        location: location || null,
        employment_type: employmentType || null,
        title,
        body,
      });
      await loadAds();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteJobAd(userId, id);
      await loadAds();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page page--job-ads">
      <h1>Ogłoszenia / podwykonawcy</h1>
      {error && <div className="page__error">{error}</div>}

      <section className="jobads-section">
        <h2>Nowe ogłoszenie</h2>
        <form className="jobads-form" onSubmit={handleSave}>
          <label>
            Typ:
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="employee">Pracownik</option>
              <option value="subcontractor">Podwykonawca / firma</option>
            </select>
          </label>
          <input
            type="text"
            placeholder="Rola (np. Elektryk)"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
          <input
            type="text"
            placeholder="Lokalizacja"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <input
            type="text"
            placeholder="Forma (UoP / B2B / zlecenie)"
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
          />
          <input
            type="text"
            placeholder="Tytuł ogłoszenia"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            rows={8}
            placeholder="Treść ogłoszenia"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button type="submit">Zapisz ogłoszenie</button>
        </form>
      </section>

      <section className="jobads-section">
        <h2>Twoje ogłoszenia</h2>
        <ul className="jobads-list">
          {ads.map((a) => (
            <li key={a.id} className="jobads-list__item">
              <div>
                <strong>[{a.type === "employee" ? "Pracownik" : "Podwykonawca"}]</strong>{" "}
                {a.title}
                {a.location && <> – {a.location}</>}
              </div>
              <pre>{a.body}</pre>
              <button type="button" onClick={() => handleDelete(a.id)}>
                Usuń
              </button>
            </li>
          ))}
          {ads.length === 0 && <li>Brak ogłoszeń.</li>}
        </ul>
      </section>
    </div>
  );
}
