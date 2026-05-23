"""
Zynex LSB Steganography Engine
================================
Core LSB (Least Significant Bit) steganography implementation for embedding
and extracting hash codes within certificate images.

Uses the Red channel LSB technique across all pixels for maximum capacity,
with a magic header + delimiter protocol for reliable extraction.
"""

import numpy as np
from PIL import Image
import io
import os

# ─── Protocol Constants ────────────────────────────────────────────────────────
MAGIC_HEADER = "<<<ZYNEX_LSB_V2>>>"
DELIMITER = "<<<ZYNEX_END>>>"


def string_to_bits(text: str) -> list[int]:
    """Convert a UTF-8 string into a list of bits (0s and 1s)."""
    bits = []
    for char in text:
        byte_val = ord(char)
        for i in range(7, -1, -1):
            bits.append((byte_val >> i) & 1)
    return bits


def bits_to_string(bits: list[int]) -> str:
    """Convert a list of bits back into a UTF-8 string."""
    chars = []
    for i in range(0, len(bits), 8):
        byte_bits = bits[i:i + 8]
        if len(byte_bits) < 8:
            break
        byte_val = 0
        for bit in byte_bits:
            byte_val = (byte_val << 1) | bit
        chars.append(chr(byte_val))
    return "".join(chars)


def embed_hashcode(image_bytes: bytes, hashcode: str, image_format: str = "PNG") -> dict:
    """
    Embed a hashcode into an image using LSB steganography.

    The hashcode is wrapped with a magic header and delimiter, then embedded
    into the least significant bit of the Red channel of each pixel.

    Args:
        image_bytes: Raw bytes of the source image.
        hashcode: The hash string to hide (e.g., SHA-256 hex digest).
        image_format: Output format (PNG recommended; JPEG is lossy and destroys LSB data).

    Returns:
        dict with keys:
            - success (bool)
            - image_bytes (bytes): The steganographic image as bytes.
            - payload_size (int): Number of bits embedded.
            - capacity (int): Total pixel capacity.
            - utilization_percent (str): How much of the image was used.
            - error (str|None): Error message if failed.
    """
    try:
        # 1. Load image
        img = Image.open(io.BytesIO(image_bytes))

        # Convert to RGBA to ensure we have an alpha channel for consistency
        if img.mode != "RGBA":
            img = img.convert("RGBA")

        pixels = np.array(img, dtype=np.uint8)
        height, width, channels = pixels.shape

        # 2. Prepare the message: HEADER + hashcode + DELIMITER
        message = MAGIC_HEADER + hashcode + DELIMITER
        bits = string_to_bits(message)
        total_pixels = height * width

        if len(bits) > total_pixels:
            return {
                "success": False,
                "error": f"Image too small. Need {len(bits)} pixels, have {total_pixels}.",
                "image_bytes": None,
                "payload_size": len(bits),
                "capacity": total_pixels,
                "utilization_percent": "N/A"
            }

        # 3. Flatten the red channel, embed bits into LSB
        red_channel = pixels[:, :, 0].flatten()

        for i, bit in enumerate(bits):
            # Clear the LSB and set it to our bit
            red_channel[i] = (red_channel[i] & 0xFE) | bit

        # 4. Reshape and write back
        pixels[:, :, 0] = red_channel.reshape(height, width)

        # 5. Save to bytes
        result_img = Image.fromarray(pixels, "RGBA")
        output_buffer = io.BytesIO()
        result_img.save(output_buffer, format="PNG")  # Always save as PNG (lossless)
        output_bytes = output_buffer.getvalue()

        utilization = (len(bits) / total_pixels) * 100

        return {
            "success": True,
            "image_bytes": output_bytes,
            "payload_size": len(bits),
            "capacity": total_pixels,
            "utilization_percent": f"{utilization:.2f}",
            "error": None
        }

    except Exception as e:
        return {
            "success": False,
            "error": f"LSB embedding failed: {str(e)}",
            "image_bytes": None,
            "payload_size": 0,
            "capacity": 0,
            "utilization_percent": "N/A"
        }


def extract_hashcode(image_bytes: bytes) -> dict:
    """
    Extract a hidden hashcode from a steganographic image.

    Reads the LSB of the Red channel of each pixel and reconstructs
    the hidden message, verifying the magic header and delimiter.

    Args:
        image_bytes: Raw bytes of the steganographic image.

    Returns:
        dict with keys:
            - success (bool)
            - hashcode (str|None): The extracted hashcode.
            - error (str|None): Error message if extraction failed.
    """
    try:
        # 1. Load image
        img = Image.open(io.BytesIO(image_bytes))
        if img.mode != "RGBA":
            img = img.convert("RGBA")

        pixels = np.array(img, dtype=np.uint8)

        # 2. Extract LSBs from Red channel
        red_channel = pixels[:, :, 0].flatten()
        bits = [int(pixel & 1) for pixel in red_channel]

        # 3. Convert bits to string
        raw_string = bits_to_string(bits)

        # 4. Verify magic header
        if not raw_string.startswith(MAGIC_HEADER):
            return {
                "success": False,
                "hashcode": None,
                "error": "No valid LSB payload found. Image may not contain hidden data or has been modified."
            }

        # 5. Extract hashcode between header and delimiter
        start = len(MAGIC_HEADER)
        end = raw_string.find(DELIMITER, start)

        if end == -1:
            return {
                "success": False,
                "hashcode": None,
                "error": "Payload delimiter not found. Data may be corrupted."
            }

        hashcode = raw_string[start:end]

        return {
            "success": True,
            "hashcode": hashcode,
            "error": None
        }

    except Exception as e:
        return {
            "success": False,
            "hashcode": None,
            "error": f"LSB extraction failed: {str(e)}"
        }


def check_capacity(image_bytes: bytes, hashcode: str) -> dict:
    """
    Check if an image has enough capacity to hold the given hashcode.

    Args:
        image_bytes: Raw bytes of the image.
        hashcode: The hashcode string to embed.

    Returns:
        dict with capacity info.
    """
    try:
        img = Image.open(io.BytesIO(image_bytes))
        width, height = img.size
        total_pixels = width * height

        message = MAGIC_HEADER + hashcode + DELIMITER
        required_bits = len(string_to_bits(message))

        return {
            "success": True,
            "width": width,
            "height": height,
            "capacity": total_pixels,
            "required": required_bits,
            "sufficient": total_pixels >= required_bits,
            "utilization_percent": f"{(required_bits / total_pixels) * 100:.2f}" if total_pixels > 0 else "N/A"
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }
