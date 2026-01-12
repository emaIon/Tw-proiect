import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";

export default function AuthorDashboard() {
  const api = useMemo(() => apiClient(), []);
  const [conferences, setConferences] = useState([]);
  const [mySubs, setMySubs] = useState([]);
  const [selectedConfId, setSelectedConfId] = useState("");
  const [doi, setDoi] = useState("");
  const [title, setTitle] = useState("");
  const [abstract, setAbstract] = useState("");
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState(null);

  async function refresh() {
    const [c, s] = await Promise.all([
      api.get("/api/conferences"),
      api.get("/api/submissions/my"),
    ]);
    setConferences(c.data.conferences);
    setMySubs(s.data.submissions);
  }

  useEffect(() => { refresh().catch(() => {}); }, []);

  async function registerToConf(confId) {
    setMsg(null);
    try {
      await api.post(`/api/conferences/${confId}/register`);
      setMsg({ type: "ok", text: "Registered to conference" });
    } catch (err) {
      setMsg({ type: "danger", text: err?.response?.data?.error || "Register failed" });
    }
  }

  async function fetchFromCrossref() {
    setMsg(null);
    if (!doi) return;
    try {
      const r = await api.get(`/api/external/crossref/works/${encodeURIComponent(doi)}`);
      const message = r.data.data?.message;
      const t = Array.isArray(message?.title) ? message.title[0] : (message?.title || "");
      setTitle(t || title);
      // abstract from crossref can be HTML-ish; keep as plain text
      const abs = (message?.abstract || "").replace(/<[^>]+>/g, "").trim();
      if (abs) setAbstract(abs);
      setMsg({ type: "ok", text: "Fetched DOI metadata from Crossref" });
    } catch (err) {
      setMsg({ type: "danger", text: err?.response?.data?.error || "Crossref fetch failed" });
    }
  }

  async function submitPaper(e) {
    e.preventDefault();
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("conferenceId", String(selectedConfId));
      fd.append("title", title);
      fd.append("abstract", abstract);
      if (doi) fd.append("doi", doi);
      if (file) fd.append("file", file);

      await api.post("/api/submissions", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setMsg({ type: "ok", text: "Submission created (reviewers auto-assigned)" });
      setTitle(""); setAbstract(""); setDoi(""); setFile(null);
      await refresh();
    } catch (err) {
      setMsg({ type: "danger", text: err?.response?.data?.error || "Submit failed" });
    }
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="bd">
          <h1 className="h1">Author Dashboard</h1>
          <p className="h2">Înregistrează-te la conferințe și trimite articole.</p>
          {msg && <div className={`badge ${msg.type === "ok" ? "ok" : "danger"}`}>{msg.text}</div>}
        </div>
      </div>

      <div className="grid two">
        <div className="card">
          <div className="bd">
            <h2 className="h1">Conferințe disponibile</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Acronym</th>
                  <th>Title</th>
                  <th>Deadline</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {conferences.map(c => (
                  <tr key={c.id}>
                    <td>{c.acronym}</td>
                    <td>{c.title}<div className="small">{c.location}</div></td>
                    <td className="small">{new Date(c.submissionDeadline).toLocaleDateString()}</td>
                    <td>
                      <button className="btn" onClick={() => registerToConf(c.id)}>Register</button>
                    </td>
                  </tr>
                ))}
                {!conferences.length && <tr><td colSpan="4" className="small">No conferences.</td></tr>}
              </tbody>
            </table>
            <div className="small" style={{ marginTop: 10 }}>
              Notă: trebuie să te înregistrezi la conferință înainte de submit.
            </div>
          </div>
        </div>

        <div className="card">
          <div className="bd">
            <h2 className="h1">Trimite articol</h2>
            <p className="small">La trimitere se alocă automat 2 revieweri (dintre cei asignați conferinței).</p>

            <form onSubmit={submitPaper} className="form-row">
              <div>
                <label>Conference</label>
                <select value={selectedConfId} onChange={e => setSelectedConfId(e.target.value)}>
                  <option value="">-- select --</option>
                  {conferences.map(c => <option key={c.id} value={c.id}>{c.acronym} – {c.title}</option>)}
                </select>
              </div>

              <div className="grid two">
                <div>
                  <label>DOI (optional)</label>
                  <input value={doi} onChange={e => setDoi(e.target.value)} placeholder="10.xxxx/xxxxx" />
                </div>
                <div style={{ display: "flex", alignItems: "end" }}>
                  <button className="btn" type="button" onClick={fetchFromCrossref} disabled={!doi}>Fetch from Crossref</button>
                </div>
              </div>

              <div>
                <label>Title</label>
                <input value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div>
                <label>Abstract</label>
                <textarea value={abstract} onChange={e => setAbstract(e.target.value)} />
              </div>

              <div>
                <label>PDF file</label>
                <input type="file" accept="application/pdf" onChange={e => setFile(e.target.files?.[0] || null)} />
              </div>

              <button className="btn primary" type="submit" disabled={!selectedConfId || !title || !abstract || !file}>
                Submit
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="bd">
          <h2 className="h1">Articolele mele</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Paper</th>
                <th>Conference</th>
                <th>Status</th>
                <th>Latest version</th>
                <th>Feedback</th>
              </tr>
            </thead>
            <tbody>
              {mySubs.map(s => (
                <tr key={s.id}>
                  <td><Link to={`/submissions/${s.id}`}>{s.title}</Link></td>
                  <td className="small">{s.conference?.acronym}</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td className="small">v{s.versions?.[0]?.versionNumber || "—"}</td>
                  <td className="small">
                    {s.assignments.flatMap(a => a.reviews || []).slice(0, 2).map((r, idx) => (
                      <div key={idx}>
                        <strong>{r.status}</strong>: {r.feedback}
                      </div>
                    ))}
                    {!s.assignments.flatMap(a => a.reviews || []).length && "—"}
                  </td>
                </tr>
              ))}
              {!mySubs.length && <tr><td colSpan="5" className="small">Niciun articol încă.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
