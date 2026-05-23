const crypto = require('crypto');
const BlockchainLedger = require('../models/BlockchainLedger');

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

// ─── Hash a Block ─────────────────────────────────────────────────────────────
/**
 * Generate SHA-256 hash of block data
 */
const hashBlock = (blockData) => {
  const str = JSON.stringify({
    blockIndex: blockData.blockIndex,
    previousHash: blockData.previousHash,
    timestamp: blockData.timestamp,
    transactionData: blockData.transactionData,
    nonce: blockData.nonce
  });
  return crypto.createHash('sha256').update(str).digest('hex');
};

// ─── Proof of Work (simplified) ───────────────────────────────────────────────
/**
 * Mine a block — find nonce such that hash starts with N zeros
 * Uses difficulty level 2 (prefix "00") for fast demo
 */
const mineBlock = (blockData, difficulty = 2) => {
  const prefix = '0'.repeat(difficulty);
  let nonce = 0;
  let hash;

  do {
    blockData.nonce = nonce;
    hash = hashBlock(blockData);
    nonce++;
  } while (!hash.startsWith(prefix));

  return { hash, nonce: nonce - 1 };
};

// ─── Create Genesis Block ─────────────────────────────────────────────────────
const createGenesisBlock = async () => {
  const existing = await BlockchainLedger.findOne({ blockIndex: 0 });
  if (existing) return existing;

  const genesisData = {
    blockIndex: 0,
    previousHash: GENESIS_HASH,
    timestamp: new Date('2024-01-01T00:00:00Z'),
    nonce: 0,
    transactionData: {
      action: 'ISSUE',
      certificateId: 'GENESIS',
      studentName: 'Genesis Block',
      registerNumber: '0000000',
      collegeName: 'Zynex System',
      degree: 'N/A',
      issueDate: new Date('2024-01-01'),
      originalHash: GENESIS_HASH,
      doubleHash: GENESIS_HASH,
      issuedBy: 'SYSTEM'
    }
  };

  const { hash, nonce } = mineBlock(genesisData);

  const genesis = new BlockchainLedger({
    ...genesisData,
    currentHash: hash,
    nonce,
    isGenesis: true,
    merkleRoot: crypto.createHash('sha256').update('GENESIS').digest('hex')
  });

  await genesis.save();
  console.log('[BLOCKCHAIN] Genesis block created:', hash);
  return genesis;
};

// ─── Add New Block ────────────────────────────────────────────────────────────
/**
 * Append a new block to the ledger
 * @param {object} transactionData
 * @returns {Promise<BlockchainLedger>}
 */
const addBlock = async (transactionData) => {
  // Ensure genesis block exists
  await createGenesisBlock();

  // Get the latest block
  const lastBlock = await BlockchainLedger.findOne().sort({ blockIndex: -1 }).lean();

  const newBlockData = {
    blockIndex: lastBlock.blockIndex + 1,
    previousHash: lastBlock.currentHash,
    timestamp: new Date(),
    nonce: 0,
    transactionData
  };

  // Mine the block
  const { hash, nonce } = mineBlock(newBlockData);

  // Compute Merkle root from transaction data
  const merkleRoot = crypto
    .createHash('sha256')
    .update(JSON.stringify(transactionData))
    .digest('hex');

  const newBlock = new BlockchainLedger({
    ...newBlockData,
    currentHash: hash,
    nonce,
    merkleRoot,
    difficulty: 2,
    chainValid: true
  });

  await newBlock.save();
  return newBlock;
};

// ─── Validate Entire Chain ────────────────────────────────────────────────────
/**
 * Validate the integrity of the entire blockchain
 * @returns {Promise<{ valid: boolean, invalidBlocks: number[], details: string }>}
 */
const validateChain = async () => {
  const blocks = await BlockchainLedger.find().sort({ blockIndex: 1 }).lean();

  if (blocks.length === 0) return { valid: true, invalidBlocks: [], details: 'Empty chain' };

  const invalidBlocks = [];

  for (let i = 1; i < blocks.length; i++) {
    const current = blocks[i];
    const previous = blocks[i - 1];

    // Check previous hash reference
    if (current.previousHash !== previous.currentHash) {
      invalidBlocks.push(current.blockIndex);
      continue;
    }

    // Re-compute current block hash and compare
    const recomputed = hashBlock({
      blockIndex: current.blockIndex,
      previousHash: current.previousHash,
      timestamp: current.timestamp,
      transactionData: current.transactionData,
      nonce: current.nonce
    });

    if (recomputed !== current.currentHash) {
      invalidBlocks.push(current.blockIndex);
    }
  }

  return {
    valid: invalidBlocks.length === 0,
    invalidBlocks,
    totalBlocks: blocks.length,
    details: invalidBlocks.length === 0
      ? `Chain is valid. All ${blocks.length} blocks are intact.`
      : `Chain integrity compromised at blocks: ${invalidBlocks.join(', ')}`
  };
};

// ─── Get Block for Certificate ────────────────────────────────────────────────
const getBlockByCertificateId = async (certificateId) => {
  return BlockchainLedger.findOne({ 'transactionData.certificateId': certificateId }).lean();
};

// ─── Get Full Chain ───────────────────────────────────────────────────────────
const getFullChain = async (page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const blocks = await BlockchainLedger.find()
    .sort({ blockIndex: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  const total = await BlockchainLedger.countDocuments();
  return { blocks, total, page, pages: Math.ceil(total / limit) };
};

module.exports = {
  addBlock,
  validateChain,
  createGenesisBlock,
  getBlockByCertificateId,
  getFullChain,
  hashBlock,
  mineBlock
};
