import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { computeSubmissionStatus } from "../utils/reviewStatus.js"; 

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, "..", "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}_${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, 
});

const createSchema = z.object({
  conferenceId: z.coerce.number().int(),
  title: z.string().min(3),
  abstract: z.string().min(10),
  doi: z.string().optional().nullable(),
});

/**
 * POST /api/submissions (AUTHOR)
 * form-data: conferenceId, title, abstract, doi?, file
 */
router.post(
  "/",
  requireAuth,
  requireRole("AUTHOR"),
  upload.single("file"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "Missing file upload (field name: file)" });
      }

      const input = createSchema.parse(req.body);

      // Ensure author is registered to conference
      const reg = await prisma.registration.findUnique({
        where: { conferenceId_authorId: { conferenceId: input.conferenceId, authorId: req.user.id } },
      });
      if (!reg) return res.status(403).json({ error: "You are not registered to this conference" });

      // Ensure conference has >=2 reviewers assigned
      const confReviewers = await prisma.conferenceReviewer.findMany({
        where: { conferenceId: input.conferenceId },
        select: { reviewerId: true },
      });
      if (confReviewers.length < 2) {
        return res.status(400).json({
          error: "Conference must have at least 2 reviewers assigned before submissions",
        });
      }

      // Create submission + version 1
      const submission = await prisma.submission.create({
        data: {
          conferenceId: input.conferenceId,
          authorId: req.user.id,
          title: input.title,
          abstract: input.abstract,
          doi: input.doi || null,
          versions: {
            create: {
              versionNumber: 1,
              filePath: req.file.filename,
              originalFileName: req.file.originalname,
            },
          },
        },
        include: { versions: true },
      });

      // Auto-assign 2 reviewers (random) from conference reviewers
      const ids = confReviewers.map((r) => r.reviewerId);

      // Fisher-Yates shuffle
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }

      const chosen = ids.slice(0, 2); // exact 2

      // SAFE: sync exact chosen reviewers for this submission (no duplicates, no skipDuplicates)
      await prisma.$transaction(async (tx) => {
        await tx.reviewAssignment.deleteMany({
          where: {
            submissionId: submission.id,
            reviewerId: { notIn: chosen },
          },
        });

       
        for (const reviewerId of chosen) {
          await tx.reviewAssignment.upsert({
            where: {
             
              submissionId_reviewerId: {
                submissionId: submission.id,
                reviewerId,
              },
            },
            update: {},
            create: {
              submissionId: submission.id,
              reviewerId,
            },
          });
        }
      });

      const created = await prisma.submission.findUnique({
        where: { id: submission.id },
        include: {
          versions: { orderBy: { versionNumber: "desc" }, take: 1 },
          assignments: { include: { reviewer: { select: { id: true, name: true, email: true } } } },
        },
      });

      res.status(201).json({ submission: created });
    } catch (e) {
      if (e?.name === "ZodError") {
        return res.status(400).json({ error: "Invalid input", details: e.errors });
      }
      next(e);
    }
  }
);

/**
 * GET /api/submissions/my (AUTHOR) – list own submissions
 */
router.get("/my", requireAuth, requireRole("AUTHOR"), async (req, res, next) => {
  try {
    const submissions = await prisma.submission.findMany({
      where: { authorId: req.user.id },
      include: {
        conference: { select: { id: true, title: true, acronym: true } },
        versions: { orderBy: { versionNumber: "desc" }, take: 1 },
        assignments: {
          include: {
            reviewer: { select: { id: true, name: true, email: true } },
            reviews: { orderBy: { createdAt: "desc" } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ submissions });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/submissions/:id – details (author of submission, assigned reviewer, organizer of conference)
 */
router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        conference: { include: { organizer: { select: { id: true, name: true, email: true } } } },
        author: { select: { id: true, name: true, email: true } },
        versions: { orderBy: { versionNumber: "desc" } },
        assignments: {
          include: {
            reviewer: { select: { id: true, name: true, email: true } },
            reviews: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    });
    if (!submission) return res.status(404).json({ error: "Submission not found" });

    const isAuthor = submission.authorId === req.user.id && req.user.role === "AUTHOR";
    const isOrganizer = submission.conference.organizerId === req.user.id && req.user.role === "ORGANIZER";
    const isAssignedReviewer =
      submission.assignments.some((a) => a.reviewerId === req.user.id) && req.user.role === "REVIEWER";

    if (!isAuthor && !isOrganizer && !isAssignedReviewer) {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.json({ submission });
  } catch (e) {
    next(e);
  }
});

const versionSchema = z.object({});

/**
 * POST /api/submissions/:id/version (AUTHOR)
 * Upload a new version based on feedback
 */
router.post(
  "/:id/version",
  requireAuth,
  requireRole("AUTHOR"),
  upload.single("file"),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: "Missing file upload (field name: file)" });
      versionSchema.parse(req.body);

      const id = Number(req.params.id);
      const submission = await prisma.submission.findUnique({
        where: { id },
        include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
      });
      if (!submission) return res.status(404).json({ error: "Submission not found" });
      if (submission.authorId !== req.user.id) return res.status(403).json({ error: "You do not own this submission" });

      const latest = submission.versions[0];
      const nextVersion = (latest?.versionNumber || 0) + 1;

      await prisma.paperVersion.create({
        data: {
          submissionId: id,
          versionNumber: nextVersion,
          filePath: req.file.filename,
          originalFileName: req.file.originalname,
        },
      });

      // Reset status to pending review
      await prisma.submission.update({
        where: { id },
        data: { status: "PENDING_REVIEW" },
      });

      const updated = await prisma.submission.findUnique({
        where: { id },
        include: {
          versions: { orderBy: { versionNumber: "desc" }, take: 1 },
          assignments: { include: { reviewer: { select: { id: true, name: true } } } },
        },
      });

      res.status(201).json({ submission: updated });
    } catch (e) {
      if (e?.name === "ZodError") return res.status(400).json({ error: "Invalid input", details: e.errors });
      next(e);
    }
  }
);

/**
 * GET /api/submissions/:id/download – protected download latest version
 */
router.get("/:id/download", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        conference: true,
        versions: { orderBy: { versionNumber: "desc" }, take: 1 },
        assignments: true,
      },
    });
    if (!submission) return res.status(404).json({ error: "Submission not found" });

    const isAuthor = submission.authorId === req.user.id && req.user.role === "AUTHOR";
    const isOrganizer = submission.conference.organizerId === req.user.id && req.user.role === "ORGANIZER";
    const isAssignedReviewer = submission.assignments.some((a) => a.reviewerId === req.user.id) && req.user.role === "REVIEWER";

    if (!isAuthor && !isOrganizer && !isAssignedReviewer) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const latest = submission.versions[0];
    if (!latest) return res.status(404).json({ error: "No file version found" });

    const absPath = path.join(uploadDir, latest.filePath);
    if (!fs.existsSync(absPath)) return res.status(404).json({ error: "File missing on server" });

    res.download(absPath, latest.originalFileName);
  } catch (e) {
    next(e);
  }
});

export default router;
