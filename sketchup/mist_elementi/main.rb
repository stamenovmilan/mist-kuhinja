# encoding: UTF-8
require 'sketchup.rb'
require 'json'
require 'time'
require File.join(File.dirname(__FILE__), 'merenje')
require File.join(File.dirname(__FILE__), 'kuhinja')

module MiSt
  module Elementi
    VERZIJA = "2.11.0".freeze
    FASCIKLA = File.dirname(__FILE__)
    FAJLOVI_KODA = %w[merenje kuhinja main].freeze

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

    # Traka sa alatima „MiSt Nameštaj“: prva ikonica otvara aplikaciju MiSt Nameštaj, druga (pored nje) „Jedan korpus“.
    # Stara traka „MiSt Elementi“ (prepoznavanje) se sakriva ako je još otvorena u ovom pokretanju.
    def prikazi_traku
      napravi_traku unless @traka_kuhinja
      @traka_kuhinja.show
    rescue StandardError
      nil
    end

    def napravi_traku
      if @traka
        begin
          @traka.hide
        rescue StandardError
          nil
        end
        @traka = nil
      end
      unless @traka_kuhinja
        cmd = UI::Command.new("Otvori MiSt Nameštaj") { MiSt::Kuhinja.otvori_aplikaciju }
        ikona = File.join(FASCIKLA, "ikone", "kuhinja.svg")
        cmd.small_icon = ikona
        cmd.large_icon = ikona
        cmd.tooltip = "Otvori aplikaciju MiSt Nameštaj"
        cmd.status_bar_text = "Otvara aplikaciju MiSt Nameštaj u prozoru SketchUp-a."
        traka = UI::Toolbar.new("MiSt Nameštaj")
        traka.add_item(cmd)
        @traka_kuhinja = traka
        @traka_nova = true
      end
      # redosled na traci: otvori aplikaciju, jedan korpus, promeni mere korpusa, ubaci dezen, pa ostalo (25.12.); posle ažuriranja važi od sledećeg pokretanja SketchUp-a
      # dugme „Jedan korpus“ (dodaje se i posle ažuriranja dodatka, bez restarta SketchUp-a)
      unless @dugme_korpus
        k = UI::Command.new("Jedan korpus") { MiSt::Kuhinja.otvori_jedan_korpus }
        ikona_k = File.join(FASCIKLA, "ikone", "korpus.svg")
        k.small_icon = ikona_k
        k.large_icon = ikona_k
        k.tooltip = "Jedan korpus"
        k.status_bar_text = "Izaberite i podesite jedan korpus (kuhinja ili garderober) i ubacite ga u model – prati miš, klik ga spušta."
        @traka_kuhinja.add_item(k)
        @dugme_korpus = k
        unless @traka_nova
          begin
            if @traka_kuhinja.visible?
              @traka_kuhinja.hide
              @traka_kuhinja.show
            end
          rescue StandardError
            nil
          end
        end
      end
      # dugme „Promeni mere korpusa“: izabran korpus → nova širina / visina / dubina (debljine, kantovi i mesto ostaju)
      unless @dugme_mere
        mr = UI::Command.new("Promeni mere korpusa") { MiSt::Kuhinja.otvori_promenu_mera }
        ikona_m = File.join(FASCIKLA, "ikone", "mere.svg")
        mr.small_icon = ikona_m
        mr.large_icon = ikona_m
        mr.tooltip = "Promeni mere korpusa"
        mr.status_bar_text = "Kliknite na korpus, pa na ovo dugme: nova širina, visina ili dubina – ploče, front i leđa se prilagode, debljine i kantovi ostaju."
        @traka_kuhinja.add_item(mr)
        @dugme_mere = mr
        unless @traka_nova
          begin
            if @traka_kuhinja.visible?
              @traka_kuhinja.hide
              @traka_kuhinja.show
            end
          rescue StandardError
            nil
          end
        end
      end
      # dugme „Ubaci dezen“: dezen sa svim njegovim trakama u materijale modela (OpenCutList ih prepoznaje)
      unless @dugme_dezen
        dz = UI::Command.new("Ubaci dezen") { MiSt::Kuhinja.otvori_dezene }
        ikona_d = File.join(FASCIKLA, "ikone", "dezen.svg")
        dz.small_icon = ikona_d
        dz.large_icon = ikona_d
        dz.tooltip = "Ubaci dezen"
        dz.status_bar_text = "Izaberite dezen (pretraga, slike, debljina) – ulazi u model sa svim svojim trakama, spreman za OpenCutList."
        @traka_kuhinja.add_item(dz)
        @dugme_dezen = dz
        begin
          if !@traka_nova && @traka_kuhinja.visible?
            @traka_kuhinja.hide
            @traka_kuhinja.show
          end
        rescue StandardError
          nil
        end
      end
      # dugme „Trake i godovi ploče“: alat – klik na ploču pokazuje njen dezen, trake na ivicama i smer goda (ništa ne menja)
      unless @dugme_podaci
        pd = UI::Command.new("Trake i godovi ploče") { MiSt::Kuhinja.pokazi_podatke_ploce }
        ikona_p = File.join(FASCIKLA, "ikone", "podaci.svg")
        pd.small_icon = ikona_p
        pd.large_icon = ikona_p
        pd.tooltip = "Trake i godovi ploče"
        pd.status_bar_text = "Uključite, pa kliknite na ploču: zeleni krug sa brojem je traka na toj ivici, žute linije su smer goda. Ništa se ne menja u modelu."
        pd.set_validation_proc { MiSt::Kuhinja.alat_podaci ? MF_CHECKED : MF_ENABLED }
        @traka_kuhinja.add_item(pd)
        @dugme_podaci = pd
        unless @traka_nova
          begin
            if @traka_kuhinja.visible?
              @traka_kuhinja.hide
              @traka_kuhinja.show
            end
          rescue StandardError
            nil
          end
        end
      end
      # dugme „Natpisi na trakama“: ABS 2 mm / PVC 0,5 mm na ivicama – prikaži ili sakrij (2.11.0)
      unless @dugme_natpisi
        nt = UI::Command.new("Natpisi na trakama") { MiSt::Kuhinja.promeni_natpise }
        ikona_n = File.join(FASCIKLA, "ikone", "natpisi.svg")
        nt.small_icon = ikona_n
        nt.large_icon = ikona_n
        nt.tooltip = "Natpisi na trakama"
        nt.status_bar_text = "Na svakoj traci piše vrsta i debljina (ABS 2 mm, PVC 0,5 mm). Klik ih sakrije, sledeći ih vrati. Raniji projekti ih dobiju prvim klikom."
        nt.set_validation_proc { MiSt::Kuhinja.natpisi_ukljuceni? ? MF_CHECKED : MF_ENABLED }
        @traka_kuhinja.add_item(nt)
        @dugme_natpisi = nt
        begin
          if !@traka_nova && @traka_kuhinja.visible?
            @traka_kuhinja.hide
            @traka_kuhinja.show
          end
        rescue StandardError
          nil
        end
      end
      if @traka_nova
        @traka_kuhinja.get_last_state == TB_NEVER_SHOWN ? @traka_kuhinja.show : @traka_kuhinja.restore
        @traka_nova = false
      end
      @traka_kuhinja
    rescue StandardError => e
      puts "MiSt Nameštaj: traka sa alatima nije napravljena (#{e.message})"
      nil
    end
    napravi_traku
  end
end
