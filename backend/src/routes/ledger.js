const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getFullChain, validateChain, getBlockByCertificateId, createGenesisBlock } = require('../services/blockchainService');

// Get full blockchain with pagination
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const data = await getFullChain(page, limit);
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Validate entire chain integrity
router.get('/validate', protect, async (req, res) => {
  try {
    const result = await validateChain();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get block for a specific certificate
router.get('/certificate/:certificateId', protect, async (req, res) => {
  try {
    const block = await getBlockByCertificateId(req.params.certificateId);
    if (!block) return res.status(404).json({ success: false, message: 'No block found for this certificate.' });
    res.json({ success: true, block });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Initialize genesis block (admin only)
router.post('/genesis', protect, authorize('admin'), async (req, res) => {
  try {
    const genesis = await createGenesisBlock();
    res.json({ success: true, genesis });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
