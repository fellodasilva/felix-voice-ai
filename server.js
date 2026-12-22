
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 10000;
const FELIX_VOICE_ID = process.env.FELIX_VOICE_ID || "dBTpyz6A5VBCqv0xp0QX";

app.use(cors());
app.use(express.json());

const publicDir = path.join(__dirname, "public");
const uploadDir = path.join(__dirname, "uploads");

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safeName = Date.now() + "-" + file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(mp3|wav|webm|m4a)$/i.test(file.originalname);
    if (allowed) cb(null, true);
    else cb(new Error("Only MP3, WAV, M4A and WEBM files are allowed."));
  }
});

const healthCheck = (req, res) => res.json({
  success: true,
  app: "FELIX VOICE AI",
  status: "online",
  originalSongGeneration: false
});
app.get("/health", healthCheck);
app.get("/api/health", healthCheck);
app.get("/api/capabilities", (req, res) => res.json({
  audioUpload: true,
  originalSongGeneration: Boolean(process.env.FELIX_VOICE_API_KEY || process.env.ELEVENLABS_API_KEY),
  ownVoiceSinging: Boolean(process.env.FELIX_VOICE_ID),
  lyricsInput: true,
  styleSelection: true
}));

// FELIX_ELEVEN_MUSIC_ENGINE
app.post("/api/generate", async (req, res) => {
  try {
    const key = process.env.FELIX_VOICE_API_KEY || process.env.ELEVENLABS_API_KEY;
    if (!key) {
      return res.status(503).json({
        success: false,
        error: "Music engine API key is not configured on the server."
      });
    }

    const { lyrics = "", language = "English", style = "Afrobeats", idea = "" } = req.body || {};
    if (typeof lyrics !== "string" || typeof idea !== "string") {
      return res.status(400).json({ success: false, error: "Invalid song text." });
    }

    const cleanLyrics = lyrics.trim().slice(0, 2500);
    const cleanIdea = idea.trim().slice(0, 500);
    const cleanLanguage = String(language).slice(0, 50);
    const cleanStyle = String(style).slice(0, 80);

    if (!cleanLyrics && !cleanIdea) {
      return res.status(400).json({
        success: false,
        error: "Enter lyrics or a song idea first."
      });
    }

    const prompt = [
      "Create an original song.",
      "Language: " + cleanLanguage + ".",
      "Genre and style: " + cleanStyle + ".",
      "Song idea: " + cleanIdea + ".",
      cleanLyrics ? "Use these user-provided original lyrics: " + cleanLyrics : "Create original lyrics for this idea."
    ].join("\n").slice(0, 4000);

    const response = await fetch(
      "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128",
      {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt,
          music_length_ms: 60000,
          model_id: "music_v2_5",
          force_instrumental: false
        })
      }
    );

    if (!response.ok) {
      const detail = await response.text();
      console.error("Music provider error:", response.status, detail.slice(0, 1000));
      return res.status(502).json({
        success: false,
        error: "Music generation provider returned an error.",
        providerStatus: response.status
      });
    }

    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.length) {
      return res.status(502).json({ success: false, error: "No audio was returned." });
    }

    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Disposition": 'attachment; filename="felix-original-song.mp3"',
      "Cache-Control": "no-store"
    });
    return res.send(audio);
  } catch (error) {
    console.error("Generation error:", error.message);
    return res.status(500).json({ success: false, error: "Song generation failed." });
  }
});


// FELIX SINGS IN YOUR VOICE
app.post("/api/sing-my-voice", async (req, res) => {
  try {
    const key = process.env.FELIX_VOICE_API_KEY || process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.FELIX_VOICE_ID;
    if (!key) return res.status(503).json({ success: false, error: "FELIX_VOICE_API_KEY missing" });
    if (!voiceId) return res.status(503).json({ success: false, error: "FELIX_VOICE_ID missing - weka Voice ID kwenye Render" });
    const { lyrics = "" } = req.body || {};
    if (!lyrics.trim()) return res.status(400).json({ success: false, error: "Weka lyrics kwanza" });
    const response = await fetch(
      "https://api.elevenlabs.io/v1/text-to-speech/" + voiceId + "?output_format=mp3_44100_128",
      {
        method: "POST",
        headers: { "xi-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: lyrics.slice(0, 2500),
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.4, similarity_boost: 0.85, style: 0.6 }
        })
      }
    );
    if (!response.ok) {
      const d = await response.text();
      return res.status(502).json({ success: false, error: "ElevenLabs error", detail: d.slice(0,500) });
    }
    const audio = Buffer.from(await response.arrayBuffer());
    res.set({ "Content-Type": "audio/mpeg", "Content-Disposition": 'attachment; filename="felix-my-voice.mp3"', "Cache-Control": "no-store" });
    return res.send(audio);
  } catch (e) {
    return res.status(500).json({ success: false, error: e.message });
  }
});

app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: "No file uploaded." });
  }

  res.json({
    success: true,
    message: "File uploaded successfully.",
    filename: req.file.filename
  });
});

app.use("/uploads", express.static(uploadDir));
app.use(express.static(publicDir));

app.get("/", (req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.use((err, req, res, next) => {
  res.status(400).json({
    success: false,
    error: err.message || "Upload failed."
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`FELIX VOICE AI running on port ${PORT}`);
});
