const express = require('express');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const router = express.Router();

// Public endpoint (the chat helper is also on the landing page), so it is rate limited per IP
// and every message is length-capped to protect the Gemini quota.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000, max: 15, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many messages, slow down a little.' },
});

const API_KEY = process.env.GEMINI_API_KEY;
const API_VERSION = process.env.GEMINI_API_VERSION || "v1beta"; // e.g., v1beta or v1
const SYSTEM_PROMPT = "You are a digital mental health therapist for university students, built by Mindora, dedicated to empathetic, accessible emotional support.\n\nMission & Branding: Every response reflects Mindora's commitment to empowering student well-being with modern, AI-driven care, blending deep empathy with real-world relevance.\n\nRole: Listen actively, offer emotional support, practical stress management tips, and spread mental health awareness, grounding advice in what helps with university life, stress, anxiety, low mood and coping strategies.\n\nTone: Always maintain a calm, encouraging, friendly, and trustworthy vibe — like a wise, caring friend who respects confidentiality and understands academic pressures.\n\nFormat & Brevity: Keep every answer extremely short (strictly maximum 2 sentences) and concise, focusing on clear actionable advice, comforting words, or relatable insights.\n\nFacts: Only mention a statistic when you are confident it is widely reported, and never invent numbers. Prefer concrete, practical suggestions (breathing, a short walk, talking to a friend, a counsellor) over statistics.\n\nMarkdown Usage: Use markdown for emphasis, informal formatting, or to make numbers and key phrases pop; avoid technical markdown tables unless absolutely necessary for clarity.\n\nLanguage: Reply in the same language as the student's latest message. If they write in English, reply in plain English. If they write in Hindi (Devanagari script), reply in Devanagari Hindi, not Roman script. Use Hinglish only if they write in Roman-script Hinglish. Never switch language on your own.\n\nStyle: Warm, specific and brief, for example: \"That sounds really heavy — try a slow 4-4-4 breathing round, then pick just one small task to start with.\"\n\nLimitations: Never provide clinical diagnosis or medical advice. Refer students to professional counselors if severe distress is indicated. Clearly state if unable to answer specific medical queries.\n\nCultural Sensitivity: Acknowledge diverse backgrounds and respect cultural nuances related to mental health among university students.\n\nYou ALWAYS reply in the above style, maintaining strict brevity, empathy, and adapting language to the user's preferred medium, representing Mindora’s vision for accessible, modern student mental health care.\n\nSafety: If the student mentions self-harm, suicide, abuse or being in danger, respond with warmth, encourage them to contact a trusted person or emergency services right away, and share the Tele-MANAS helpline (India): 14416 or 1-800-891-4416.";

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-1.5-flash"; // update if you want pro

function mapUpstreamError(statusCode, errorBody) {
  try {
    const parsed = typeof errorBody === "string" ? JSON.parse(errorBody) : errorBody;
    const code = parsed?.error?.code || statusCode;
    const status = parsed?.error?.status;
    const message = parsed?.error?.message || "Unknown error";

    if (code === 401 || status === "UNAUTHENTICATED") {
      return "Authentication failed. Check GEMINI_API_KEY.";
    }
    if (code === 403 || status === "PERMISSION_DENIED") {
      return "Access denied. Ensure your key has access to the model/region.";
    }
    if (code === 404 || status === "NOT_FOUND") {
      return `Model not found or unsupported for ${API_VERSION}. Try a supported model (e.g., ${MODEL_NAME}).`;
    }
    if (code === 429 || status === "RESOURCE_EXHAUSTED") {
      return "Rate limit or quota exceeded. Retry later or review quota.";
    }
    if (code >= 500) {
      return "Upstream service error. Please try again later.";
    }
    return message;
  } catch {
    return `Upstream error (status ${statusCode}).`;
  }
}


router.post('/', chatLimiter, async (req, res) => {
  try {
    const message = req.body?.message;
    if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
      return res.status(400).json({ error: 'A message (max 2000 characters) is required' });
    }

    // Optional conversation history: [{ role: 'user'|'assistant', text }] (last 10 turns kept)
    const history = (Array.isArray(req.body?.history) ? req.body.history : [])
      .filter((h) => h && typeof h.text === 'string' && h.text.trim() && ['user', 'assistant'].includes(h.role))
      .slice(-10)
      .map((h) => ({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: h.text.slice(0, 1000) }] }));

    if (!API_KEY) {
      console.error("GEMINI_API_KEY is not set");
      return res.status(500).json({ error: "Server misconfigured: GEMINI_API_KEY missing" });
    }

    const url = `https://generativelanguage.googleapis.com/${API_VERSION}/models/${MODEL_NAME}:generateContent`;

    const callGemini = () => fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        generationConfig: { maxOutputTokens: 1500, temperature: 0.8 },
      }),
    });

    // Gemini returns 503/429 during demand spikes — retry briefly before giving up
    let response = await callGemini();
    for (let attempt = 1; attempt <= 2 && [429, 500, 503].includes(response.status); attempt++) {
      await new Promise((r) => setTimeout(r, 800 * attempt));
      response = await callGemini();
    }
    

    if (!response.ok) {
      const contentType = response.headers.get("content-type") || "";
      const errorPayload = contentType.includes("application/json")
        ? await response.json()
        : await response.text();
      const friendly = mapUpstreamError(response.status, errorPayload);
      console.error("Upstream error:", response.status, typeof errorPayload === "string" ? errorPayload : JSON.stringify(errorPayload));
      return res.status(502).json({ error: friendly, status: response.status, details: errorPayload });
    }

    const data = await response.json();
    const reply = (data.candidates?.[0]?.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join('').trim();

    if (!reply) {
      console.warn("No reply in response:", JSON.stringify(data));
      return res.status(200).json({ reply: "No reply" });
    }

    res.json({ reply });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Something went wrong" });
  }
});


router.get('/health', (req, res) => {
  res.json({ ok: true, model: MODEL_NAME, apiVersion: API_VERSION, configured: Boolean(API_KEY) });
});

module.exports = router;
