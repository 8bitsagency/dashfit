const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { auth } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');

const router = express.Router();

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads/photos');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `member-${Date.now()}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten imágenes JPG, PNG o WebP'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// POST /api/uploads/photo
router.post('/photo', auth, tenantContext, upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se proporcionó una imagen' });
  }
  const url = `/uploads/photos/${req.file.filename}`;
  res.json({ url });
});

// ========== Exercise media (videos/images) ==========
const exerciseDir = path.join(__dirname, '../../uploads/exercises');
if (!fs.existsSync(exerciseDir)) {
  fs.mkdirSync(exerciseDir, { recursive: true });
}

const exerciseStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, exerciseDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `exercise-${Date.now()}${ext}`;
    cb(null, name);
  },
});

const exerciseFilter = (req, file, cb) => {
  const allowedMimes = ['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const allowedExts = ['.mp4', '.webm', '.mov', '.jpg', '.jpeg', '.png', '.webp', '.gif'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedMimes.includes(file.mimetype) || allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten videos (MP4, WebM, MOV) o imágenes (JPG, PNG, WebP, GIF)'), false);
  }
};

const exerciseUpload = multer({
  storage: exerciseStorage,
  fileFilter: exerciseFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// POST /api/uploads/exercise-media
router.post('/exercise-media', auth, tenantContext, (req, res) => {
  exerciseUpload.single('media')(req, res, (err) => {
    if (err) {
      console.error('Exercise upload error:', err);
      return res.status(400).json({ error: err.message || 'Error al subir archivo' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó un archivo' });
    }
    const url = `/uploads/exercises/${req.file.filename}`;
    res.json({ url });
  });
});

// ========== Landing hero images ==========
const heroDir = path.join(__dirname, '../../uploads/hero');
if (!fs.existsSync(heroDir)) {
  fs.mkdirSync(heroDir, { recursive: true });
}

const heroStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, heroDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `hero-${req.tenantId}-${Date.now()}${ext}`;
    cb(null, name);
  },
});

const heroUpload = multer({
  storage: heroStorage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

// POST /api/uploads/hero
router.post('/hero', auth, tenantContext, (req, res) => {
  heroUpload.single('hero')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Error al subir imagen' });
    if (!req.file) return res.status(400).json({ error: 'No se proporcionó una imagen' });

    const url = `/uploads/hero/${req.file.filename}`;
    const { Tenant } = req.db;
    await Tenant.update({ hero_image_url: url }, { where: { id: req.tenantId } });

    res.json({ url });
  });
});

module.exports = router;
