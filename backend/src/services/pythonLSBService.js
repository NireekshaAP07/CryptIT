/**
 * Zynex - Python LSB Steganography Bridge Service
 * ================================================
 * Communicates with the Python LSB microservice to embed/extract
 * hashcodes in certificate images via LSB steganography.
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const PYTHON_LSB_URL = process.env.PYTHON_LSB_URL || 'http://localhost:5002';

const STEGO_OUTPUT_DIR = path.join(__dirname, '../../uploads/stego');
if (!fs.existsSync(STEGO_OUTPUT_DIR)) fs.mkdirSync(STEGO_OUTPUT_DIR, { recursive: true });

// ─── Health Check ─────────────────────────────────────────────────────────────
/**
 * Check if the Python LSB server is running and healthy.
 */
const checkPythonLSBHealth = async () => {
  try {
    const response = await axios.get(`${PYTHON_LSB_URL}/api/lsb/health`, { timeout: 5000 });
    return { online: true, ...response.data };
  } catch (err) {
    return { online: false, error: err.message };
  }
};

// ─── EMBED via Python ─────────────────────────────────────────────────────────
/**
 * Send an image + hashcode to the Python LSB server for embedding.
 * The Python server hides the hashcode in the image's pixel data
 * and returns the steganographic image.
 *
 * @param {string} imagePath - Path to the source image file
 * @param {string} hashcode - The hash string to embed (e.g., SHA-256 hex)
 * @param {string} outputFilename - Name for the output steganographic file
 * @returns {Promise<{ success, outputPath, relativePath, payloadSize, capacity, utilizationPercent }>}
 */
const embedViaPython = async (imagePath, hashcode, outputFilename) => {
  try {
    // 1. Create multipart form data with image file + hashcode
    const form = new FormData();
    form.append('image', fs.createReadStream(imagePath));
    form.append('hashcode', hashcode);

    // 2. Send to Python LSB server
    const response = await axios.post(`${PYTHON_LSB_URL}/api/lsb/embed`, form, {
      headers: {
        ...form.getHeaders()
      },
      responseType: 'arraybuffer',   // We expect a PNG image back
      timeout: 30000,                // 30s timeout
      maxContentLength: 50 * 1024 * 1024
    });

    // 3. Save the returned steganographic image
    const outputPath = path.join(STEGO_OUTPUT_DIR, outputFilename);
    fs.writeFileSync(outputPath, Buffer.from(response.data));

    console.log(`[LSB-BRIDGE] Embedded hashcode into ${outputFilename}`);

    return {
      success: true,
      outputPath,
      relativePath: `uploads/stego/${outputFilename}`,
      payloadSize: null,   // Info not available from binary response
      capacity: null,
      utilizationPercent: null
    };

  } catch (err) {
    // Try to extract error details from the Python server response
    let errorMsg = err.message;
    if (err.response?.data) {
      try {
        const errData = JSON.parse(Buffer.from(err.response.data).toString());
        errorMsg = errData.error || errorMsg;
      } catch { /* not JSON */ }
    }
    console.error(`[LSB-BRIDGE] Embed failed: ${errorMsg}`);
    return { success: false, error: errorMsg };
  }
};

// ─── EMBED via Python (Base64) ────────────────────────────────────────────────
/**
 * Alternative embed using base64 (useful when image is already in memory).
 *
 * @param {Buffer} imageBuffer - Image data as Buffer
 * @param {string} hashcode - The hash to embed
 * @param {string} outputFilename - Output filename
 * @returns {Promise<object>}
 */
const embedViaPythonBase64 = async (imageBuffer, hashcode, outputFilename) => {
  try {
    const imageBase64 = imageBuffer.toString('base64');

    const response = await axios.post(`${PYTHON_LSB_URL}/api/lsb/embed`, {
      image_base64: imageBase64,
      hashcode
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000,
      maxContentLength: 50 * 1024 * 1024
    });

    if (!response.data.success) {
      return { success: false, error: response.data.error };
    }

    // Decode the returned base64 image and save
    const stegoBuffer = Buffer.from(response.data.image_base64, 'base64');
    const outputPath = path.join(STEGO_OUTPUT_DIR, outputFilename);
    fs.writeFileSync(outputPath, stegoBuffer);

    return {
      success: true,
      outputPath,
      relativePath: `uploads/stego/${outputFilename}`,
      payloadSize: response.data.payload_size,
      capacity: response.data.capacity,
      utilizationPercent: response.data.utilization_percent
    };

  } catch (err) {
    console.error(`[LSB-BRIDGE] Base64 embed failed: ${err.message}`);
    return { success: false, error: err.message };
  }
};

// ─── EXTRACT via Python ───────────────────────────────────────────────────────
/**
 * Send a steganographic image to the Python server for extraction.
 *
 * @param {string} imagePath - Path to the steganographic image
 * @returns {Promise<{ success, hashcode, error }>}
 */
const extractViaPython = async (imagePath) => {
  try {
    const form = new FormData();
    form.append('image', fs.createReadStream(imagePath));

    const response = await axios.post(`${PYTHON_LSB_URL}/api/lsb/extract`, form, {
      headers: form.getHeaders(),
      timeout: 30000
    });

    return response.data;

  } catch (err) {
    let errorMsg = err.message;
    if (err.response?.data) {
      errorMsg = err.response.data.error || errorMsg;
    }
    console.error(`[LSB-BRIDGE] Extract failed: ${errorMsg}`);
    return { success: false, hashcode: null, error: errorMsg };
  }
};

// ─── CAPACITY CHECK via Python ────────────────────────────────────────────────
/**
 * Check if an image has enough pixel capacity for a given hashcode.
 *
 * @param {string} imagePath - Path to the image
 * @param {string} hashcode - The hashcode to check capacity for
 * @returns {Promise<object>}
 */
const checkCapacityViaPython = async (imagePath, hashcode) => {
  try {
    const form = new FormData();
    form.append('image', fs.createReadStream(imagePath));
    form.append('hashcode', hashcode);

    const response = await axios.post(`${PYTHON_LSB_URL}/api/lsb/capacity`, form, {
      headers: form.getHeaders(),
      timeout: 10000
    });

    return response.data;

  } catch (err) {
    console.error(`[LSB-BRIDGE] Capacity check failed: ${err.message}`);
    return { success: false, error: err.message };
  }
};

module.exports = {
  checkPythonLSBHealth,
  embedViaPython,
  embedViaPythonBase64,
  extractViaPython,
  checkCapacityViaPython
};
