#!/bin/sh
# Pravi MIST_Merenje.rbz; strana za merenje se uzima iz ../merenje, da uvek bude ista kao u aplikaciji.
set -e
cd "$(dirname "$0")"
T=$(mktemp -d)
cp -r mist_merenje.rb mist_merenje "$T/"
mkdir -p "$T/mist_merenje/html"
cp ../merenje/index.html "$T/mist_merenje/html/"
rm -f MIST_Merenje.rbz
OVDE=$(pwd)
(cd "$T" && zip -qr -X "$OVDE/MIST_Merenje.rbz" mist_merenje.rb mist_merenje)
rm -r "$T"
