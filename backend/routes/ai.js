const express = require("express");
const pool = require("../db");
const requireAuth = require("../middleware/auth");
const { analyzeJobDescription, draftMessage } = require("../services/ai");

const router = express.Router();
router.use(requireAuth);

const TYPES = ["cover_letter", "follow_up"];
const TONES = ["professional", "friendly", "confident"];

function sendAiError(res, error) {
  console.error("AI error:", error);
  if (error.status === 503) {
    return res.status(503).json({ message: "The AI is busy right now. Please try again in a minute." });
  }
  if (error.status === 429) {
    return res.status(429).json({ message: "AI limit reached. Please try again in a minute." });
  }
  return res.status(502).json({ message: "AI service failed. Please try again." });
}

// Extract details from a pasted job description
router.post("/analyze", async (req, res) => {
  const { text } = req.body;

  if (typeof text !== "string" || text.trim().length < 50) {
    return res.status(400).json({ message: "Paste a longer job description (at least 50 characters)" });
  }
  if (text.length > 8000) {
    return res.status(400).json({ message: "Job description is too long (max 8000 characters)" });
  }

  try {
    const result = await analyzeJobDescription(text);
    res.json(result);
  } catch (error) {
    sendAiError(res, error);
  }
});

// Draft a cover letter or follow-up email for one application
router.post("/draft", async (req, res) => {
  const { applicationId, type, tone = "professional", background = "" } = req.body;

  if (!Number.isInteger(Number(applicationId))) {
    return res.status(400).json({ message: "A valid applicationId is required" });
  }
  if (!TYPES.includes(type)) {
    return res.status(400).json({ message: "Type must be cover_letter or follow_up" });
  }
  if (!TONES.includes(tone)) {
    return res.status(400).json({ message: "Tone must be professional, friendly or confident" });
  }
  if (typeof background !== "string" || background.length > 3000) {
    return res.status(400).json({ message: "Background must be text under 3000 characters" });
  }

  try {
    // Only load the application if it belongs to the logged-in user
    const appResult = await pool.query(
      "SELECT company, role, notes, applied_date FROM applications WHERE id = $1 AND user_id = $2",
      [Number(applicationId), req.userId]
    );
    if (appResult.rows.length === 0) {
      return res.status(404).json({ message: "Application not found" });
    }
    const application = appResult.rows[0];

    const userResult = await pool.query("SELECT name FROM users WHERE id = $1", [req.userId]);
    const applicantName = userResult.rows[0]?.name || "the applicant";

    const appliedDate = application.applied_date
      ? new Date(application.applied_date).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : null;

    const text = await draftMessage({
      type,
      tone,
      company: application.company,
      role: application.role,
      notes: application.notes,
      appliedDate,
      applicantName,
      background,
    });

    res.json({ text });
  } catch (error) {
    sendAiError(res, error);
  }
});

module.exports = router;