#!/bin/sh
# Local file:// images can't be uploaded directly to WebGL. Run after
# changing any landscape PNG. Canvas still uses the original prints.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
for scene in shore reach gale after; do
  cwebp -quiet -q 94 -m 6 "art/$scene.png" -o "$tmp"
  {
    printf "const %sTexture='data:image/webp;base64," "$scene"
    base64 < "$tmp" | tr -d '\n'
    printf "'\n"
  } > "art/$scene-texture.js"
done
