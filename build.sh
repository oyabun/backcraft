#!/bin/sh
# Regenerates the motif library and the three generated templates into src/data/.
set -e
cd "$(dirname "$0")"
mkdir -p generators/out
cd generators/out
node ../motifs.js && node ../barroco.js && node ../arcano.js && node ../laceria.js
cp lib.json barroco.json arcano.json laceria.json ../../src/data/
echo "copied into src/data/"
