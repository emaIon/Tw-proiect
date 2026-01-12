import React from "react";

export function StatusBadge({ status }) {
  const s = status || "PENDING_REVIEW";
  if (s === "APPROVED") return <span className="badge ok">APPROVED</span>;
  if (s === "REVISION_REQUESTED") return <span className="badge danger">REVISION_REQUESTED</span>;
  return <span className="badge warn">PENDING_REVIEW</span>;
}
