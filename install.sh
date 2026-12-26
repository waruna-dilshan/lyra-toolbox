#!/data/data/com.termux/files/usr/bin/bash

echo "========================================"
echo "   Lyra Toolbox v2.0 Installer (Termux) "
echo "========================================"

echo "[1/4] Updating Termux packages..."
pkg update -y && pkg upgrade -y

echo "[2/4] Installing Git, Node.js, and Chromium..."
pkg install git nodejs chromium -y

echo "[3/4] Installing dependencies & linking CLI..."
npm install
chmod +x bin/lyra.js
npm link

echo "[4/4] Requesting storage permission..."
termux-setup-storage

echo ""
echo "Installation complete!"
echo "Type 'lyra' anywhere to launch the toolbox."
echo ""