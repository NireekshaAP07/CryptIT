"""
Zynex Python LSB Steganography Server
=======================================
Flask-based microservice for LSB steganography operations.

Endpoints:
  POST /api/lsb/embed    — Embed a hashcode into an image
  POST /api/lsb/extract  — Extract a hidden hashcode from an image
  POST /api/lsb/capacity — Check if an image can hold a given hashcode
  GET  /api/lsb/health   — Health check

The Node.js backend communicates with this server to offload
steganography operations to Python (Pillow + NumPy).
"""

import os
import io
import base64
import logging
from datetime import datetime, timezone

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from dotenv import load_dotenv

from lsb_engine import embed_hashcode, extract_hashcode, check_capacity

# Load environment variables from .env
load_dotenv()

# ─── App Configuration ────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app, origins=[os.getenv("BACKEND_URL"), os.getenv("FRONTEND_URL")])

# Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

# Upload limits
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024  # 50 MB

# Output directory for steganographic images
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)


# ─── Health Check ──────────────────────────────────────────────────────────────
@app.route("/api/lsb/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "service": "Zynex Python LSB Steganography Server",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "status": "operational"
    })


# ─── EMBED: Hide hashcode in image ────────────────────────────────────────────
@app.route("/api/lsb/embed", methods=["POST"])
def embed():
    """
    Embed a hashcode into an image using LSB steganography.

    Accepts either:
      - multipart/form-data with 'image' file + 'hashcode' field
      - JSON with 'image_base64' + 'hashcode' fields

    Returns:
      - The steganographic image as a file download (when multipart)
      - Or JSON with base64-encoded image (when JSON input)
    """
    try:
        hashcode = None
        image_bytes = None
        return_base64 = False

        # ─── Handle multipart form data ───────────────────────────────────
        if "image" in request.files:
            image_file = request.files["image"]
            if not image_file.filename:
                return jsonify({"success": False, "error": "No image file provided."}), 400

            image_bytes = image_file.read()
            hashcode = request.form.get("hashcode", "").strip()

        # ─── Handle JSON body ─────────────────────────────────────────────
        elif request.is_json:
            data = request.get_json()
            image_b64 = data.get("image_base64", "")
            hashcode = data.get("hashcode", "").strip()
            return_base64 = True

            if not image_b64:
                return jsonify({"success": False, "error": "No image_base64 provided."}), 400

            try:
                image_bytes = base64.b64decode(image_b64)
            except Exception:
                return jsonify({"success": False, "error": "Invalid base64 image data."}), 400

        else:
            return jsonify({"success": False, "error": "Request must be multipart/form-data or application/json."}), 400

        # ─── Validate ─────────────────────────────────────────────────────
        if not hashcode:
            return jsonify({"success": False, "error": "hashcode is required."}), 400

        if not image_bytes:
            return jsonify({"success": False, "error": "Image data is empty."}), 400

        logger.info(f"[EMBED] Hashcode length: {len(hashcode)}, Image size: {len(image_bytes)} bytes")

        # ─── Perform LSB embedding ────────────────────────────────────────
        result = embed_hashcode(image_bytes, hashcode)

        if not result["success"]:
            return jsonify({
                "success": False,
                "error": result["error"],
                "payload_size": result.get("payload_size"),
                "capacity": result.get("capacity")
            }), 422

        logger.info(
            f"[EMBED] Success — Payload: {result['payload_size']} bits, "
            f"Capacity: {result['capacity']} pixels, "
            f"Utilization: {result['utilization_percent']}%"
        )

        # ─── Return result ────────────────────────────────────────────────
        if return_base64:
            encoded = base64.b64encode(result["image_bytes"]).decode("utf-8")
            return jsonify({
                "success": True,
                "image_base64": encoded,
                "payload_size": result["payload_size"],
                "capacity": result["capacity"],
                "utilization_percent": result["utilization_percent"]
            })
        else:
            # Return as downloadable PNG file
            return send_file(
                io.BytesIO(result["image_bytes"]),
                mimetype="image/png",
                as_attachment=True,
                download_name="stego_output.png"
            )

    except Exception as e:
        logger.error(f"[EMBED] Error: {str(e)}", exc_info=True)
        return jsonify({"success": False, "error": str(e)}), 500


# ─── EXTRACT: Recover hashcode from image ─────────────────────────────────────
@app.route("/api/lsb/extract", methods=["POST"])
def extract():
    """
    Extract a hidden hashcode from a steganographic image.

    Accepts either:
      - multipart/form-data with 'image' file
      - JSON with 'image_base64' field

    Returns:
      - JSON with the extracted hashcode
    """
    try:
        image_bytes = None

        # ─── Handle multipart form data ───────────────────────────────────
        if "image" in request.files:
            image_file = request.files["image"]
            if not image_file.filename:
                return jsonify({"success": False, "error": "No image file provided."}), 400
            image_bytes = image_file.read()

        # ─── Handle JSON body ─────────────────────────────────────────────
        elif request.is_json:
            data = request.get_json()
            image_b64 = data.get("image_base64", "")

            if not image_b64:
                return jsonify({"success": False, "error": "No image_base64 provided."}), 400

            try:
                image_bytes = base64.b64decode(image_b64)
            except Exception:
                return jsonify({"success": False, "error": "Invalid base64 image data."}), 400

        else:
            return jsonify({"success": False, "error": "Request must be multipart/form-data or application/json."}), 400

        if not image_bytes:
            return jsonify({"success": False, "error": "Image data is empty."}), 400

        logger.info(f"[EXTRACT] Image size: {len(image_bytes)} bytes")

        # ─── Perform LSB extraction ───────────────────────────────────────
        result = extract_hashcode(image_bytes)

        if not result["success"]:
            return jsonify({
                "success": False,
                "error": result["error"]
            }), 422

        logger.info(f"[EXTRACT] Success — Hashcode: {result['hashcode'][:16]}...")

        return jsonify({
            "success": True,
            "hashcode": result["hashcode"]
        })

    except Exception as e:
        logger.error(f"[EXTRACT] Error: {str(e)}", exc_info=True)
        return jsonify({"success": False, "error": str(e)}), 500


# ─── CAPACITY: Check if image can hold hashcode ───────────────────────────────
@app.route("/api/lsb/capacity", methods=["POST"])
def capacity():
    """
    Check if an image has enough capacity to embed the given hashcode.

    Accepts multipart/form-data with 'image' file + 'hashcode' field,
    or JSON with 'image_base64' + 'hashcode' fields.
    """
    try:
        hashcode = None
        image_bytes = None

        if "image" in request.files:
            image_file = request.files["image"]
            image_bytes = image_file.read()
            hashcode = request.form.get("hashcode", "").strip()
        elif request.is_json:
            data = request.get_json()
            image_b64 = data.get("image_base64", "")
            hashcode = data.get("hashcode", "").strip()
            if image_b64:
                image_bytes = base64.b64decode(image_b64)
        else:
            return jsonify({"success": False, "error": "Invalid request format."}), 400

        if not image_bytes or not hashcode:
            return jsonify({"success": False, "error": "Both image and hashcode are required."}), 400

        result = check_capacity(image_bytes, hashcode)
        return jsonify(result)

    except Exception as e:
        logger.error(f"[CAPACITY] Error: {str(e)}", exc_info=True)
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Run Server ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    PORT = int(os.environ.get("LSB_PORT", 5002))
    DEBUG = os.environ.get("FLASK_DEBUG", "true").lower() == "true"

    print(f"""
    ╔═══════════════════════════════════════════════════╗
    ║   ZYNEX Python LSB Steganography Server           ║
    ║   Running on port {PORT}                             ║
    ║   Debug: {DEBUG}                                    ║
    ╚═══════════════════════════════════════════════════╝
    """)

    app.run(host="0.0.0.0", port=PORT, debug=DEBUG)
