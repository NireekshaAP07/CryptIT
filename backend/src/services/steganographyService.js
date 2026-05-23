const Jimp = require('jimp');
const path = require('path');
const fs = require('fs');
const { aesEncrypt, aesDecrypt } = require('../utils/crypto');

const STEGO_DIR = path.join(__dirname, '../../uploads/stego');
if (!fs.existsSync(STEGO_DIR)) fs.mkdirSync(STEGO_DIR, { recursive: true });

// ─── Constants ────────────────────────────────────────────────────────────────
const DELIMITER = '<<<ZYNEX_END>>>';
const HEADER_MAGIC = '<<<ZYNEX_STEGO_V1>>>';

// ─── Bit Manipulation Helpers ────────────────────────────────────────────────

/**
 * Convert a string to an array of bits (0s and 1s)
 */
const stringToBits = (str) => {
  const bits = [];
  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i);
    for (let b = 7; b >= 0; b--) {
      bits.push((charCode >> b) & 1);
    }
  }
  return bits;
};

/**
 * Convert array of bits back to string
 */
const bitsToString = (bits) => {
  let str = '';
  for (let i = 0; i < bits.length; i += 8) {
    const byte = bits.slice(i, i + 8).join('');
    str += String.fromCharCode(parseInt(byte, 2));
  }
  return str;
};

// ─── EMBED: Hide Payload in Image ────────────────────────────────────────────
/**
 * Embeds an encrypted payload into an image using LSB steganography.
 * Modifies the least significant bit of the red channel of each pixel.
 *
 * @param {string} imagePath - Path to the source image
 * @param {object|string} payload - The data to hide
 * @param {string} outputFilename - Output file name (without path)
 * @returns {Promise<{ outputPath: string, payloadSize: number, capacity: number }>}
 */
const embedPayload = async (imagePath, payload, outputFilename) => {
  // 1. Encrypt the payload
  const payloadStr = typeof payload === 'object' ? JSON.stringify(payload) : payload;
  const encrypted = aesEncrypt(payloadStr);

  // 2. Prepare the message: HEADER + encrypted + DELIMITER
  const message = HEADER_MAGIC + encrypted + DELIMITER;
  const bits = stringToBits(message);

  // 3. Load image
  const image = await Jimp.read(imagePath);
  const width = image.getWidth();
  const height = image.getHeight();
  const capacity = width * height; // One bit per pixel (red LSB)

  if (bits.length > capacity) {
    throw new Error(
      `Image too small to embed payload. Need ${bits.length} pixels, have ${capacity}.`
    );
  }

  // 4. Embed bits into LSB of red channel
  let bitIndex = 0;
  for (let y = 0; y < height && bitIndex < bits.length; y++) {
    for (let x = 0; x < width && bitIndex < bits.length; x++) {
      const pixel = Jimp.intToRGBA(image.getPixelColor(x, y));

      // Clear LSB of red channel and set it to current bit
      pixel.r = (pixel.r & 0xFE) | bits[bitIndex];
      bitIndex++;

      image.setPixelColor(Jimp.rgbaToInt(pixel.r, pixel.g, pixel.b, pixel.a), x, y);
    }
  }

  // 5. Save the steganographic image
  const outputPath = path.join(STEGO_DIR, outputFilename);
  await image.writeAsync(outputPath);

  return {
    outputPath,
    relativePath: `uploads/stego/${outputFilename}`,
    payloadSize: bits.length,
    capacity,
    utilizationPercent: ((bits.length / capacity) * 100).toFixed(2)
  };
};

// ─── EXTRACT: Extract Hidden Payload ─────────────────────────────────────────
/**
 * Extracts and decrypts the hidden payload from a steganographic image.
 *
 * @param {string} imagePath - Path to the steganographic image
 * @returns {Promise<{ success: boolean, payload?: object, error?: string }>}
 */
const extractPayload = async (imagePath) => {
  try {
    const image = await Jimp.read(imagePath);
    const width = image.getWidth();
    const height = image.getHeight();

    // 1. Extract LSBs from red channel
    const bits = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixel = Jimp.intToRGBA(image.getPixelColor(x, y));
        bits.push(pixel.r & 1);
      }
    }

    // 2. Convert bits to string
    const rawStr = bitsToString(bits);

    // 3. Check for magic header
    if (!rawStr.startsWith(HEADER_MAGIC)) {
      return {
        success: false,
        error: 'No valid steganographic payload found. This image may not contain hidden data or has been tampered with.'
      };
    }

    // 4. Extract message between header and delimiter
    const start = HEADER_MAGIC.length;
    const end = rawStr.indexOf(DELIMITER, start);

    if (end === -1) {
      return {
        success: false,
        error: 'Payload delimiter not found. Data may be corrupted or the image has been modified.'
      };
    }

    const encryptedPayload = rawStr.substring(start, end);

    // 5. Decrypt
    const decrypted = aesDecrypt(encryptedPayload);
    let payload;
    try {
      payload = JSON.parse(decrypted);
    } catch {
      payload = decrypted;
    }

    return { success: true, payload };

  } catch (error) {
    return {
      success: false,
      error: `Steganography extraction failed: ${error.message}`
    };
  }
};

// ─── Check Image Capacity ─────────────────────────────────────────────────────
/**
 * Check if an image has enough capacity to hold a payload
 */
const checkCapacity = async (imagePath, payloadStr) => {
  const image = await Jimp.read(imagePath);
  const capacity = image.getWidth() * image.getHeight();
  const required = stringToBits(HEADER_MAGIC + payloadStr + DELIMITER).length;
  return {
    capacity,
    required,
    sufficient: capacity >= required,
    utilizationPercent: ((required / capacity) * 100).toFixed(2)
  };
};

/**
 * Verify that an image contains a valid Zynex steganographic payload
 * without fully decrypting it
 */
const hasValidPayload = async (imagePath) => {
  const result = await extractPayload(imagePath);
  return result.success;
};

module.exports = {
  embedPayload,
  extractPayload,
  checkCapacity,
  hasValidPayload,
  stringToBits,
  bitsToString
};
