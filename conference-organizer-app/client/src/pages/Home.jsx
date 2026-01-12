import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient, getUser } from "../api.js";

export default function Home() {
  const [conferences, setConferences] = useState([]);
  const user = getUser();

  useEffect(() => {
    apiClient().get("/api/conferences")
      .then(r => setConferences(r.data.conferences))
      .catch(() => setConferences([]));
  }, []);

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="bd">
          <h1 className="h1">Conferințe</h1>
          <p className="h2">Listă publică. Intră în cont ca să te înregistrezi / trimiți articole / faci review.</p>
          {user ? (
            <div className="ft" style={{ justifyContent: "flex-start", padding: 0 }}>
              <Link className="btn primary" to="/dashboard">Mergi la dashboard</Link>
            </div>
          ) : (
            <div className="ft" style={{ justifyContent: "flex-start", padding: 0 }}>
              <Link className="btn" to="/login">Login</Link>
              <Link className="btn primary" to="/register">Register</Link>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="bd">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Acronym</th>
                <th>Location</th>
                <th>Dates</th>
                <th>Organizer</th>
              </tr>
            </thead>
            <tbody>
              {conferences.map(c => (
                <tr key={c.id}>
                  <td>{c.title}</td>
                  <td>{c.acronym}</td>
                  <td>{c.location}</td>
                  <td className="small">
                    {new Date(c.startDate).toLocaleDateString()} – {new Date(c.endDate).toLocaleDateString()}
                    <div className="small">Deadline: {new Date(c.submissionDeadline).toLocaleDateString()}</div>
                  </td>
                  <td className="small">{c.organizer?.name}</td>
                </tr>
              ))}
              {!conferences.length && (
                <tr><td colSpan="5" className="small">Nu există conferințe (sau serverul nu răspunde).</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
