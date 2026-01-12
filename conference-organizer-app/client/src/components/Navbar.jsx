import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-badge" />
          <Link to="/" style={{ color: "inherit" }}>Conference Organizer</Link>
        </div>

        <div className="nav">
          {user ? (
            <>
              <span className="pill"><strong>{user.name}</strong> <span className="small">({user.role})</span></span>
              <button className="btn" onClick={() => { logout(); nav("/login"); }}>Logout</button>
            </>
          ) : (
            <>
              <Link className="btn" to="/login">Login</Link>
              <Link className="btn primary" to="/register">Register</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
