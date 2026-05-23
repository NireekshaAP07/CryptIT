#!/usr/bin/env bash
# ============================================================
# Zynex - Start Python LSB Steganography Server
# Usage: ./start.sh [port]
# Default port: 5002
# ============================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV_DIR="$SCRIPT_DIR/venv"
PORT="${1:-5002}"

echo ""
echo "  ╔═══════════════════════════════════════════════════╗"
echo "  ║   ZYNEX Python LSB Steganography Server           ║"
echo "  ║   Starting on port $PORT                             ║"
echo "  ╚═══════════════════════════════════════════════════╝"
echo ""

# ─── Create venv if not exists ────────────────────────────────────────────────
if [ ! -d "$VENV_DIR" ]; then
  echo "[SETUP] Creating Python virtual environment..."
  python3 -m venv "$VENV_DIR"
fi

# ─── Activate venv ────────────────────────────────────────────────────────────
source "$VENV_DIR/bin/activate"

# ─── Install/update dependencies into the venv ────────────────────────────────
echo "[SETUP] Installing dependencies into virtualenv..."
pip install -r "$SCRIPT_DIR/requirements.txt" -q
echo "[SETUP] Dependencies ready."

# ─── Run server using venv python3 ────────────────────────────────────────────
cd "$SCRIPT_DIR"
export LSB_PORT="$PORT"
export FLASK_DEBUG=true

echo "[SERVER] Starting Flask server on port $PORT..."
python3 app.py
