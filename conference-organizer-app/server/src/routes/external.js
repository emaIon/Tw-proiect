import express from "express";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

/**
 * GET /api/external/crossref/works/:doi
 * Folosește Crossref API pentru a obține metadate după DOI.
 * (cerință: "date expuse de un serviciu extern")
 */
router.get("/crossref/works/:doi", requireAuth, async (req, res, next) => {
  try {
    const doi = req.params.doi;
    const url = `https://api.crossref.org/works/${encodeURIComponent(doi)}`;

    const r = await fetch(url, { headers: { "User-Agent": "conference-organizer-demo/1.0 (mailto:student@example.com)" } });
    if (!r.ok) {
      const text = await r.text();
      return res.status(400).json({ error: "Crossref request failed", details: text.slice(0, 500) });
    }
    const data = await r.json();
    res.json({ data });
  } catch (e) {
    next(e);
  }
});

export default router;
