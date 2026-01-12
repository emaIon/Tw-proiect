import express from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { computeSubmissionStatus } from "../utils/reviewStatus.js";

const router = express.Router();

/**
 * GET /api/reviewer/assignments (REVIEWER)
 * List assignments for current reviewer
 */
router.get("/assignments", requireAuth, requireRole("REVIEWER"), async (req, res, next) => {
  try {
    const assignments = await prisma.reviewAssignment.findMany({
      where: { reviewerId: req.user.id },
      include: {
        submission: {
          include: {
            conference: { select: { id: true, title: true, acronym: true } },
            author: { select: { id: true, name: true, email: true } },
            versions: { orderBy: { versionNumber: "desc" }, take: 1 },
            assignments: { include: { reviews: { orderBy: { createdAt: "desc" }, take: 1 } } },
          },
        },
        reviews: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ assignments });
  } catch (e) {
    next(e);
  }
});

const reviewSchema = z.object({
  status: z.enum(["APPROVED", "REVISION_REQUESTED"]),
  feedback: z.string().min(3),
});

/**
 * POST /api/reviewer/assignments/:id/review (REVIEWER)
 * Submit a review for an assignment
 */
router.post("/assignments/:id/review", requireAuth, requireRole("REVIEWER"), async (req, res, next) => {
  try {
    const assignmentId = Number(req.params.id);
    const input = reviewSchema.parse(req.body);

    const assignment = await prisma.reviewAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        submission: {
          include: {
            assignments: { include: { reviews: true } },
          },
        },
      },
    });
    if (!assignment) return res.status(404).json({ error: "Assignment not found" });
    if (assignment.reviewerId !== req.user.id) return res.status(403).json({ error: "You do not own this assignment" });

    await prisma.review.create({
      data: { assignmentId, status: input.status, feedback: input.feedback },
    });

    // Recompute submission status based on latest reviews per assignment
    const refreshed = await prisma.submission.findUnique({
      where: { id: assignment.submissionId },
      include: { assignments: { include: { reviews: true } } },
    });

    const newStatus = computeSubmissionStatus(refreshed.assignments);
    await prisma.submission.update({ where: { id: assignment.submissionId }, data: { status: newStatus } });

    res.status(201).json({ ok: true, submissionStatus: newStatus });
  } catch (e) {
    if (e?.name === "ZodError") return res.status(400).json({ error: "Invalid input", details: e.errors });
    next(e);
  }
});

export default router;
