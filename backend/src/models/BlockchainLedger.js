const mongoose = require('mongoose');

/**
 * Blockchain-inspired immutable ledger block schema.
 * Each certificate issuance creates a new block chained to the previous.
 */
const blockchainLedgerSchema = new mongoose.Schema({
  blockIndex: {
    type: Number,
    required: true,
    unique: true
  },
  previousHash: {
    type: String,
    required: true
  },
  currentHash: {
    type: String,
    required: true,
    unique: true
  },
  merkleRoot: {
    type: String   // Merkle root of transaction data
  },
  nonce: {
    type: Number,
    default: 0
  },
  difficulty: {
    type: Number,
    default: 2     // Number of leading zeros required in hash
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },

  // ─── Transaction Data ─────────────────────────────────────────────────────────
  transactionData: {
    certificateId: { type: String },
    studentName: { type: String },
    registerNumber: { type: String },
    collegeName: { type: String },
    degree: { type: String },
    issueDate: { type: Date },
    originalHash: { type: String },
    doubleHash: { type: String },
    issuedBy: { type: String },
    action: {
      type: String,
      enum: ['ISSUE', 'REVOKE', 'VERIFY', 'UPDATE'],
      default: 'ISSUE'
    }
  },

  // ─── Chain Integrity ──────────────────────────────────────────────────────────
  isGenesis: {
    type: Boolean,
    default: false
  },
  chainValid: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Prevent modification after creation (immutability simulation)
blockchainLedgerSchema.pre('findOneAndUpdate', function () {
  throw new Error('Blockchain ledger blocks are immutable and cannot be modified.');
});

blockchainLedgerSchema.index({ blockIndex: 1 });
blockchainLedgerSchema.index({ 'transactionData.certificateId': 1 });

module.exports = mongoose.model('BlockchainLedger', blockchainLedgerSchema);
