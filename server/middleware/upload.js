import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, "..", "uploads");

// Ensure the uploads folder exists (mirrors the old register.php behaviour).
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_EXT = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = Date.now() + "_" + Math.round(Math.random() * 1e9);
    cb(null, `${unique}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_EXT.includes(ext)) cb(null, true);
  else cb(new Error("Only image files (jpg, jpeg, png, gif, webp) are allowed"));
};

/**
 * Multer instance: accepts any image field name and saves to /uploads.
 * 5 MB per file, max 8 files (3 photos + rasi + amsam, with headroom).
 */
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
});

export default upload;
