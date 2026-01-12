import React, { useEffect, useMemo, useState } from "react";
import { apiClient } from "../api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { Link } from "react-router-dom";

function formatDateInput(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  return `${yyyy}-${mm}-${dd}`;
}

export default function OrganizerDashboard() {
  const api = useMemo(() => apiClient(), []);
  const [conferences, setConferences] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [reviewerCandidates, setReviewerCandidates] = useState([]);
  const [selectedReviewerIds, setSelectedReviewerIds] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [form, setForm] = useState({
    title: "New Conference",
    acronym: "CONF2026",
    location: "Bucharest",
    startDate: formatDateInput(new Date("2026-06-10")),
    endDate: formatDateInput(new Date("2026-06-12")),
    submissionDeadline: formatDateInput(new Date("2026-04-01")),
  });
  const [msg, setMsg] = useState(null);

  async function refreshConfs() {
    const r = await api.get("/api/conferences");
    setConferences(r.data.conferences);
  }

  useEffect(() => { refreshConfs().catch(() => {}); }, []);

  const ownedConfs = useMemo(() => conferences.filter(c => c.organizerId), [conferences]);

  useEffect(() => {
    if (!selectedId) return;
    api.get(`/api/conferences/${selectedId}/reviewers/candidates`)
      .then(r => setReviewerCandidates(r.data.reviewers))
      .catch(() => setReviewerCandidates([]));

    api.get(`/api/conferences/${selectedId}/submissions`)
      .then(r => setSubmissions(r.data.submissions))
      .catch(() => setSubmissions([]));
  }, [selectedId]);

  async function createConference(e) {
    e.preventDefault();
    setMsg(null);
    try {
      const payload = {
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
        submissionDeadline: new Date(form.submissionDeadline).toISOString(),
      };
      await api.post("/api/conferences", payload);
      setMsg({ type: "ok", text: "Conference created" });
      await refreshConfs();
    } catch (err) {
      setMsg({ type: "danger", text: err?.response?.data?.error || "Create failed" });
    }
  }

  async function assignReviewers() {
    setMsg(null);
    try {
      await api.post(`/api/conferences/${selectedId}/reviewers`, { reviewerIds: selectedReviewerIds.map(Number) });
      setMsg({ type: "ok", text: "Reviewers assigned" });
      await refreshConfs();
      const r = await api.get(`/api/conferences/${selectedId}/submissions`);
      setSubmissions(r.data.submissions);
    } catch (err) {
      setMsg({ type: "danger", text: err?.response?.data?.error || "Assign failed" });
    }
  }

  const selectedConf = useMemo(() => conferences.find(c => c.id === Number(selectedId)), [conferences, selectedId]);

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="bd">
          <h1 className="h1">Organizer Dashboard</h1>
          <p className="h2">Creează conferințe, alocă revieweri, monitorizează articolele.</p>
          {msg && <div className={`badge ${msg.type === "ok" ? "ok" : "danger"}`}>{msg.text}</div>}
        </div>
      </div>

      <div className="grid two">
        <div className="card">
          <div className="bd">
            <h2 className="h1">Creează conferință</h2>
            <form onSubmit={createConference} className="form-row">
              <div>
                <label>Title</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label>Acronym</label>
                <input value={form.acronym} onChange={e => setForm({ ...form, acronym: e.target.value })} />
              </div>
              <div>
                <label>Location</label>
                <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>

              <div className="grid two">
                <div>
                  <label>Start date</label>
                  <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div>
                  <label>End date</label>
                  <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
                </div>
              </div>

              <div>
                <label>Submission deadline</label>
                <input type="date" value={form.submissionDeadline} onChange={e => setForm({ ...form, submissionDeadline: e.target.value })} />
              </div>

              <button className="btn primary" type="submit">Create</button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="bd">
            <h2 className="h1">Conferințele mele</h2>
            <p className="small">Selectează o conferință pentru a aloca revieweri și a vedea articolele.</p>

            <select value={selectedId || ""} onChange={e => setSelectedId(Number(e.target.value) || null)}>
              <option value="">-- select --</option>
              {conferences.map(c => (
                <option key={c.id} value={c.id}>
                  {c.acronym} – {c.title}
                </option>
              ))}
            </select>

            {selectedConf && (
              <>
                <div className="hr" />
                <div className="small">
                  <div><strong>{selectedConf.title}</strong> ({selectedConf.acronym})</div>
                  <div>{selectedConf.location} · {new Date(selectedConf.startDate).toLocaleDateString()} – {new Date(selectedConf.endDate).toLocaleDateString()}</div>
                  <div>Deadline: {new Date(selectedConf.submissionDeadline).toLocaleDateString()}</div>
                </div>

                <div className="hr" />
                <h3 style={{ margin: 0 }}>Alocă revieweri</h3>
                <div className="small">Alege 2+ revieweri. La submit se vor alege automat 2.</div>

                <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                  {reviewerCandidates.map(r => (
                    <label key={r.id} className="pill" style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <input
                        type="checkbox"
                        checked={selectedReviewerIds.includes(r.id)}
                        onChange={(e) => {
                          setSelectedReviewerIds(prev => e.target.checked ? [...prev, r.id] : prev.filter(x => x !== r.id));
                        }}
                      />
                      <span>{r.name} <span className="small">({r.email})</span></span>
                    </label>
                  ))}
                  {!reviewerCandidates.length && <div className="small">Nu există revieweri în sistem (creează cont REVIEWER).</div>}
                </div>

                <div style={{ marginTop: 10 }}>
                  <button className="btn primary" onClick={assignReviewers} disabled={!selectedReviewerIds.length}>
                    Assign selected
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {selectedConf && (
        <div className="card">
          <div className="bd">
            <h2 className="h1">Monitorizare articole</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Paper</th>
                  <th>Author</th>
                  <th>Status</th>
                  <th>Reviewers</th>
                  <th>Latest</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map(s => (
                  <tr key={s.id}>
                    <td>
                      <Link to={`/submissions/${s.id}`}>{s.title}</Link>
                      <div className="small">{s.conference?.acronym || selectedConf.acronym}</div>
                    </td>
                    <td className="small">{s.author?.name}<br />{s.author?.email}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className="small">
                      {s.assignments.map(a => (
                        <div key={a.id}>
                          {a.reviewer?.name} · <span className="small">{a.reviews?.[0]?.status || "—"}</span>
                        </div>
                      ))}
                    </td>
                    <td className="small">
                      v{s.versions?.[0]?.versionNumber || "—"}
                      <div className="small">{new Date(s.createdAt).toLocaleString()}</div>
                    </td>
                  </tr>
                ))}
                {!submissions.length && (
                  <tr><td colSpan="5" className="small">Nu există articole trimise încă.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
