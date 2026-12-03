#!/usr/bin/env bash
# scripts/fleet_worker.sh — Linux / GitHub Fleet Worker for 33-Episode Batch
set -euo pipefail

EP_ID="${1:?Usage: ./scripts/fleet_worker.sh ep01}"
export TEMP="${RENDER_TMP_DIR:-/tmp/ricksclips-render-tmp}"
export TMP="$TEMP"
mkdir -p "$TEMP"

echo "[1/5] Preparing episode $EP_ID (TMP=$TEMP)..."
EP_DIR="episodes/$EP_ID"
mkdir -p "$EP_DIR/out"

if [[ -f "$EP_DIR/scene_source.blend" ]]; then
  echo "[2/5] Baking Blender Painterly-Realistic PBR -> Draco GLB..."
  blender --background "$EP_DIR/scene_source.blend" \
    --python blender/pbr_to_stylized_bake.py -- \
    --out "$EP_DIR/world.glb"
fi

echo "[3/5] Running Three.js 2K Render (1440x2560 @ 30fps)..."
# Replace with your repo's Remotion/Three.js CLI render command:
# npx remotion render src/index.ts "$EP_ID" "$EP_DIR/out/video_silent.mp4" --width=1440 --height=2560 --fps=30
# ffmpeg -y -i "$EP_DIR/out/video_silent.mp4" -i "$EP_DIR/audio/mix.wav" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k "$EP_DIR/out/master_2k_clean.mp4"

echo "[4/5] Building 2K RTL Arabic Captions + Running QA Gates..."
if [[ -f "$EP_DIR/words.json" && -f "$EP_DIR/out/master_2k_clean.mp4" ]]; then
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$EP_DIR/out/master_2k_clean.mp4")
  python3 captions/arabic_caption_engine.py \
    --words "$EP_DIR/words.json" \
    --out-dir "$EP_DIR/out" \
    --duration "$DUR" \
    --clean-video "$EP_DIR/out/master_2k_clean.mp4"
  python3 qa/short_qa.py "$EP_DIR/out/final_2k_ar.mp4" --out-dir "$EP_DIR/qa"
fi

echo "[5/5] Cleaning temporary Remotion/Chromium bundles (Anti-ENOSPC)..."
rm -rf "$TEMP"/remotion-webpack-bundle-* || true
echo "[DONE] Episode $EP_ID pipeline finished."
