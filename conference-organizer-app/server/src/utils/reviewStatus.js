/**
 * Returnează ultimul review pentru fiecare assignment (după createdAt)
 */
export function latestReviewsByAssignment(assignments) {
  return assignments.map(a => {
    const latest = [...(a.reviews || [])].sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt))[0];
    return { assignmentId: a.id, reviewerId: a.reviewerId, latest };
  });
}

/**
 * Decide statusul unei submitteri pe baza ultimului review al fiecărui assignment.
 * - Dacă există cel puțin un REVISION_REQUESTED => REVISION_REQUESTED
 * - Dacă toate sunt APPROVED (și există review la fiecare) => APPROVED
 * - Altfel => PENDING_REVIEW
 */
export function computeSubmissionStatus(assignments) {
  const latests = latestReviewsByAssignment(assignments);
  const hasRevision = latests.some(x => x.latest?.status === "REVISION_REQUESTED");
  if (hasRevision) return "REVISION_REQUESTED";

  const allApproved = latests.length > 0 && latests.every(x => x.latest?.status === "APPROVED");
  if (allApproved) return "APPROVED";

  return "PENDING_REVIEW";
}
