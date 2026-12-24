# encoding: UTF-8
# MIST Merenje – SketchUp dodatak za merenje prostora
require 'sketchup.rb'
require 'extensions.rb'

module MIST
  module Merenje
    if file_loaded?(__FILE__)
      # nova verzija instalirana dok SketchUp radi: novi kod odmah, bez restarta
      load File.join(File.dirname(__FILE__), 'mist_merenje', 'main.rb')
    else
      ext = SketchupExtension.new('MIST Merenje', File.join(File.dirname(__FILE__), 'mist_merenje', 'main'))
      ext.description = 'Merenje prostora za kuhinje i nameštaj: unos mera (tastatura ili laser), slike zidova i crtanje prostora u modelu.'
      ext.version = '1.11.0'
      ext.creator = 'MiSt Enterijer'
      Sketchup.register_extension(ext, true)
      file_loaded(__FILE__)
    end
  end
end
