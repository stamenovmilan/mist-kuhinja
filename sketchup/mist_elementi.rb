# encoding: UTF-8
# MiSt Nameštaj – SketchUp dodatak
# Otvara aplikaciju MiSt Nameštaj i uvozi kuhinju iz aplikacije u model.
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
      ext.description = 'MiSt Nameštaj: aplikacija u SketchUp-u (traka „MiSt Nameštaj“), uvoz kuhinje iz aplikacije (.mist / GitHub) za OpenCutList, ' \
                        'analiza prostora. Nova verzija: Extensions → MiSt dodatak → Ažuriraj dodatak (.rbz), bez restarta.'
      ext.version = '1.25.0'
      ext.creator = 'MiSt Enterijer'
      Sketchup.register_extension(ext, true)
      file_loaded(__FILE__)
    end
  end
end
