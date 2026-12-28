#!/bin/sh
# Pravi MiSt-Namestaj.exe (jedan fajl, u njemu je i dodatak za SketchUp). Treba: dotnet SDK 8, zip.
set -e
cd "$(dirname "$0")"; mkdir -p obj; rm -f obj/dodatak.zip
(cd ../sketchup && zip -qr -X ../windows/obj/dodatak.zip mist_elementi.rb mist_elementi)
DOTNET_CLI_TELEMETRY_OPTOUT=1 dotnet build -c Release -v q -nologo
ls -la bin/Release/net48/MiSt-Namestaj.exe
