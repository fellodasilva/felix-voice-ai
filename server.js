
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Allow Hugging Face website to communicate with Render
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, Date.now() + "-" + file.fieldname + ext);
  }
});

const allowedTypes = [".mp3", ".wav", ".webm"];

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only MP3, WAV and WEBM files are allowed."));
    }
  }
});

app.use(express.static("public"));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "FELIX VOICE AI",
    creator: "Felix Kwinga Mulela"
  });
});

app.post("/api/upload", upload.single("song"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: "Please upload a song."
    });
  }

  res.json({
    message: "Song uploaded successfully.",
    filename: req.file.filename
  });
});

app.post("/api/upload-voice", upload.single("voice"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: "Please upload your voice recording."
    });
  }

  res.json({
    message: "Voice recording uploaded successfully.",
    filename: req.file.filename
  });
});

app.use((err, req, res, next) => {
  res.status(400).json({
    error: err.message || "Upload failed."
  });
});

app.listen(PORT, () => {
  console.log("FELIX VOICE AI running on port " + PORT);
});
