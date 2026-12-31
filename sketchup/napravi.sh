#!/bin/sh
# Pravi MiSt_Elementi.rbz (dodatak MiSt sa merenjem prostora) i verzija.json: po njemu se dodaci u SketchUp-u sami ažuriraju.
# Posle svake izmene dodatka MIST Merenje prvo ../sketchup-merenje/napravi.sh, pa ovo.
set -e
cd "$(dirname "$0")"
rm -f MiSt_Elementi.rbz
zip -qr -X MiSt_Elementi.rbz mist_elementi.rb mist_elementi
ruby -rjson -rdigest -e '
  f = ["mist_elementi.rb"] + Dir["mist_elementi/**/*"].select { |x| File.file?(x) }.sort
  h = ->(x) { Digest::SHA256.file(x).hexdigest }
  File.write("verzija.json", JSON.pretty_generate(
    "verzija" => File.read("mist_elementi/main.rb", encoding: "UTF-8")[/VERZIJA = "([\d.]+)"/, 1], "objavljeno" => Time.now.strftime("%Y-%m-%d"), "fajlovi" => f, "sha256" => f.to_h { |x| [x, h.(x)] },
    "merenje" => { "verzija" => File.read("../sketchup-merenje/mist_merenje.rb", encoding: "UTF-8")[/ext\.version = .([\d.]+)./, 1], "sha256" => h.("../sketchup-merenje/MIST_Merenje.rbz") }) + "\n")'
