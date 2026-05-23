const forge = require('node-forge');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const KEYS_DIR = path.join(__dirname, '../../keys');

// Ensure keys directory exists
if (!fs.existsSync(KEYS_DIR)) {
  fs.mkdirSync(KEYS_DIR, { recursive: true });
}

// ─── Key Generation ───────────────────────────────────────────────────────────
/**
 * Generate a new RSA 2048-bit key pair
 * @returns {{ publicKey: string, privateKey: string }}
 */
const generateKeyPair = () => {
  const keypair = forge.pki.rsa.generateKeyPair({ bits: 2048, e: 0x10001 });
  const publicKey = forge.pki.publicKeyToPem(keypair.publicKey);
  const privateKey = forge.pki.privateKeyToPem(keypair.privateKey);
  return { publicKey, privateKey };
};

// ─── Load or Generate System Keys ────────────────────────────────────────────
let _systemKeys = null;

const getSystemKeys = () => {
  if (_systemKeys) return _systemKeys;

  const pubPath = path.join(KEYS_DIR, 'system_public.pem');
  const privPath = path.join(KEYS_DIR, 'system_private.pem');

  if (fs.existsSync(pubPath) && fs.existsSync(privPath)) {
    _systemKeys = {
      publicKey: fs.readFileSync(pubPath, 'utf8'),
      privateKey: fs.readFileSync(privPath, 'utf8')
    };
  } else {
    console.log('[KEYS] Generating new RSA 2048-bit system key pair...');
    _systemKeys = generateKeyPair();
    fs.writeFileSync(pubPath, _systemKeys.publicKey);
    fs.writeFileSync(privPath, _systemKeys.privateKey);
    console.log('[KEYS] System key pair generated and saved.');
  }

  return _systemKeys;
};

// ─── Sign Data ────────────────────────────────────────────────────────────────
/**
 * Create RSA-SHA256 digital signature
 * @param {string} data - Data to sign (usually the hash)
 * @param {string} [privateKeyPem] - Optional custom private key; uses system key if omitted
 * @returns {string} Base64-encoded signature
 */
const signData = (data, privateKeyPem = null) => {
  const pem = privateKeyPem || getSystemKeys().privateKey;
  const privateKey = forge.pki.privateKeyFromPem(pem);

  const md = forge.md.sha256.create();
  md.update(data, 'utf8');
  const signature = privateKey.sign(md);
  return forge.util.encode64(signature);
};

// ─── Verify Signature ─────────────────────────────────────────────────────────
/**
 * Verify RSA-SHA256 digital signature
 * @param {string} data - Original data that was signed
 * @param {string} signatureBase64 - Base64-encoded signature
 * @param {string} [publicKeyPem] - Optional custom public key; uses system key if omitted
 * @returns {{ valid: boolean, error?: string }}
 */
const verifySignature = (data, signatureBase64, publicKeyPem = null) => {
  try {
    const pem = publicKeyPem || getSystemKeys().publicKey;
    const publicKey = forge.pki.publicKeyFromPem(pem);

    const md = forge.md.sha256.create();
    md.update(data, 'utf8');
    const signatureBytes = forge.util.decode64(signatureBase64);
    const valid = publicKey.verify(md.digest().bytes(), signatureBytes);
    return { valid };
  } catch (error) {
    return { valid: false, error: error.message };
  }
};

// ─── Create Certificate Fingerprint ──────────────────────────────────────────
/**
 * Creates a unique fingerprint for a certificate by signing its hash
 */
const createCertificateSignature = (certificateHash) => {
  const { publicKey, privateKey } = getSystemKeys();
  const signature = signData(certificateHash, privateKey);
  return { signature, publicKey };
};

/**
 * Verify a certificate's signature against its hash
 */
const verifyCertificateSignature = (certificateHash, signature, publicKey) => {
  return verifySignature(certificateHash, signature, publicKey);
};

module.exports = {
  generateKeyPair,
  getSystemKeys,
  signData,
  verifySignature,
  createCertificateSignature,
  verifyCertificateSignature
};
