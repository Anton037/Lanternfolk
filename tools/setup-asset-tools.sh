#!/usr/bin/env bash
# Install the tools Lanternfolk's asset scripts need: ffmpeg (tools/pack-audio.mjs, tools/prep-audio.py)
# and Python with Pillow and NumPy (tools/build-art.py, tools/build-foley.py, tools/fetch-cc0-texture.py).
# Idempotent: safe to re-run in any fresh Debian/Ubuntu environment.
#
# Usage:
#   bash tools/setup-asset-tools.sh

set -euo pipefail

if [[ $# -gt 0 ]]; then
  sed -n '2,7p' "$0"
  exit 0
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "[setup-asset-tools] Installing ffmpeg"
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg
else
  echo "[setup-asset-tools] ffmpeg already installed."
fi

echo "[setup-asset-tools] Ensuring Python packages (pillow, numpy)..."
python3 -m pip install -q --upgrade pillow numpy

echo "[setup-asset-tools] Verifying installed tools:"
echo "  ffmpeg: $(ffmpeg -version 2>&1 | head -n 1)"
python3 -c "import PIL, numpy; print(f'  python: Pillow {PIL.__version__}, NumPy {numpy.__version__}')"
echo "[setup-asset-tools] Ready."
