const mongoose = require('mongoose');

const verificationLogSchema = new mongoose.Schema({
  certificateId: {
    type: String,
    required: true,
    index: true
  },
  certificate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Certificate'
  },
  verifier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifierEmail: {
    type: String
  },
  verifierOrganization: {
    type: String
  },

  // ─── Verification Results ─────────────────────────────────────────────────────
  overallResult: {
    type: String,
    enum: ['GENUINE', 'FAKE', 'MODIFIED', 'CORRUPTED', 'UNKNOWN'],
    required: true
  },
  hashMatch: {
    type: Boolean,
    default: false
  },
  signatureValid: {
    type: Boolean,
    default: false
  },
  steganographyValid: {
    type: Boolean,
    default: false
  },
  qrValid: {
    type: Boolean,
    default: false
  },

  // ─── AI Analysis ─────────────────────────────────────────────────────────────
  aiAnalysis: {
    authenticityScore: { type: Number, min: 0, max: 100 },
    tamperingConfidence: { type: Number, min: 0, max: 100 },
    differenceSummary: { type: String },
    suspiciousRegions: { type: String },
    explanation: { type: String },
    fontsMatch: { type: Boolean },
    layoutMatch: { type: Boolean },
    sealMatch: { type: Boolean },
    signatureLocationMatch: { type: Boolean },
    rawResponse: { type: String }
  },

  // ─── Tamper Details ──────────────────────────────────────────────────────────
  tamperDetails: {
    hashMismatch: { type: Boolean },
    signatureMismatch: { type: Boolean },
    payloadCorrupted: { type: Boolean },
    pixelManipulation: { type: Boolean },
    metadataAltered: { type: Boolean }
  },

  // ─── Request Info ────────────────────────────────────────────────────────────
  ipAddress: { type: String },
  userAgent: { type: String },
  uploadedFilePath: { type: String }

}, { timestamps: true });

verificationLogSchema.index({ createdAt: -1 });
verificationLogSchema.index({ overallResult: 1 });

module.exports = mongoose.model('VerificationLog', verificationLogSchema);
