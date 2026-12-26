#!/data/data/com.termux/files/usr/bin/bash

echo "========================================"
echo "   Lyra Toolbox v2.0 Installer (Termux) "
echo "========================================"

echo "[1/3] Updating Termux & installing Node.js + Git..."
pkg update -y
pkg install git nodejs -y

echo "[2/3] Linking Lyra CLI..."
chmod +x bin/lyra.js
npm link

echo "[3/3] Requesting storage permission..."
termux-setup-storage

echo ""
echo "Installation complete! (Zero heavy downloads)"
echo "Type 'lyra' anywhere to launch the toolbox."
echo ""