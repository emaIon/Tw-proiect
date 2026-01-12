import express from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

/**
 * GET /api/conferences
 * Public list
 */
router.get("/", async (req, res, next) => {
  try {
    const conferences = await prisma.conference.findMany({
      include: {
        organizer: { select: { id: true, name: true, email: true } },
        reviewers: {
          include: { reviewer: { select: { id: true, name: true, email: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ conferences });
  } catch (e) {
    next(e);
  }
});

const createSchema = z.object({
  title: z.string().min(3),
  acronym: z.string().min(2),
  location: z.string().min(2),
  startDate: z.string(),
  endDate: z.string(),
  submissionDeadline: z.string(),
});

/**
 * POST /api/conferences
 * Organizer creates conference
 */
router.post("/", requireAuth, requireRole("ORGANIZER"), async (req, res, next) => {
  try {
    const input = createSchema.parse(req.body);

    const conf = await prisma.conference.create({
      data: {
        title: input.title,
        acronym: input.acronym,
        location: input.location,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        submissionDeadline: new Date(input.submissionDeadline),
        organizerId: req.user.id,
      },
    });

    res.status(201).json({ conference: conf });
  } catch (e) {
    if (e?.name === "ZodError") {
      return res.status(400).json({ error: "Invalid input", details: e.errors });
    }
    next(e);
  }
});

/**
 * GET /api/conferences/:id
 */
router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid conference id" });

    const conference = await prisma.conference.findUnique({
      where: { id },
      include: {
        organizer: { select: { id: true, name: true, email: true } },
        reviewers: {
          include: { reviewer: { select: { id: true, name: true, email: true, role: true } } },
        },
      },
    });

    if (!conference) return res.status(404).json({ error: "Conference not found" });
    res.json({ conference });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/conferences/:id/reviewers/candidates
 * Organizer can list all reviewers
 */
router.get("/:id/reviewers/candidates", requireAuth, requireRole("ORGANIZER"), async (req, res, next) => {
  try {
    const reviewers = await prisma.user.findMany({
      where: { role: "REVIEWER" },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: "asc" },
    });

    res.json({ reviewers });
  } catch (e) {
    next(e);
  }
});


const assignSchema = z.object({
  reviewerIds: z.array(z.coerce.number().int()).min(2),
});

/**
 * POST /api/conferences/:id/reviewers
 * Organizer assigns reviewers to a conference (SAFE: no duplicates, sync exact)
 */
router.post("/:id/reviewers", requireAuth, requireRole("ORGANIZER"), async (req, res, next) => {
  try {
    const conferenceId = Number(req.params.id);
    if (!Number.isFinite(conferenceId)) return res.status(400).json({ error: "Invalid conference id" });

    const input = assignSchema.parse(req.body);

    const conf = await prisma.conference.findUnique({ where: { id: conferenceId } });
    if (!conf) return res.status(404).json({ error: "Conference not found" });
    if (conf.organizerId !== req.user.id) return res.status(403).json({ error: "You do not own this conference" });

    // Ensure users exist and are reviewers
    const valid = await prisma.user.findMany({
      where: { id: { in: input.reviewerIds }, role: "REVIEWER" },
      select: { id: true },
    });

    const validIds = new Set(valid.map((v) => v.id));
    const selectedValidIds = input.reviewerIds.filter((id) => validIds.has(id));

    if (selectedValidIds.length < 2) {
      return res.status(400).json({ error: "Select at least 2 valid reviewers" });
    }

    // SAFE SYNC:
    // - remove reviewers that are not selected anymore
    // - upsert selected ones (no duplicates ever)
    await prisma.$transaction(async (tx) => {
      await tx.conferenceReviewer.deleteMany({
        where: {
          conferenceId,
          reviewerId: { notIn: selectedValidIds },
        },
      });

      for (const reviewerId of selectedValidIds) {
        await tx.conferenceReviewer.upsert({
          where: {
          
            conferenceId_reviewerId: { conferenceId, reviewerId },
          },
          update: {},
          create: { conferenceId, reviewerId },
        });
      }
    });

    const updated = await prisma.conference.findUnique({
      where: { id: conferenceId },
      include: {
        reviewers: { include: { reviewer: { select: { id: true, name: true, email: true } } } },
      },
    });

    res.json({ conference: updated });
  } catch (e) {
    if (e?.name === "ZodError") {
      return res.status(400).json({ error: "Invalid input", details: e.errors });
    }
    next(e);
  }
});

/**
 * POST /api/conferences/:id/register
 * Author registers to a conference
 */
router.post("/:id/register", requireAuth, requireRole("AUTHOR"), async (req, res, next) => {
  try {
    const conferenceId = Number(req.params.id);
    if (!Number.isFinite(conferenceId)) return res.status(400).json({ error: "Invalid conference id" });

    const conf = await prisma.conference.findUnique({ where: { id: conferenceId } });
    if (!conf) return res.status(404).json({ error: "Conference not found" });

    await prisma.registration
      .create({
        data: { conferenceId, authorId: req.user.id },
      })
      .catch(() => {}); // ignore duplicates

    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/conferences/:id/submissions
 * Organizer monitors submissions for a conference they own
 */
router.get("/:id/submissions", requireAuth, requireRole("ORGANIZER"), async (req, res, next) => {
  try {
    const conferenceId = Number(req.params.id);
    if (!Number.isFinite(conferenceId)) return res.status(400).json({ error: "Invalid conference id" });

    const conf = await prisma.conference.findUnique({ where: { id: conferenceId } });
    if (!conf) return res.status(404).json({ error: "Conference not found" });
    if (conf.organizerId !== req.user.id) return res.status(403).json({ error: "You do not own this conference" });

    const submissions = await prisma.submission.findMany({
      where: { conferenceId },
      include: {
        author: { select: { id: true, name: true, email: true } },
        versions: { orderBy: { versionNumber: "desc" }, take: 1 },
        assignments: {
          include: {
            reviewer: { select: { id: true, name: true, email: true } },
            reviews: { orderBy: { createdAt: "desc" }, take: 1 },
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

export default router;
