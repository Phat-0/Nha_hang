// routes/settingsRoutes.js
import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Thư mục lưu QR: /uploads/qr
const qrDir = path.join(__dirname, "..", "uploads", "qr");
const qrFileName = "momo-qr.png"; // dùng 1 file duy nhất

// đảm bảo thư mục tồn tại
if (!fs.existsSync(qrDir)) {
  fs.mkdirSync(qrDir, { recursive: true });
}

// cấu hình multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, qrDir);
  },
  filename: (req, file, cb) => {
    cb(null, qrFileName); // luôn ghi đè thành momo-qr.png
  },
});

const upload = multer({ storage });

// 🔹 POST /api/settings/momo-qr  (upload file)
router.post("/momo-qr", upload.single("file"), (req, res) => { // 👈 đổi "qr" -> "file"
  if (!req.file) {
    return res.status(400).json({ error: "Không nhận được file" });
  }

  const url = `/uploads/qr/${qrFileName}`;
  return res.json({ message: "OK", url });
});

// 🔹 GET /api/settings/momo-qr  (lấy URL hiện tại)
router.get("/momo-qr", (req, res) => {
  const filePath = path.join(qrDir, qrFileName);
  if (!fs.existsSync(filePath)) {
    return res.json({ url: null });
  }
  const url = `/uploads/qr/${qrFileName}`;
  return res.json({ url });
});

export default router;
  