const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  // ─── Student Info ───────────────────────────────────────────────────────────
  studentName: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true
  },
  registerNumber: {
    type: String,
    required: [true, 'Register number is required'],
    trim: true
  },
  degree: {
    type: String,
    required: [true, 'Degree is required'],
    trim: true
  },
  branch: {
    type: String,
    required: [true, 'Branch is required'],
    trim: true
  },
  collegeName: {
    type: String,
    required: [true, 'College name is required'],
    trim: true
  },
  issueDate: {
    type: Date,
    required: [true, 'Issue date is required']
  },
  graduationYear: {
    type: Number
  },
  cgpa: {
    type: String
  },

  // ─── Certificate Identity ────────────────────────────────────────────────────
  certificateId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  // ─── Cryptographic Security Fields ──────────────────────────────────────────
  originalHash: {
    type: String,
    required: true  // SHA-256 hash of certificate metadata
  },
  doubleHash: {
    type: String,
    required: true  // SHA-256(SHA-256(metadata))
  },
  hiddenPayload: {
    type: String    // Plaintext payload JSON (reference only)
  },
  encryptedPayload: {
    type: String,
    required: true  // AES-encrypted payload (embedded in image via LSB)
  },
  digitalSignature: {
    type: String,
    required: true  // RSA signature of the hash
  },
  publicKey: {
    type: String,
    required: true  // RSA public key used for verification
  },

  // ─── QR Code ────────────────────────────────────────────────────────────────
  qrCodeData: {
    type: String    // Base64 encoded QR code image
  },
  qrVerificationToken: {
    type: String    // JWT-like token embedded in QR
  },

  // ─── Image Files ─────────────────────────────────────────────────────────────
  originalImagePath: {
    type: String    // Path to original uploaded certificate
  },
  steganographicImagePath: {
    type: String    // Path to image with hidden payload
  },
  templateImagePath: {
    type: String    // Path to college template image
  },

  // ─── Blockchain Ledger ───────────────────────────────────────────────────────
  blockHash: {
    type: String    // Hash of the block in the ledger
  },
  blockIndex: {
    type: Number
  },

  // ─── Metadata ────────────────────────────────────────────────────────────────
  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'revoked', 'expired', 'pending'],
    default: 'active'
  },
  verificationCount: {
    type: Number,
    default: 0
  },
  lastVerifiedAt: {
    type: Date
  }
}, { timestamps: true });

// ─── Indexes ──────────────────────────────────────────────────────────────────
certificateSchema.index({ registerNumber: 1, collegeName: 1 });
certificateSchema.index({ originalHash: 1 });
certificateSchema.index({ status: 1 });

module.exports = mongoose.model('Certificate', certificateSchema);
