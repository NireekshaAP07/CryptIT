/**
 * Zynex - LSB Steganography Routes
 * ==================================
 * API routes for LSB steganography operations via the Python microservice.
 *
 * POST /api/lsb/embed     — Embed hashcode into image
 * POST /api/lsb/extract   — Extract hashcode from image
 * POST /api/lsb/capacity  — Check image capacity
 * GET  /api/lsb/health    — Check Python LSB server status
 */

const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadCertificate, handleMulterError } = require('../middleware/upload');
const {
  checkPythonLSBHealth,
  embedViaPython,
  extractViaPython,
  checkCapacityViaPython
} = require('../services/pythonLSBService');
const { generateSHA256 } = require('../utils/crypto');
const path = require('path');
const fs = require('fs');

// ─── Health Check ─────────────────────────────────────────────────────────────
router.get('/health', async (req, res) => {
  const status = await checkPythonLSBHealth();
  res.json({ success: true, pythonLSB: status });
});

// ─── Embed Hashcode ───────────────────────────────────────────────────────────
/**
 * POST /api/lsb/embed
 * Body (multipart): image file + hashcode (string)
 * If hashcode is not provided, one will be auto-generated from the image.
 */
router.post(
  '/embed',
  optionalAuth,
  handleMulterError(uploadCertificate.single('image')),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Image file is required. Upload as "image" field.'
        });
      }

      let hashcode = req.body.hashcode || req.body.hash_code || '';

      // Auto-generate a hashcode from image data if not provided
      if (!hashcode) {
        const imageBuffer = fs.readFileSync(req.file.path);
        hashcode = generateSHA256(imageBuffer.toString('base64').substring(0, 1000));
      }

      const outputFilename = `lsb-stego-${Date.now()}.png`;
      const result = await embedViaPython(req.file.path, hashcode, outputFilename);

      if (!result.success) {
        return res.status(422).json({
          success: false,
          message: 'LSB embedding failed.',
          error: result.error
        });
      }

      res.json({
        success: true,
        message: 'Hashcode embedded successfully via LSB steganography.',
        data: {
          stegoImagePath: result.relativePath,
          stegoImageUrl: `/${result.relativePath}`,
          hashcodeEmbedded: hashcode,
          payloadSize: result.payloadSize,
          capacity: result.capacity,
          utilizationPercent: result.utilizationPercent
        }
      });

    } catch (err) {
      console.error('[LSB-ROUTE] Embed error:', err);
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// ─── Extract Hashcode ─────────────────────────────────────────────────────────
/**
 * POST /api/lsb/extract
 * Body (multipart): image file
 */
router.post(
  '/extract',
  optionalAuth,
  handleMulterError(uploadCertificate.single('image')),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Image file is required. Upload as "image" field.'
        });
      }

      const result = await extractViaPython(req.file.path);

      if (!result.success) {
        return res.status(422).json({
          success: false,
          message: 'No hidden hashcode found in this image.',
          error: result.error
        });
      }

      res.json({
        success: true,
        message: 'Hashcode extracted successfully from image.',
        data: {
          hashcode: result.hashcode
        }
      });

    } catch (err) {
      console.error('[LSB-ROUTE] Extract error:', err);
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// ─── Check Capacity ───────────────────────────────────────────────────────────
/**
 * POST /api/lsb/capacity
 * Body (multipart): image file + hashcode
 */
router.post(
  '/capacity',
  optionalAuth,
  handleMulterError(uploadCertificate.single('image')),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Image file is required.' });
      }

      const hashcode = req.body.hashcode || 'sample_hash_for_capacity_check';
      const result = await checkCapacityViaPython(req.file.path, hashcode);

      res.json({
        success: true,
        message: result.sufficient ? 'Image has enough capacity.' : 'Image is too small for this hashcode.',
        data: result
      });

    } catch (err) {
      console.error('[LSB-ROUTE] Capacity error:', err);
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

module.exports = router;
