require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "..")));

app.get("/api/health", (_req, res) => res.json({ ok: true, aiConfigured: Boolean(API_KEY) }));

app.post("/api/gemini", async (req, res) => {
  if (!API_KEY) return res.status(503).json({ error: "Gemini is not configured. Add GEMINI_API_KEY to your .env file." });
  const { prompt, jsonMode = true } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 16000)
    return res.status(400).json({ error: "A valid prompt is required (maximum 16,000 characters)." });

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.65, maxOutputTokens: 3000, ...(jsonMode ? { responseMimeType: "application/json" } : {}) }
      })
    });
    const payload = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: payload?.error?.message || "Gemini request failed." });
    const text = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
    if (!text) return res.status(502).json({ error: "Gemini returned an empty response." });
    res.json({ text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not reach Gemini. Check your connection and try again." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "..", "index.html")));
app.listen(PORT, () => console.log(`PrepPilot AI is running at http://localhost:${PORT}`));