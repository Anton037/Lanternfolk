#!/usr/bin/env bash
# Install headless CLI audio & graphics asset-pipeline tools for Riftline.
# Idempotent: safe to re-run in any fresh Linux/Ubuntu environment.
#
# Usage:
#   bash tools/setup-asset-tools.sh                 # Fast default: ffmpeg, sox, imagemagick, Pillow, numpy, scipy
#   bash tools/setup-asset-tools.sh --with-blender  # Also install headless Blender for 3D mesh baking/conversion

set -euo pipefail

WITH_BLENDER=0
for arg in "$@"; do
  case "$arg" in
    --with-blender) WITH_BLENDER=1 ;;
    -h|--help)
      sed -n '2,8p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

APT_PKGS=()
command -v ffmpeg >/dev/null 2>&1 || APT_PKGS+=(ffmpeg)
command -v sox >/dev/null 2>&1 || APT_PKGS+=(sox libsox-fmt-all)
command -v convert >/dev/null 2>&1 || APT_PKGS+=(imagemagick)
if [[ "$WITH_BLENDER" -eq 1 ]] && ! command -v blender >/dev/null 2>&1; then
  APT_PKGS+=(blender)
fi

if [[ "${#APT_PKGS[@]}" -gt 0 ]]; then
  echo "[setup-asset-tools] Installing apt packages: ${APT_PKGS[*]}"
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${APT_PKGS[@]}"
else
  echo "[setup-asset-tools] Required system packages already installed."
fi

echo "[setup-asset-tools] Ensuring Python asset packages (pillow, numpy, scipy)..."
python3 -m pip install -q --upgrade pillow numpy scipy

echo "[setup-asset-tools] Verifying installed tools:"
echo "  ffmpeg:      $(ffmpeg -version 2>&1 | head -n 1)"
echo "  sox:         $(sox --version 2>&1 | head -n 1)"
echo "  imagemagick: $(convert -version 2>&1 | head -n 1)"
if command -v blender >/dev/null 2>&1; then
  echo "  blender:     $(blender --version 2>&1 | head -n 1)"
fi
python3 -c "import PIL, numpy, scipy; print(f'  python:      Pillow {PIL.__version__}, NumPy {numpy.__version__}, SciPy {scipy.__version__}')"
echo "[setup-asset-tools] Ready."
