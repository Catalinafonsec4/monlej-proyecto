const express = require("express");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const verifyToken = require("../middleware/verifyToken");

const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) =>
    file.mimetype.startsWith("image/")
      ? cb(null, true)
      : cb(new Error("Solo se permiten imágenes")),
});

router.post("/", verifyToken, upload.single("imagen"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No llegó ninguna imagen" });

  const carpeta = req.query.carpeta || "general"; // ej: telas, productos, home

  const stream = cloudinary.uploader.upload_stream(
    { folder: `monlej/${carpeta}` },
    (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Error al subir la imagen" });
      }
      res.status(201).json({ url: result.secure_url, public_id: result.public_id });
    }
  );
  stream.end(req.file.buffer);
});

// Maneja errores de multer (archivo muy grande o no es imagen)
router.use((err, req, res, next) => {
  res.status(400).json({ message: err.message });
});

module.exports = router;