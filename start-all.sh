#!/usr/bin/env bash
# ============================================================
# Zynex - Start All Servers
# Launches: Python LSB server, Node.js backend, and frontend
# Usage: ./start-all.sh
# ============================================================

set -e
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "  ╔═══════════════════════════════════════════════════════════╗"
echo "  ║   ZYNEX - Starting All Services                           ║"
echo "  ║   Python LSB  → http://localhost:5002                     ║"
echo "  ║   Node.js API → http://localhost:3000                     ║"
echo "  ║   Frontend    → http://localhost:5173                     ║"
echo "  ╚═══════════════════════════════════════════════════════════╝"
echo ""

# ─── Python LSB server ────────────────────────────────────────────────────────
echo "[1/3] Starting Python LSB Steganography Server..."
cd "$ROOT/python-lsb-server"

if [ ! -d "venv" ]; then
  echo "      Creating Python virtualenv..."
  python3 -m venv venv
fi

bash "$ROOT/python-lsb-server/start.sh" 5002 &
PYTHON_PID=$!
echo "      ✓ Python LSB server started (PID $PYTHON_PID)"

# ─── Node.js backend ──────────────────────────────────────────────────────────
echo "[2/3] Starting Node.js backend..."
cd "$ROOT/backend"
npm run dev &
NODE_PID=$!
echo "      ✓ Node.js backend started (PID $NODE_PID)"

# ─── Frontend ─────────────────────────────────────────────────────────────────
echo "[3/3] Starting React frontend..."
cd "$ROOT/frontend"
npm run dev &
FRONTEND_PID=$!
echo "      ✓ Frontend started (PID $FRONTEND_PID)"

echo ""
echo "  All services started. Press Ctrl+C to stop all."
echo ""

# ─── Cleanup on exit ──────────────────────────────────────────────────────────
trap "echo ''; echo 'Stopping all services...'; kill $PYTHON_PID $NODE_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

wait
