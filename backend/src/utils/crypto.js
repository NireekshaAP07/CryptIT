const crypto = require('crypto');
const CryptoJS = require('crypto-js');

const AES_KEY = process.env.AES_SECRET_KEY || 'zynex_default_32_char_secret_key';

// ─── SHA-256 Hash ─────────────────────────────────────────────────────────────
/**
 * Generate SHA-256 hash of a string
 * @param {string} data
 * @returns {string} hex hash
 */
const generateSHA256 = (data) => {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
};

// ─── Double SHA-256 Hash ──────────────────────────────────────────────────────
/**
 * Generate double SHA-256 (SHA256 of SHA256) — Bitcoin-style
 * @param {string} data
 * @returns {string} hex hash
 */
const generateDoubleSHA256 = (data) => {
  const firstHash = generateSHA256(data);
  return generateSHA256(firstHash);
};

// ─── HMAC-SHA256 ──────────────────────────────────────────────────────────────
/**
 * Generate HMAC-SHA256 for integrity verification
 * @param {string} data
 * @param {string} secret
 * @returns {string} hex HMAC
 */
const generateHMAC = (data, secret = AES_KEY) => {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
};

// ─── AES Encryption ───────────────────────────────────────────────────────────
/**
 * AES-256 encrypt a payload
 * @param {string|object} data
 * @returns {string} base64-encoded ciphertext
 */
const aesEncrypt = (data) => {
  const text = typeof data === 'object' ? JSON.stringify(data) : data;
  const encrypted = CryptoJS.AES.encrypt(text, AES_KEY).toString();
  return Buffer.from(encrypted).toString('base64');
};

/**
 * AES-256 decrypt a payload
 * @param {string} encryptedBase64
 * @returns {string} plaintext
 */
const aesDecrypt = (encryptedBase64) => {
  try {
    const encrypted = Buffer.from(encryptedBase64, 'base64').toString('utf8');
    const bytes = CryptoJS.AES.decrypt(encrypted, AES_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (err) {
    throw new Error('AES decryption failed: payload may be corrupted or tampered');
  }
};

// ─── Certificate Metadata Serializer ─────────────────────────────────────────
/**
 * Generate a deterministic canonical string from certificate metadata
 * This ensures the same hash is generated for the same certificate
 * @param {object} metadata
 * @returns {string}
 */
const serializeCertificate = (metadata) => {
  const fields = [
    metadata.studentName?.trim().toLowerCase(),
    metadata.registerNumber?.trim().toUpperCase(),
    metadata.degree?.trim().toLowerCase(),
    metadata.branch?.trim().toLowerCase(),
    metadata.collegeName?.trim().toLowerCase(),
    new Date(metadata.issueDate).toISOString().split('T')[0],
    metadata.certificateId?.trim()
  ];
  return fields.join('|');
};

// ─── Base64 Utilities ─────────────────────────────────────────────────────────
const toBase64 = (str) => Buffer.from(str).toString('base64');
const fromBase64 = (b64) => Buffer.from(b64, 'base64').toString('utf8');

// ─── Random Token ─────────────────────────────────────────────────────────────
const generateSecureToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

// ─── Verify Hash Match ────────────────────────────────────────────────────────
/**
 * Compare freshly generated hash with stored hash to detect tampering
 */
const verifyHashIntegrity = (metadata, storedHash) => {
  const serialized = serializeCertificate(metadata);
  const freshHash = generateSHA256(serialized);
  return {
    matches: freshHash === storedHash,
    freshHash,
    storedHash
  };
};

module.exports = {
  generateSHA256,
  generateDoubleSHA256,
  generateHMAC,
  aesEncrypt,
  aesDecrypt,
  serializeCertificate,
  toBase64,
  fromBase64,
  generateSecureToken,
  verifyHashIntegrity
};
