import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiClient, getUser } from "../api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";

export default function SubmissionDetails() {
  const { id } = useParams();
  const api = useMemo(() => apiClient(), []);
  const nav = useNavigate();
  const user = getUser();

  const [sub, setSub] = useState(null);
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState(null);

  async function load() {
    const r = await api.get(`/api/submissions/${id}`);
    setSub(r.data.submission);
  }

  useEffect(() => { load().catch(() => setSub(null)); }, [id]);

  async function downloadLatest() {
    try {
      const r = await api.get(`/api/submissions/${id}/download`, { responseType: "blob" });
      const blob = new Blob([r.data], { type: r.headers["content-type"] || "application/pdf" });

      // Try to extract filename from Content-Disposition
      const cd = r.headers["content-disposition"] || "";
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match?.[1] || `submission_${id}.pdf`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      setMsg({ type: "danger", text: "Download failed (maybe forbidden)." });
    }
  }

  async function uploadNewVersion(e) {
    e.preventDefault();
    setMsg(null);
    try {
      const fd = new FormData();
      if (file) fd.append("file", file);
      await api.post(`/api/submissions/${id}/version`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setMsg({ type: "ok", text: "New version uploaded" });
      setFile(null);
      await load();
    } catch (err) {
      setMsg({ type: "danger", text: err?.response?.data?.error || "Upload failed" });
    }
  }

  if (!sub) {
    return (
      <div className="card">
        <div className="bd">
          <h1 className="h1">Submission</h1>
          <p className="h2">Not found or forbidden.</p>
          <button className="btn" onClick={() => nav(-1)}>Back</button>
        </div>
      </div>
    );
  }

  const latest = sub.versions?.[0];
  const isAuthor = user?.role === "AUTHOR" && user?.id === sub.authorId;

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="bd">
          <h1 className="h1">{sub.title}</h1>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <StatusBadge status={sub.status} />
            <span className="badge">Conference: {sub.conference?.acronym}</span>
            <span className="badge">Author: {sub.author?.name}</span>
            <span className="badge">DOI: {sub.doi || "—"}</span>
          </div>

          <div className="hr" />
          <div className="small"><strong>Abstract:</strong></div>
          <div className="small" style={{ lineHeight: 1.5 }}>{sub.abstract}</div>

          <div className="hr" />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" onClick={downloadLatest}>Download latest PDF (v{latest?.versionNumber || "—"})</button>
          </div>

          {msg && <div style={{ marginTop: 12 }} className={`badge ${msg.type === "ok" ? "ok" : "danger"}`}>{msg.text}</div>}
        </div>
      </div>

      <div className="grid two">
        <div className="card">
          <div className="bd">
            <h2 className="h1">Versions</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>File</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {(sub.versions || []).map(v => (
                  <tr key={v.id}>
                    <td>v{v.versionNumber}</td>
                    <td className="small">{v.originalFileName}</td>
                    <td className="small">{new Date(v.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="bd">
            <h2 className="h1">Reviews</h2>
            {(sub.assignments || []).map(a => (
              <div key={a.id} className="card" style={{ marginBottom: 12 }}>
                <div className="bd">
                  <div className="small"><strong>Reviewer:</strong> {a.reviewer?.name} ({a.reviewer?.email})</div>
                  <div className="hr" />
                  {(a.reviews || []).length ? (
                    (a.reviews || []).map(r => (
                      <div key={r.id} style={{ marginBottom: 10 }}>
                        <div><span className="badge">{r.status}</span></div>
                        <div className="small" style={{ marginTop: 6 }}>{r.feedback}</div>
                        <div className="small" style={{ marginTop: 6 }}>{new Date(r.createdAt).toLocaleString()}</div>
                      </div>
                    ))
                  ) : (
                    <div className="small">No reviews yet.</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {isAuthor && (
        <div className="card">
          <div className="bd">
            <h2 className="h1">Upload new version</h2>
            <p className="small">După feedback, poți încărca o versiune nouă. Statusul revine la PENDING_REVIEW.</p>
            <form onSubmit={uploadNewVersion} className="form-row">
              <div>
                <label>PDF file</label>
                <input type="file" accept="application/pdf" onChange={e => setFile(e.target.files?.[0] || null)} />
              </div>
              <button className="btn primary" type="submit" disabled={!file}>Upload</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
