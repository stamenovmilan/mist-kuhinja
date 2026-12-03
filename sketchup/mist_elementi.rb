# encoding: UTF-8
# MiSt – Elementi za kalkulaciju
# Prepoznaje elemente (korpuse) u aktivnom SketchUp modelu i čuva ih u fajl
# koji se učitava u aplikaciju MiSt Enterijer – Kalkulacija (sekcija „Obračun po elementima“).
require 'sketchup.rb'
require 'extensions.rb'

module MiSt
  module Elementi
    if file_loaded?(__FILE__)
      # Nova verzija instalirana dok SketchUp radi: odmah učitaj novi kod (bez restarta).
      MiSt::Elementi.ponovo_ucitaj(false) if MiSt::Elementi.respond_to?(:ponovo_ucitaj)
    else
      ext = SketchupExtension.new('MiSt – Elementi za kalkulaciju',
                                  File.join(File.dirname(__FILE__), 'mist_elementi', 'main'))
      ext.description = 'Prepoznaje elemente u modelu (frontovi, fioke, police, sudopera, rerna, aspirator, LED) ' \
                        'i čuva fajl za aplikaciju MiSt Enterijer – Kalkulacija. MiSt Kuhinja: uvoz kuhinje iz aplikacije (.mist / GitHub) za OpenCutList. ' \
                        'Nova verzija: Extensions → MiSt Elementi → Ažuriraj dodatak (.rbz), bez restarta.'
      ext.version = '1.11.0'
      ext.creator = 'MiSt Enterijer'
      Sketchup.register_extension(ext, true)
      file_loaded(__FILE__)
    end
  end
end
