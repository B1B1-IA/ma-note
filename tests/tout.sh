#!/bin/sh
# Lance tous les contrôles et s'arrête au premier échec.
# Préparation : pip install playwright pillow && playwright install chromium
set -e
cd "$(dirname "$0")"
node --check ../app.js
node test_bareme.mjs
for t in test_*.py; do echo "== $t"; python3 "$t"; done
echo "TOUT EST BON"
