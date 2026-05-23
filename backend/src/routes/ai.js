const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { uploadBoth, handleMulterError } = require('../middleware/upload');
const { analyzeCertificateAuthenticity, analyzeSingleCertificate } = require('../services/geminiService');

// Analyze two certificates (template vs uploaded)
router.post(
  '/analyze',
  protect,
  handleMulterError(uploadBoth.fields([
    { name: 'template', maxCount: 1 },
    { name: 'certificate', maxCount: 1 }
  ])),
  async (req, res) => {
    try {
      const template = req.files?.template?.[0];
      const cert = req.files?.certificate?.[0];

      if (!cert) return res.status(400).json({ success: false, message: 'Certificate image is required.' });

      let result;
      if (template) {
        result = await analyzeCertificateAuthenticity(template.path, cert.path);
      } else {
        result = await analyzeSingleCertificate(cert.path);
      }

      res.json({ success: result.success, analysis: result.analysis, error: result.error });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// Quick single image analysis
router.post(
  '/quick-scan',
  protect,
  handleMulterError(uploadBoth.single('certificate')),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'Image required.' });
      const result = await analyzeSingleCertificate(req.file.path);
      res.json({ success: result.success, analysis: result.analysis });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

module.exports = router;
