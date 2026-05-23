const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadCertificate, handleMulterError } = require('../middleware/upload');
const { verifyCertificate, verifyByQR, getVerificationLogs } = require('../controllers/verificationController');

// Full verification (employer uploads certificate image)
router.post(
  '/verify',
  optionalAuth,
  handleMulterError(uploadCertificate.single('certificate')),
  verifyCertificate
);

// QR-based quick lookup (public endpoint)
router.get('/qr/:certificateId', verifyByQR);

// Verification audit logs (admin only)
router.get('/logs', protect, getVerificationLogs);

module.exports = router;
