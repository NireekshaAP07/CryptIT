const QRCode = require('qrcode');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// ─── Generate Verification Token ─────────────────────────────────────────────
/**
 * Create a signed JWT token for QR code embedding
 * @param {object} payload
 * @returns {string} JWT token
 */
const generateVerificationToken = (payload) => {
  return jwt.sign(
    {
      certificateId: payload.certificateId,
      originalHash: payload.originalHash,
      issueDate: payload.issueDate,
      collegeName: payload.collegeName,
      iat: Math.floor(Date.now() / 1000)
    },
    process.env.JWT_SECRET,
    { noTimestamp: true } // We set iat manually for determinism
  );
};

/**
 * Verify QR token
 */
const verifyQRToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return { valid: true, data: decoded };
  } catch (err) {
    return { valid: false, error: err.message };
  }
};

// ─── Generate QR Code ─────────────────────────────────────────────────────────
/**
 * Generate QR code image as base64 data URL
 * @param {object} certificateData
 * @returns {Promise<{ qrDataUrl: string, verificationToken: string, verificationUrl: string }>}
 */
const generateQRCode = async (certificateData) => {
  const verificationToken = generateVerificationToken(certificateData);
  const verificationUrl = `${FRONTEND_URL}/verify/${certificateData.certificateId}?token=${verificationToken}`;

  const qrPayload = {
    certId: certificateData.certificateId,
    url: verificationUrl,
    hash: certificateData.originalHash?.substring(0, 16) + '...',  // Truncated for QR readability
    issued: certificateData.issueDate,
    by: certificateData.collegeName
  };

  const qrDataUrl = await QRCode.toDataURL(JSON.stringify(qrPayload), {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    quality: 1,
    margin: 1,
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    },
    width: 300
  });

  return { qrDataUrl, verificationToken, verificationUrl };
};

/**
 * Generate QR code as Buffer (for embedding into certificates)
 */
const generateQRCodeBuffer = async (certificateData) => {
  const verificationToken = generateVerificationToken(certificateData);
  const verificationUrl = `${FRONTEND_URL}/verify/${certificateData.certificateId}?token=${verificationToken}`;

  const buffer = await QRCode.toBuffer(verificationUrl, {
    errorCorrectionLevel: 'H',
    type: 'png',
    width: 200,
    margin: 1
  });

  return { buffer, verificationToken, verificationUrl };
};

module.exports = {
  generateQRCode,
  generateQRCodeBuffer,
  generateVerificationToken,
  verifyQRToken
};
