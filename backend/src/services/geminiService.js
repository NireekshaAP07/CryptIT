const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ─── Load Image as Base64 Part ────────────────────────────────────────────────
const imageToGenerativePart = (imagePath, mimeType = 'image/png') => {
  const imageBuffer = fs.readFileSync(imagePath);
  return {
    inlineData: {
      data: imageBuffer.toString('base64'),
      mimeType
    }
  };
};

const base64ToGenerativePart = (base64Data, mimeType = 'image/png') => {
  // Strip data URL prefix if present
  const base64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  return { inlineData: { data: base64, mimeType } };
};

// ─── Certificate Authenticity Analysis ───────────────────────────────────────
/**
 * Send two certificate images to Gemini Vision for forensic comparison.
 * Returns structured analysis result.
 *
 * @param {string} templateImagePath - Path to the original college certificate template
 * @param {string} uploadedImagePath - Path to the certificate uploaded by employer
 * @returns {Promise<object>} Structured AI analysis result
 */
const analyzeCertificateAuthenticity = async (templateImagePath, uploadedImagePath) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const templatePart = imageToGenerativePart(templateImagePath, getMimeType(templateImagePath));
    const uploadedPart = imageToGenerativePart(uploadedImagePath, getMimeType(uploadedImagePath));

    //     const prompt = `You are a forensic document authentication expert and AI-powered certificate verification system.

    // You are comparing two certificate images:
    // - IMAGE 1: The ORIGINAL college certificate template (ground truth)
    // - IMAGE 2: The certificate uploaded for verification (claimed to be genuine)

    // Perform a deep forensic analysis and compare them across ALL of the following dimensions:

    // 1. **Typography Analysis**: Font family, font size, font weight, character spacing, line height
    // 2. **Layout Structure**: Text alignment, margin consistency, element positioning, column structure
    // 3. **Visual Elements**: Seal/logo position and clarity, signature placement and authenticity, decorative borders
    // 4. **Color Analysis**: Background color, text color, seal color — look for inconsistencies
    // 5. **Image Quality**: Resolution, compression artifacts, blur patterns, JPEG artifacts
    // 6. **Text Content**: Look for altered text, replaced names, modified dates, changed grades
    // 7. **Metadata Indicators**: Evidence of digital editing tools, layering artifacts, clone-stamp marks
    // 8. **Pixel-Level Analysis**: Inconsistent noise patterns, edge sharpening around text, copy-paste regions
    // 9. **Overall Document Integrity**: Does the document look naturally printed or digitally edited?

    // Based on your analysis, respond ONLY with valid JSON in the following exact format (no markdown, no extra text):

    // {
    //   "authenticityScore": <number 0-100, higher means more authentic>,
    //   "tamperingConfidence": <number 0-100, higher means more likely tampered>,
    //   "verdict": "<one of: AUTHENTIC, LIKELY_AUTHENTIC, SUSPICIOUS, LIKELY_FAKE, FAKE>",
    //   "fontsMatch": <true|false>,
    //   "layoutMatch": <true|false>,
    //   "sealMatch": <true|false>,
    //   "signatureLocationMatch": <true|false>,
    //   "colorConsistency": <true|false>,
    //   "suspiciousRegions": "<describe any suspicious areas or 'None detected'>",
    //   "differenceSummary": "<summary of key differences found, or 'No significant differences detected'>",
    //   "tamperingTraces": "<list any tampering evidence or 'No tampering traces detected'>",
    //   "explanation": "<2-3 sentence professional explanation of the verification result>",
    //   "recommendations": "<suggested follow-up actions or 'No further action required'>"
    // }`;

    const result = await model.generateContent([prompt, templatePart, uploadedPart]);
    const response = await result.response;
    const text = response.text();

    // ─── Parse JSON Response ──────────────────────────────────────────────────
    let analysis;
    try {
      // Strip markdown code fences if present
      const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      analysis = JSON.parse(clean);
    } catch {
      // If JSON parsing fails, return structured error with raw response
      analysis = {
        authenticityScore: 50,
        tamperingConfidence: 50,
        verdict: 'UNKNOWN',
        fontsMatch: null,
        layoutMatch: null,
        sealMatch: null,
        signatureLocationMatch: null,
        colorConsistency: null,
        suspiciousRegions: 'Analysis parsing error',
        differenceSummary: 'Could not parse AI response',
        tamperingTraces: 'Unknown',
        explanation: 'AI analysis completed but response could not be parsed. Manual review required.',
        recommendations: 'Request manual document verification.',
        rawResponse: text,
        parseError: true
      };
    }

    return { success: true, analysis };
  } catch (error) {
    console.error('[GEMINI] Error:', error.message);
    return {
      success: false,
      error: error.message,
      analysis: {
        authenticityScore: 0,
        tamperingConfidence: 100,
        verdict: 'ERROR',
        explanation: `AI analysis failed: ${error.message}`,
        recommendations: 'Check Gemini API key and retry.'
      }
    };
  }
};

// ─── Single Image Analysis ────────────────────────────────────────────────────
/**
 * Analyze a single certificate image for signs of manipulation
 * (when no template is available)
 */
const analyzeSingleCertificate = async (imagePath) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    const imagePart = imageToGenerativePart(imagePath, getMimeType(imagePath));

    const prompt = `You are a forensic document expert. Analyze this certificate image for signs of digital manipulation, forgery, or tampering.

Look for:
- Text that appears edited or overlaid
- Font inconsistencies within the document
- Unnatural compression artifacts around text
- Clone-stamp or copy-paste evidence
- Color inconsistencies in backgrounds
- Misaligned elements
- Suspicious whitespace or erasure marks

Respond ONLY with valid JSON (no markdown):

{
  "manipulationScore": <0-100, higher means more manipulation>,
  "qualityScore": <0-100, document quality>,
  "issuesFound": ["<list of specific issues>"],
  "explanation": "<professional assessment>",
  "verdict": "<CLEAN|SUSPICIOUS|MANIPULATED>"
}`;

    const result = await model.generateContent([prompt, imagePart]);
    const text = result.response.text();
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const analysis = JSON.parse(clean);
    return { success: true, analysis };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ─── Generate Verification Report ────────────────────────────────────────────
/**
 * Generate a professional AI verification report based on all check results
 */
const generateVerificationReport = async (verificationData) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `You are a professional document forensics expert at Zynex Certificate Authority.
    
Generate a professional, detailed verification report based on these verification results:

${JSON.stringify(verificationData, null, 2)}

Write a professional report in the following JSON format (no markdown):
{
  "reportTitle": "Certificate Verification Report",
  "executiveSummary": "<2-3 sentences>",
  "securityChecks": {
    "hashVerification": "<PASS/FAIL with explanation>",
    "digitalSignature": "<PASS/FAIL with explanation>",
    "steganographicPayload": "<PASS/FAIL with explanation>",
    "qrCodeVerification": "<PASS/FAIL with explanation>",
    "aiAnalysis": "<PASS/FAIL with explanation>"
  },
  "overallConclusion": "<GENUINE/FAKE/MODIFIED/INCONCLUSIVE>",
  "confidenceLevel": "<HIGH/MEDIUM/LOW>",
  "recommendations": "<recommended actions>",
  "legalDisclaimer": "This report is generated by an automated AI system and should be used for reference purposes only."
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const report = JSON.parse(clean);
    return { success: true, report };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getMimeType = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  const mimeMap = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.bmp': 'image/bmp',
    '.tiff': 'image/tiff',
    '.webp': 'image/webp'
  };
  return mimeMap[ext] || 'image/png';
};

module.exports = {
  analyzeCertificateAuthenticity,
  analyzeSingleCertificate,
  generateVerificationReport,
  imageToGenerativePart,
  base64ToGenerativePart
};
