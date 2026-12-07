#!/usr/bin/env bash
# Converts src/assets/game PNGs into web-ready WebP (1x and @half) under public/game.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/src/assets/game"
OUT="$ROOT/public/game"
ROOM_IDS="about projects career tools family hobbies"
ROOM_MAX_BYTES=$((350 * 1024))
TOTAL_WARN_BYTES=$((6 * 1024 * 1024))

command -v magick >/dev/null || { echo "error: magick (ImageMagick) not found" >&2; exit 1; }
shopt -s nullglob

size_of() { wc -c < "$1" | tr -d ' '; }

# emit <input> <outdir> <name> <webp quality> [pre-ops...]
# Writes <name>.webp and <name>@half.webp (50%). Pre-ops run before resize.
emit() {
  local in="$1" dir="$2" name="$3" q="$4"; shift 4
  mkdir -p "$dir"
  magick "$in" "$@" -strip -quality "$q" "$dir/$name.webp"
  magick "$in" "$@" -strip -resize 50% -quality "$q" "$dir/$name@half.webp"
}

# Rooms: start at q80, step down to q50 if the full-size webp exceeds the budget.
emit_room() {
  local in="$1" dir="$2" name="$3"
  emit "$in" "$dir" "$name" 80
  if [ "$(size_of "$dir/$name.webp")" -gt "$ROOM_MAX_BYTES" ]; then
    echo "  note: $name.webp over 350KB at q80, retrying at q50"
    emit "$in" "$dir" "$name" 50
  fi
  if [ "$(size_of "$dir/$name.webp")" -gt "$ROOM_MAX_BYTES" ]; then
    echo "  warn: $name.webp still over 350KB at q50"
  fi
}

echo "== house"
for n in master minimap; do
  f="$SRC/house/$n.png"
  if [ -f "$f" ]; then emit "$f" "$OUT/house" "$n" 80; else echo "  skip: missing $f"; fi
done

echo "== rooms"
for id in $ROOM_IDS; do
  f="$SRC/rooms/$id.png"
  if [ -f "$f" ]; then emit_room "$f" "$OUT/rooms" "$id"; else echo "  skip: missing $f"; fi
  props=("$SRC/rooms/$id/props"/*.png)
  if [ ${#props[@]} -eq 0 ]; then echo "  skip: no props in $SRC/rooms/$id/props"; fi
  for p in "${props[@]}"; do
    emit "$p" "$OUT/rooms/$id/props" "$(basename "$p" .png)" 80 -trim +repage -resize "600x600>"  # props never render wider than ~400px
  done
done

echo "== characters"
chars=("$SRC/characters"/*.png)
if [ ${#chars[@]} -eq 0 ]; then echo "  skip: no sources in $SRC/characters"; fi
for c in "${chars[@]}"; do
  name="$(basename "$c" .png)"
  # Dad is 600px tall; the boys are 420px tall.
  case "$name" in
    dad) h=600 ;;
    *) h=420 ;;
  esac
  emit "$c" "$OUT/characters" "$name" 80 -trim +repage -resize "x$h"
done

# Sheets: one horizontal strip per character, equal bottom-aligned cells (frame order is read by boys.ts / house.ts).
echo "== sheets"
sheet() {
  local name="$1"; shift
  local frames=() f w=0 fw
  for f in "$@"; do [ -f "$SRC/characters/$f.png" ] || { echo "  skip $name: missing $f.png"; return; }; frames+=("$SRC/characters/$f.png"); done
  for f in "${frames[@]}"; do
    fw=$(magick "$f" -trim +repage -resize x420 -format %w info:); [ "$fw" -gt "$w" ] && w=$fw
  done
  local args=()
  for f in "${frames[@]}"; do args+=( \( "$f" -trim +repage -resize x420 -background none -gravity south -extent "${w}x420" \) ); done
  magick "${args[@]}" +append -strip -quality 85 "$OUT/characters/$name-sheet.webp"
  magick "${args[@]}" +append -strip -resize 50% -quality 85 "$OUT/characters/$name-sheet@half.webp"
  echo "  $name-sheet: ${#frames[@]} x ${w}x420"
}
for b in david ethan; do sheet "$b" "$b-run1" "$b-run2" "$b-jump" "$b-crouch"; done
# Dad: one 6-frame idle loop per room pose (dad-<room>-idle1..6.png).
for r in about projects career tools family hobbies; do
  sheet "dad-$r-idle" "dad-$r-idle"{1..6}
done

echo
echo "== sizes (public/game)"
if [ -d "$OUT" ]; then
  find "$OUT" -type f \( -name '*.webp' -o -name '*.avif' -o -name '*.png' \) | sort | while read -r f; do
    printf '  %8.1f KB  %s\n' "$(echo "$(size_of "$f") / 1024" | bc -l)" "${f#"$ROOT"/}"
  done
  total=$(find "$OUT" -type f -exec wc -c {} + | awk '$2 != "total" { s += $1 } END { print s + 0 }')
else
  total=0
  echo "  (no output directory yet)"
fi
printf '  total: %.2f MB\n' "$(echo "$total / 1048576" | bc -l)"
if [ "$total" -gt "$TOTAL_WARN_BYTES" ]; then
  echo "warning: public/game is over the 6 MB budget" >&2
fi
