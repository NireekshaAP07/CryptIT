const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const Certificate = require('../models/Certificate');
const VerificationLog = require('../models/VerificationLog');
const {
  generateSHA256,
  generateDoubleSHA256,
  serializeCertificate,
  aesEncrypt,
  generateSecureToken
} = require('../utils/crypto');
const { createCertificateSignature } = require('../utils/digitalSignature');
const { generateQRCode } = require('../utils/qrCode');
const { embedPayload } = require('../services/steganographyService');
const { embedViaPython, checkPythonLSBHealth } = require('../services/pythonLSBService');
const { addBlock } = require('../services/blockchainService');

// ─── Issue Certificate ────────────────────────────────────────────────────────
const issueCertificate = async (req, res) => {
  try {
    const {
      studentName, registerNumber, degree, branch,
      collegeName, issueDate, graduationYear, cgpa
    } = req.body;

    // Validate required fields
    if (!studentName || !registerNumber || !degree || !branch || !collegeName || !issueDate) {
      return res.status(400).json({ success: false, message: 'All required fields must be provided.' });
    }

    // 1. Generate unique certificate ID
    const certificateId = `CERT-${uuidv4().toUpperCase().replace(/-/g, '').slice(0, 16)}`;

    // 2. Serialize certificate metadata for hashing
    const metadata = { studentName, registerNumber, degree, branch, collegeName, issueDate, certificateId };
    const serialized = serializeCertificate(metadata);

    // 3. Generate SHA-256 and double SHA-256 hashes
    const originalHash = generateSHA256(serialized);
    const doubleHash = generateDoubleSHA256(serialized);

    // 4. Build hidden payload
    const hiddenPayload = {
      certificate_id: certificateId,
      sha256_hash: originalHash,
      double_hash: doubleHash,
      timestamp: new Date().toISOString(),
      issuer: collegeName,
      student: studentName,
      register: registerNumber
    };

    // 5. Create RSA digital signature
    const { signature: digitalSignature, publicKey } = createCertificateSignature(originalHash);

    // Add signature to payload
    hiddenPayload.digital_signature = digitalSignature.substring(0, 64); // Partial for space

    // 6. AES-encrypt the payload
    const encryptedPayload = aesEncrypt(hiddenPayload);

    // 7. Generate QR code
    const { qrDataUrl, verificationToken, verificationUrl } = await generateQRCode({
      certificateId,
      originalHash,
      issueDate,
      collegeName
    });

    // 8. Handle image steganography if image was uploaded
    let steganographicImagePath = null;
    let originalImagePath = null;
    let templateImagePath = null;

    if (req.files?.certificate?.[0]) {
      originalImagePath = req.files.certificate[0].path;
      const outputFilename = `stego-${certificateId}.png`;

      try {
        // ── Try Python LSB server first ──────────────────────────────────────
        const pythonHealth = await checkPythonLSBHealth();
        if (pythonHealth.online) {
          console.log('[CERT] Using Python LSB server for steganography...');
          const pyResult = await embedViaPython(originalImagePath, originalHash, outputFilename);
          if (pyResult.success) {
            steganographicImagePath = pyResult.relativePath;
            console.log(`[CERT] Python LSB embed success → ${outputFilename}`);
          } else {
            throw new Error(pyResult.error);
          }
        } else {
          // ── Fallback: JS Jimp steganography ────────────────────────────────
          console.warn('[CERT] Python LSB server offline, falling back to Jimp steganography...');
          const stegoResult = await embedPayload(originalImagePath, hiddenPayload, outputFilename);
          steganographicImagePath = stegoResult.relativePath;
        }
      } catch (stegoErr) {
        console.warn('[STEGO] Embedding failed:', stegoErr.message);
        // Continue certificate issuance even if stego fails
      }
    }

    if (req.files?.template?.[0]) {
      templateImagePath = req.files.template[0].path;
    }

    // 9. Add to blockchain ledger
    const block = await addBlock({
      certificateId,
      studentName,
      registerNumber,
      collegeName,
      degree,
      issueDate: new Date(issueDate),
      originalHash,
      doubleHash,
      issuedBy: req.user.name || req.user.email,
      action: 'ISSUE'
    });

    // 10. Save certificate to database
    const certificate = await Certificate.create({
      studentName,
      registerNumber,
      degree,
      branch,
      collegeName,
      issueDate: new Date(issueDate),
      graduationYear,
      cgpa,
      certificateId,
      originalHash,
      doubleHash,
      hiddenPayload: JSON.stringify(hiddenPayload),
      encryptedPayload,
      digitalSignature,
      publicKey,
      qrCodeData: qrDataUrl,
      qrVerificationToken: verificationToken,
      originalImagePath,
      steganographicImagePath,
      templateImagePath,
      blockHash: block.currentHash,
      blockIndex: block.blockIndex,
      issuedBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Certificate issued and secured successfully.',
      certificate: {
        id: certificate._id,
        certificateId,
        studentName,
        registerNumber,
        degree,
        branch,
        collegeName,
        issueDate,
        originalHash,
        doubleHash,
        digitalSignature: digitalSignature.substring(0, 32) + '...',
        qrCodeData: qrDataUrl,
        verificationUrl,
        steganographicImagePath,
        blockHash: block.currentHash,
        blockIndex: block.blockIndex,
        createdAt: certificate.createdAt
      }
    });
  } catch (err) {
    console.error('[CERT] Issue error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get All Certificates (Admin) ─────────────────────────────────────────────
const getCertificates = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.user.role !== 'admin') filter.issuedBy = req.user._id;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { studentName: { $regex: req.query.search, $options: 'i' } },
        { registerNumber: { $regex: req.query.search, $options: 'i' } },
        { certificateId: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const [certificates, total] = await Promise.all([
      Certificate.find(filter)
        .populate('issuedBy', 'name email organization')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Certificate.countDocuments(filter)
    ]);

    res.json({
      success: true,
      certificates,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get Single Certificate ───────────────────────────────────────────────────
const getCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findOne({
      $or: [{ _id: req.params.id }, { certificateId: req.params.id }]
    }).populate('issuedBy', 'name email organization');

    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found.' });
    }

    res.json({ success: true, certificate: cert });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Revoke Certificate ───────────────────────────────────────────────────────
const revokeCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.id });
    if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found.' });

    cert.status = 'revoked';
    await cert.save();

    // Add revocation to blockchain
    await addBlock({
      certificateId: cert.certificateId,
      studentName: cert.studentName,
      action: 'REVOKE',
      issuedBy: req.user.email
    });

    res.json({ success: true, message: 'Certificate revoked and recorded in ledger.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get Dashboard Stats ──────────────────────────────────────────────────────
const getDashboardStats = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { issuedBy: req.user._id };

    const [total, active, revoked, verifications] = await Promise.all([
      Certificate.countDocuments(filter),
      Certificate.countDocuments({ ...filter, status: 'active' }),
      Certificate.countDocuments({ ...filter, status: 'revoked' }),
      VerificationLog.countDocuments()
    ]);

    const recentCerts = await Certificate.find(filter)
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const verificationStats = await VerificationLog.aggregate([
      { $group: { _id: '$overallResult', count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      stats: { total, active, revoked, verifications },
      recentCertificates: recentCerts,
      verificationBreakdown: verificationStats
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  issueCertificate,
  getCertificates,
  getCertificate,
  revokeCertificate,
  getDashboardStats
};
