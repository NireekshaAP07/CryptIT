const Certificate = require('../models/Certificate');
const VerificationLog = require('../models/VerificationLog');
const { verifyHashIntegrity } = require('../utils/crypto');
const { verifyCertificateSignature } = require('../utils/digitalSignature');
const { verifyQRToken } = require('../utils/qrCode');
const { extractPayload } = require('../services/steganographyService');
const { analyzeCertificateAuthenticity, analyzeSingleCertificate, generateVerificationReport } = require('../services/geminiService');
const { getBlockByCertificateId } = require('../services/blockchainService');
const fs = require('fs');

const verifyCertificate = async (req, res) => {
  const startTime = Date.now();
  const checks = { hashMatch: false, signatureValid: false, steganographyValid: false, qrValid: false, blockchainValid: false };
  let uploadedFilePath = null;
  let aiAnalysis = null;

  try {
    const { certificateId, qrToken } = req.body;
    if (!certificateId) return res.status(400).json({ success: false, message: 'Certificate ID is required.' });

    const cert = await Certificate.findOne({ certificateId }).lean();
    if (!cert) {
      return res.status(404).json({ success: false, overallResult: 'FAKE', message: 'Certificate ID not found. This certificate was never issued.' });
    }

    if (cert.status === 'revoked') {
      return res.json({ success: true, overallResult: 'REVOKED', message: 'Certificate has been officially revoked.', certificate: sanitizeCert(cert), checks });
    }

    // Hash check
    const metadata = { studentName: cert.studentName, registerNumber: cert.registerNumber, degree: cert.degree, branch: cert.branch, collegeName: cert.collegeName, issueDate: cert.issueDate, certificateId: cert.certificateId };
    const hashResult = verifyHashIntegrity(metadata, cert.originalHash);
    checks.hashMatch = hashResult.matches;

    // Signature check
    const sigResult = verifyCertificateSignature(cert.originalHash, cert.digitalSignature, cert.publicKey);
    checks.signatureValid = sigResult.valid;

    // QR check
    if (qrToken) {
      const qrResult = verifyQRToken(qrToken);
      checks.qrValid = qrResult.valid && qrResult.data?.certificateId === certificateId;
    } else { checks.qrValid = true; }

    // Steganography extraction
    if (req.file) {
      uploadedFilePath = req.file.path;
      const extractResult = await extractPayload(uploadedFilePath);
      if (extractResult.success) {
        const p = extractResult.payload;
        checks.steganographyValid = p?.certificate_id === certificateId && p?.sha256_hash === cert.originalHash;
      }
    } else { checks.steganographyValid = true; }

    // Blockchain check
    const block = await getBlockByCertificateId(certificateId);
    checks.blockchainValid = !!(block && block.transactionData?.originalHash === cert.originalHash);

    // Gemini AI analysis
    if (uploadedFilePath && cert.templateImagePath && fs.existsSync(cert.templateImagePath)) {
      const r = await analyzeCertificateAuthenticity(cert.templateImagePath, uploadedFilePath);
      if (r.success) aiAnalysis = r.analysis;
    } else if (uploadedFilePath) {
      const r = await analyzeSingleCertificate(uploadedFilePath);
      if (r.success) aiAnalysis = r.analysis;
    }

    const overallResult = determineVerdict(checks, aiAnalysis, cert);

    // AI report
    let aiReport = null;
    const rpt = await generateVerificationReport({ certificateId, overallResult, checks, aiAnalysis });
    if (rpt.success) aiReport = rpt.report;

    // Save log
    await VerificationLog.create({
      certificateId, certificate: cert._id, overallResult,
      verifier: req.user?._id, verifierEmail: req.user?.email,
      hashMatch: checks.hashMatch, signatureValid: checks.signatureValid,
      steganographyValid: checks.steganographyValid, qrValid: checks.qrValid,
      aiAnalysis: aiAnalysis ? { authenticityScore: aiAnalysis.authenticityScore, tamperingConfidence: aiAnalysis.tamperingConfidence, explanation: aiAnalysis.explanation } : null,
      tamperDetails: { hashMismatch: !checks.hashMatch, signatureMismatch: !checks.signatureValid, payloadCorrupted: !checks.steganographyValid, pixelManipulation: (aiAnalysis?.tamperingConfidence || 0) > 60 },
      ipAddress: req.ip, userAgent: req.headers['user-agent'], uploadedFilePath
    });

    await Certificate.findByIdAndUpdate(cert._id, { $inc: { verificationCount: 1 }, lastVerifiedAt: new Date() });

    res.json({
      success: true, overallResult, message: getVerdictMessage(overallResult),
      certificate: sanitizeCert(cert), checks, aiAnalysis, aiReport,
      blockchainBlock: block ? { blockIndex: block.blockIndex, currentHash: block.currentHash, timestamp: block.timestamp } : null,
      processingTime: `${Date.now() - startTime}ms`
    });
  } catch (err) {
    console.error('[VERIFY]', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const verifyByQR = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const { token } = req.query;
    const cert = await Certificate.findOne({ certificateId }).lean();
    if (!cert) return res.status(404).json({ success: false, overallResult: 'FAKE', message: 'Not found.' });
    const qrResult = token ? verifyQRToken(token) : { valid: true };
    const metadata = { studentName: cert.studentName, registerNumber: cert.registerNumber, degree: cert.degree, branch: cert.branch, collegeName: cert.collegeName, issueDate: cert.issueDate, certificateId: cert.certificateId };
    const hashResult = verifyHashIntegrity(metadata, cert.originalHash);
    res.json({ success: true, certificateId, overallResult: hashResult.matches && qrResult.valid ? 'GENUINE' : 'SUSPICIOUS', certificate: sanitizeCert(cert), qrValid: qrResult.valid, hashMatch: hashResult.matches });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getVerificationLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const [logs, total] = await Promise.all([
      VerificationLog.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('verifier', 'name email').lean(),
      VerificationLog.countDocuments()
    ]);
    res.json({ success: true, logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const determineVerdict = (checks, ai, cert) => {
  if (cert.status === 'revoked') return 'FAKE';
  if (!checks.hashMatch && !checks.signatureValid) return 'FAKE';
  if (!checks.hashMatch || !checks.signatureValid) return 'MODIFIED';
  const tamper = ai?.tamperingConfidence ?? 30;
  const auth = ai?.authenticityScore ?? 70;
  if (tamper > 80 || auth < 20) return 'FAKE';
  if (tamper > 60 || auth < 50) return 'MODIFIED';
  return 'GENUINE';
};

const getVerdictMessage = (v) => ({
  GENUINE: '✅ Certificate is GENUINE. All security checks passed.',
  FAKE: '❌ FAKE CERTIFICATE DETECTED. This document is not authentic.',
  MODIFIED: '⚠️ Certificate has been MODIFIED. Tampering detected.',
  CORRUPTED: '🔴 Certificate data is CORRUPTED.',
  REVOKED: '🚫 Certificate has been REVOKED.'
}[v] || 'Verification complete.');

const sanitizeCert = (c) => ({ certificateId: c.certificateId, studentName: c.studentName, registerNumber: c.registerNumber, degree: c.degree, branch: c.branch, collegeName: c.collegeName, issueDate: c.issueDate, status: c.status, blockHash: c.blockHash, blockIndex: c.blockIndex, qrCodeData: c.qrCodeData, createdAt: c.createdAt });

module.exports = { verifyCertificate, verifyByQR, getVerificationLogs };
