const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadCertificate, handleMulterError } = require('../middleware/upload');
const { verifyCertificate, verifyByQR, getVerificationLogs, verifyByImageOnly } = require('../controllers/verificationController');

// ─── PRIMARY: Image-only verification (New Flow) ──────────────────────────────
// Employer uploads certificate image → LSB hash extracted → DB lookup → verdict
router.post(
  '/verify-image',
  optionalAuth,
  handleMulterError(uploadCertificate.single('certificate')),
  verifyByImageOnly
);

// ─── LEGACY: Full 6-layer verification (certId + optional image) ──────────────
router.post(
  '/verify',
  optionalAuth,
  handleMulterError(uploadCertificate.single('certificate')),
  verifyCertificate
);

// ─── QR quick lookup (public) ─────────────────────────────────────────────────
router.get('/qr/:certificateId', verifyByQR);

// ─── Audit logs (admin) ───────────────────────────────────────────────────────
router.get('/logs', protect, getVerificationLogs);

module.exports = router;
