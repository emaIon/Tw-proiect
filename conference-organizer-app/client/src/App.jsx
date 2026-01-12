import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";

import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import OrganizerDashboard from "./pages/OrganizerDashboard.jsx";
import AuthorDashboard from "./pages/AuthorDashboard.jsx";
import ReviewerDashboard from "./pages/ReviewerDashboard.jsx";
import SubmissionDetails from "./pages/SubmissionDetails.jsx";

function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "ORGANIZER") return <Navigate to="/organizer" replace />;
  if (user.role === "AUTHOR") return <Navigate to="/author" replace />;
  if (user.role === "REVIEWER") return <Navigate to="/reviewer" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Navbar />
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<RoleRedirect />} />

          <Route path="/organizer" element={
            <ProtectedRoute roles={["ORGANIZER"]}>
              <OrganizerDashboard />
            </ProtectedRoute>
          } />

          <Route path="/author" element={
            <ProtectedRoute roles={["AUTHOR"]}>
              <AuthorDashboard />
            </ProtectedRoute>
          } />

          <Route path="/reviewer" element={
            <ProtectedRoute roles={["REVIEWER"]}>
              <ReviewerDashboard />
            </ProtectedRoute>
          } />

          <Route path="/submissions/:id" element={
            <ProtectedRoute roles={["ORGANIZER","AUTHOR","REVIEWER"]}>
              <SubmissionDetails />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}
