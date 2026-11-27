const express = require("express");
const requireAuth = require("../middleware/auth");
const { analyzeJobDescription } = require("../services/ai");

const router = express.Router();
router.use(requireAuth);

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
    console.error("AI error:", error.message);
    if (error.status === 503) {
      return res.status(503).json({ message: "The AI is busy right now. Please try again in a minute." });
    }
    if (error.status === 429) {
      return res.status(429).json({ message: "AI limit reached. Please try again in a minute." });
    }
    res.status(502).json({ message: "AI service failed. Please try again." });
  }
});

module.exports = router;