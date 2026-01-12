import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiClient } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const [email, setEmail] = useState("org1@example.com");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState(null);
  const nav = useNavigate();
  const { login } = useAuth();

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    try {
      const r = await apiClient().post("/api/auth/login", { email, password });
      login(r.data.token, r.data.user);
      nav("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.error || "Login failed");
    }
  }

  return (
    <div className="grid two">
      <div className="card">
        <div className="bd">
          <h1 className="h1">Login</h1>
          <p className="h2">Autentificare cu email și parolă.</p>

          <form onSubmit={onSubmit} className="form-row">
            <div>
              <label>Email</label>
              <input value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div>
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>

            {error && <div className="badge danger">{error}</div>}

            <button className="btn primary" type="submit">Login</button>
            <div className="small">Nu ai cont? <Link to="/register">Register</Link></div>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="bd">
          <h1 className="h1">Conturi demo</h1>
          <p className="h2">Parolă: <code>password123</code></p>
          <div className="hr" />
          <div className="small">
            <div><strong>Organizer:</strong> org1@example.com</div>
            <div><strong>Reviewer:</strong> rev1@example.com</div>
            <div><strong>Reviewer:</strong> rev2@example.com</div>
            <div><strong>Author:</strong> author1@example.com</div>
          </div>
        </div>
      </div>
    </div>
  );
}
