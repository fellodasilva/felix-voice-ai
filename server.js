
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 10000;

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

app.get("/health", (req, res) => {
  res.json({ success: true, app: "FELIX VOICE AI" });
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
