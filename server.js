// =====================================================
//  My AI - backend (Node.js + Express + Gemini API)
// =====================================================
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const path = require("path");

// ----- Settings (read from the .env file) -----
const PORT = process.env.PORT || 5000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent";

const SYSTEM_PROMPT =
  "You are a helpful AI assistant. Answer clearly and simply. " +
  "Use markdown code blocks (```) when you write code. " +
  "Reply in the same language the user writes in.";

const MAX_MESSAGE_LENGTH = 8000; // characters
const MAX_HISTORY = 20; // how many old messages we send to the AI

// The key must exist, otherwise nothing will work
if (!API_KEY) {
  console.error("GEMINI_API_KEY is missing. Add it to your .env file (see .env.example).");
  process.exit(1);
}

const app = express();

// ----- Middleware -----
app.use(cors()); // allows the frontend to call this API from another port/domain
app.use(express.json({ limit: "1mb" }));

// Limit requests so nobody can drain your API quota: 30 per minute per IP
app.use(
  "/api/",
  rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: { error: "Too many requests. Please wait a minute and try again." },
  })
);

// Serve the frontend (index.html, style.css, script.js) from the "public" folder
app.use(express.static(path.join(__dirname, "public")));

// =====================================================
//  Helpers
// =====================================================

// Turn the frontend's history into the format Gemini expects.
// Frontend: { role: "user" | "assistant", content: "..." }
// Gemini:   { role: "user" | "model", parts: [{ text: "..." }] }
function buildContents(history, message) {
  const all = [...history, { role: "user", content: message }];
  const contents = [];

  all.forEach((item) => {
    if (!item || typeof item.content !== "string" || !item.content.trim()) return;

    const role = item.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];

    // If two messages in a row have the same role, join them into one
    if (last && last.role === role) {
      last.parts[0].text += "\n" + item.content;
    } else {
      contents.push({ role, parts: [{ text: item.content }] });
    }
  });

  // Gemini wants the conversation to start with a user message
  while (contents.length && contents[0].role !== "user") {
    contents.shift();
  }

  return contents;
}

// =====================================================
//  Routes
// =====================================================

// Quick check that the server is running: http://localhost:5000/api/health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", model: MODEL });
});

// The chat route used by the frontend
app.post("/api/chat", async (req, res) => {
  const { message, history } = req.body || {};

  // 1. Check the input
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Please send a message." });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ error: "Message is too long (max " + MAX_MESSAGE_LENGTH + " characters)." });
  }

  const oldMessages = Array.isArray(history) ? history.slice(-MAX_HISTORY) : [];

  // 2. Ask Gemini
  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: buildContents(oldMessages, message.trim()),
      }),
    });

    const data = await response.json().catch(() => ({}));

    // Gemini returned an error (wrong key, quota finished, wrong model name...)
    if (!response.ok) {
      const reason = (data.error && data.error.message) || "Unknown error";
      console.error("Gemini error (" + response.status + "):", reason);

      if (response.status === 400 || response.status === 403) {
        return res.status(502).json({ error: "Gemini rejected the request. Check your API key and model name in .env." });
      }
      if (response.status === 429) {
        return res.status(429).json({ error: "Gemini quota reached. Please try again later." });
      }
      return res.status(502).json({ error: "The AI service had a problem. Please try again." });
    }

    // 3. Get the text out of Gemini's answer
    const candidate = data.candidates && data.candidates[0];
    const parts = (candidate && candidate.content && candidate.content.parts) || [];
    const reply = parts.map((part) => part.text || "").join("").trim();

    if (!reply) {
      return res.status(502).json({ error: "The AI sent an empty reply (it may have been blocked). Try rephrasing." });
    }

    res.json({ reply });
  } catch (error) {
    console.error("Server error:", error);
    res.status(500).json({ error: "Something went wrong on the server." });
  }
});

// ----- Start -----
app.listen(PORT, () => {
  console.log("Server running at http://localhost:" + PORT);
  console.log("Using model: " + MODEL);
});
