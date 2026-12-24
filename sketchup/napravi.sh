#!/bin/sh
# Pravi MiSt_Elementi.rbz (dodatak MiSt sa merenjem prostora).
set -e
cd "$(dirname "$0")"
rm -f MiSt_Elementi.rbz
zip -qr -X MiSt_Elementi.rbz mist_elementi.rb mist_elementi
