#!/usr/bin/env bash
# Compress every .glb/.gltf in public/models with gltf-transform:
#   - geometry: Meshopt (decoded by the app; no extra files)
#   - textures: KTX2 when KTX-Software's `toktx` is installed, otherwise WebP
#   - textures resized to at most 1024 px, unused data pruned, meshes welded/simplified
#
# Originals are kept in assets-src/models/ (outside public/, so they never deploy) and
# every run starts from those originals, so re-running never compresses twice.
#
# Usage:
#   scripts/optimize-models.sh                 # auto: ktx2 if toktx exists, else webp
#   scripts/optimize-models.sh --webp          # force WebP textures
#   scripts/optimize-models.sh --ktx2          # force KTX2 (needs toktx)
#   scripts/optimize-models.sh --dir some/dir  # optimise a different folder
set -euo pipefail

cd "$(dirname "$0")/.."

MODELS_DIR="public/models"
SRC_DIR="assets-src/models"
TEXTURES="auto"
CLI=(npx --yes @gltf-transform/cli@4)

while [[ $# -gt 0 ]]; do
  case "$1" in
    --webp) TEXTURES="webp" ;;
    --ktx2) TEXTURES="ktx2" ;;
    --dir) MODELS_DIR="$2"; shift ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
  shift
done

if [[ "$TEXTURES" == "auto" ]]; then
  if command -v toktx >/dev/null 2>&1; then TEXTURES="ktx2"; else TEXTURES="webp"; fi
fi
if [[ "$TEXTURES" == "ktx2" ]] && ! command -v toktx >/dev/null 2>&1; then
  echo "KTX2 needs 'toktx' from KTX-Software (https://github.com/KhronosGroup/KTX-Software)." >&2
  echo "Install it, or run with --webp." >&2
  exit 1
fi

shopt -s nullglob
models=("$MODELS_DIR"/*.glb "$MODELS_DIR"/*.gltf)
if [[ ${#models[@]} -eq 0 ]]; then
  echo "No models found in $MODELS_DIR — nothing to do."
  exit 0
fi

mkdir -p "$SRC_DIR"
echo "Optimising ${#models[@]} model(s) in $MODELS_DIR (textures: $TEXTURES)"
for model in "${models[@]}"; do
  name="$(basename "$model")"
  original="$SRC_DIR/$name"
  # First run: keep the untouched original. Later runs: always start from it.
  [[ -f "$original" ]] || cp "$model" "$original"

  out="${model%.*}.glb"
  before=$(wc -c < "$original")
  "${CLI[@]}" optimize "$original" "$out" \
    --compress meshopt \
    --texture-compress "$TEXTURES" \
    --texture-size 1024
  [[ "$out" != "$model" ]] && rm -f "$model" # .gltf input → single .glb output
  after=$(wc -c < "$out")
  printf '  %-32s %8d KB -> %8d KB\n' "$name" $((before / 1024)) $((after / 1024))
done
echo "Done. Originals are in $SRC_DIR/ (not deployed). Update JSON paths if a .gltf became .glb."
