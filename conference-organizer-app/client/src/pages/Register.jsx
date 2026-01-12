import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiClient } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const [name, setName] = useState("Student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("password123");
  const [role, setRole] = useState("AUTHOR");
  const [error, setError] = useState(null);
  const nav = useNavigate();
  const { login } = useAuth();

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    try {
      const r = await apiClient().post("/api/auth/register", { name, email, password, role });
      login(r.data.token, r.data.user);
      nav("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.error || "Register failed");
    }
  }

  return (
    <div className="card">
      <div className="bd">
        <h1 className="h1">Register</h1>
        <p className="h2">Creare cont (alege rolul).</p>

        <form onSubmit={onSubmit} className="grid two">
          <div>
            <label>Name</label>
            <input value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div>
            <label>Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div>
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <div>
            <label>Role</label>
            <select value={role} onChange={e => setRole(e.target.value)}>
              <option value="AUTHOR">AUTHOR</option>
              <option value="REVIEWER">REVIEWER</option>
              <option value="ORGANIZER">ORGANIZER</option>
            </select>
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            {error && <div className="badge danger">{error}</div>}
            <button className="btn primary" type="submit">Create account</button>
            <div className="small">Ai deja cont? <Link to="/login">Login</Link></div>
          </div>
        </form>
      </div>
    </div>
  );
}
