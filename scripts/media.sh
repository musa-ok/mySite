#!/usr/bin/env bash
# Builds the web media for every project from the brag-output folders:
#   public/media/<slug>/video.mp4   1080p H.264, faststart (case study + hover preview)
#   public/media/<slug>/poster.webp the designed poster frame (1600 px)
#   public/media/<slug>/f1..f3.webp three stills from the video for the orbit rings and 3D panels
# Usage: scripts/media.sh [source folder] [slug]   (re-run after adding or changing a video; a slug builds only that project)
set -euo pipefail

DEFAULT_SRC="$HOME/Projects/VIDEOISFORPROJECT'S"
SRC="${1:-$DEFAULT_SRC}"
ONLY="${2:-}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/media"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# folder name in the source | slug on the site | three still times (s)
PROJECTS=(
  "AI Requirements Analyzer|ai-ra|2.4 9.5 13.5"
  "ARES|ares|4.2 10.5 13.8"
  "AskMyDocs|askmydocs|2.0 8.0 14.5"
  "F1 Telemetry AI|f1-telemetry|2.0 9.5 14.5"
  "Farmora Islands|farmora|2.0 9.0 15.5"
  "GridSentinel|gridsentinel|2.6 9.0 15.5"
  "KLAKET|klaket|3.6 8.5 12.5"
  "Nautiq|nautiq|4.5 10.5 14.5"
  "Settlex|settlex|2.6 9.0 13.5"
  "Sonobit|sonobit|4.0 9.0 16.0"
  "Yetenek Avcısı|yetenek-avcisi|5.0 9.0 15.0"
  "turkce-asistan-mistral-v1|turkce-asistan|3.8 8.0 12.5"
  "xlm_roberta_ner_musa|turkish-ner|3.8 8.5 12.5"
)

for row in "${PROJECTS[@]}"; do
  IFS="|" read -r folder slug times <<<"$row"
  [ -n "$ONLY" ] && [ "$slug" != "$ONLY" ] && continue
  in="$SRC/$folder/brag-output"
  [ -f "$in/brag.mp4" ] || { echo "skip: no video in $in" >&2; continue; }
  dst="$OUT/$slug"
  mkdir -p "$dst"
  echo "• $slug"

  ffmpeg -v error -y -i "$in/brag.mp4" -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p \
    -movflags +faststart -c:a aac -b:a 96k "$dst/video.mp4"

  sips -Z 1600 "$in/brag.jpg" --out "$TMP/poster.jpg" >/dev/null
  cwebp -quiet -q 80 "$TMP/poster.jpg" -o "$dst/poster.webp"

  i=1
  for t in $times; do
    ffmpeg -v error -y -ss "$t" -i "$in/brag.mp4" -frames:v 1 -vf scale=720:-2 -q:v 2 "$TMP/f$i.jpg"
    cwebp -quiet -q 78 "$TMP/f$i.jpg" -o "$dst/f$i.webp"
    i=$((i + 1))
  done
done

du -sh "$OUT"
