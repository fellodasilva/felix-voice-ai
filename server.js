const express = require("express");
const multer = require("multer");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const upload = multer({
dest: "uploads/",
limits: {
fileSize: 100 * 1024 * 1024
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

app.listen(PORT, () => {
console.log("FELIX VOICE AI running on port ${PORT}");
});
