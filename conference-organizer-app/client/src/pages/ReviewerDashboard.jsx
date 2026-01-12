import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";

export default function ReviewerDashboard() {
  const api = useMemo(() => apiClient(), []);
  const [assignments, setAssignments] = useState([]);
  const [msg, setMsg] = useState(null);

  async function refresh() {
    const r = await api.get("/api/reviewer/assignments");
    setAssignments(r.data.assignments);
  }

  useEffect(() => { refresh().catch(() => {}); }, []);

  async function submitReview(assignmentId, status, feedback) {
    setMsg(null);
    try {
      await api.post(`/api/reviewer/assignments/${assignmentId}/review`, { status, feedback });
      setMsg({ type: "ok", text: "Review submitted" });
      await refresh();
    } catch (err) {
      setMsg({ type: "danger", text: err?.response?.data?.error || "Review failed" });
    }
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="bd">
          <h1 className="h1">Reviewer Dashboard</h1>
          <p className="h2">Vezi articolele alocate și trimite review (approve / revision).</p>
          {msg && <div className={`badge ${msg.type === "ok" ? "ok" : "danger"}`}>{msg.text}</div>}
        </div>
      </div>

      <div className="card">
        <div className="bd">
          <table className="table">
            <thead>
              <tr>
                <th>Paper</th>
                <th>Conference</th>
                <th>Author</th>
                <th>Status</th>
                <th>Latest</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map(a => (
                <ReviewerRow key={a.id} assignment={a} onSubmit={submitReview} />
              ))}
              {!assignments.length && <tr><td colSpan="6" className="small">Nu ai assignment-uri încă.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ReviewerRow({ assignment, onSubmit }) {
  const sub = assignment.submission;
  const latestVersion = sub?.versions?.[0];
  const [feedback, setFeedback] = useState("");

  const lastMyReview = (assignment.reviews || [])[0];

  return (
    <tr>
      <td>
        <Link to={`/submissions/${sub.id}`}>{sub.title}</Link>
        <div className="small">DOI: {sub.doi || "—"}</div>
      </td>
      <td className="small">{sub.conference?.acronym}</td>
      <td className="small">{sub.author?.name}<br />{sub.author?.email}</td>
      <td><StatusBadge status={sub.status} /></td>
      <td className="small">v{latestVersion?.versionNumber || "—"}</td>
      <td>
        <div className="small">Last: {lastMyReview ? `${lastMyReview.status}` : "—"}</div>
        <textarea value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Feedback..." style={{ marginTop: 8 }} />
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <button className="btn ok" onClick={() => onSubmit(assignment.id, "APPROVED", feedback || "Approved.")}>
            Approve
          </button>
          <button className="btn danger" onClick={() => onSubmit(assignment.id, "REVISION_REQUESTED", feedback || "Please revise.")}>
            Request revision
          </button>
        </div>
      </td>
    </tr>
  );
}
