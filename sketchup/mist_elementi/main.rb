# encoding: UTF-8
require 'sketchup.rb'
require 'json'
require 'time'
require File.join(File.dirname(__FILE__), 'kuhinja')

module MiSt
  module Elementi
    VERZIJA = "1.22.0".freeze
    FASCIKLA = File.dirname(__FILE__)
    FAJLOVI_KODA = %w[kuhinja main].freeze

    module_function

    # ---------- Ažuriranje bez restarta SketchUp-a ----------

    # Ponovo učitava kod dodatka sa diska (posle instalacije nove verzije).
    def ponovo_ucitaj(javi = true)
      stari = $VERBOSE
      $VERBOSE = nil # bez upozorenja o ponovo definisanim konstantama
      begin
        FAJLOVI_KODA.each { |f| load File.join(FASCIKLA, "#{f}.rb") }
      ensure
        $VERBOSE = stari
      end
      UI.messagebox("MiSt Nameštaj (dodatak) #{MiSt::Elementi::VERZIJA} je učitan.\nRestart SketchUp-a nije potreban.") if javi
      true
    rescue StandardError, ScriptError => e
      UI.messagebox("Ponovno učitavanje nije uspelo:\n#{e.message}")
      false
    end

    # Instalira izabrani .rbz preko postojeće verzije i odmah učitava novi kod.
    def azuriraj_iz_rbz
      putanja = UI.openpanel("Izaberi novu verziju dodatka MiSt Nameštaj", nil, "SketchUp dodatak (*.rbz)|*.rbz||")
      return if putanja.nil?
      unless File.basename(putanja).downcase.end_with?(".rbz")
        UI.messagebox("Izaberi .rbz fajl dodatka.")
        return
      end
      begin
        Sketchup.install_from_archive(putanja)
      rescue Interrupt
        return # korisnik je odustao u SketchUp-ovom prozoru za instalaciju
      end
      ponovo_ucitaj(true)
    rescue StandardError => e
      UI.messagebox("Ažuriranje nije uspelo:\n#{e.message}")
    end

    unless file_loaded?(__FILE__)
      meni = UI.menu("Extensions").add_submenu("MiSt dodatak")
      meni.add_item("Ažuriraj dodatak (.rbz)…") { MiSt::Elementi.azuriraj_iz_rbz }
      meni.add_item("Ponovo učitaj dodatak") { MiSt::Elementi.ponovo_ucitaj(true) }
      file_loaded(__FILE__)
    end

    # Traka sa alatima „MiSt Nameštaj“: ikonica otvara aplikaciju MiSt Nameštaj.
    # Stara traka „MiSt Elementi“ (prepoznavanje) se sakriva ako je još otvorena u ovom pokretanju.
    def napravi_traku
      if @traka
        begin
          @traka.hide
        rescue StandardError
          nil
        end
        @traka = nil
      end
      return @traka_kuhinja if @traka_kuhinja
      cmd = UI::Command.new("Otvori MiSt Nameštaj") { MiSt::Kuhinja.otvori_aplikaciju }
      ikona = File.join(FASCIKLA, "ikone", "kuhinja.svg")
      cmd.small_icon = ikona
      cmd.large_icon = ikona
      cmd.tooltip = "Otvori aplikaciju MiSt Nameštaj"
      cmd.status_bar_text = "Otvara aplikaciju MiSt Nameštaj u prozoru SketchUp-a."
      traka = UI::Toolbar.new("MiSt Nameštaj")
      traka.add_item(cmd)
      traka.get_last_state == TB_NEVER_SHOWN ? traka.show : traka.restore
      @traka_kuhinja = traka
    rescue StandardError => e
      puts "MiSt Nameštaj: traka sa alatima nije napravljena (#{e.message})"
      nil
    end
    napravi_traku
  end
end
