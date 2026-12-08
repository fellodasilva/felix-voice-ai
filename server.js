
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 10000;

app.use(cors());
app.use(express.json());

const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + path.basename(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if ([".mp3", ".wav", ".webm", ".m4a"].includes(ext)) {
      return cb(null, true);
    }
    cb(new Error("Only MP3, WAV, WEBM and M4A files are allowed."));
  }
});

app.get("/health", (req, res) => {
  res.json({ success: true, app: "FELIX VOICE AI" });
});

app.post("/upload", (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file selected."
      });
    }

    res.json({
      success: true,
      message: "File uploaded successfully.",
      file: {
        name: req.file.originalname,
        filename: req.file.filename,
        url: "/uploads/" + req.file.filename
      }
    });
  });
});

app.use("/uploads", express.static(uploadDir));
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("FELIX VOICE AI running on port " + PORT);
});
