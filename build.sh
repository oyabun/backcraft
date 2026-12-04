#!/bin/sh
# Regenerates the motif library and the three generated templates, then embeds them into index.html.
set -e
cd "$(dirname "$0")/generators/out"
node ../motifs.js && node ../barroco.js && node ../arcano.js && node ../laceria.js
cd ../.. && node tools/embed.js
