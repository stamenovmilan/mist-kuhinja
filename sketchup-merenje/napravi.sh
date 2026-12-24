#!/bin/sh
# Pravi MIST_Merenje.rbz; ekrani i računica se uzimaju iz aplikacije, da uvek budu isti.
set -e
cd "$(dirname "$0")"
T=$(mktemp -d)
cp -r mist_merenje.rb mist_merenje "$T/"
node napravi.mjs "$T/mist_merenje/html"
rm -f MIST_Merenje.rbz
OVDE=$(pwd)
(cd "$T" && zip -qr -X "$OVDE/MIST_Merenje.rbz" mist_merenje.rb mist_merenje)
rm -r "$T"
