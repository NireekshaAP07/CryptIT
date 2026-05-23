const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { uploadBoth, handleMulterError } = require('../middleware/upload');
const {
  issueCertificate,
  getCertificates,
  getCertificate,
  revokeCertificate,
  getDashboardStats
} = require('../controllers/certificateController');

// Dashboard stats
router.get('/dashboard', protect, getDashboardStats);

// Issue new certificate (admin/institution only)
router.post(
  '/issue',
  protect,
  authorize('admin', 'institution'),
  handleMulterError(uploadBoth.fields([
    { name: 'certificate', maxCount: 1 },
    { name: 'template', maxCount: 1 }
  ])),
  issueCertificate
);

// List all certificates
router.get('/', protect, getCertificates);

// Get single certificate
router.get('/:id', protect, getCertificate);

// Revoke certificate
router.patch('/:id/revoke', protect, authorize('admin', 'institution'), revokeCertificate);

module.exports = router;
