# encoding: UTF-8
require 'sketchup.rb'
require 'json'
require 'time'
require File.join(File.dirname(__FILE__), 'analiza')
require File.join(File.dirname(__FILE__), 'model_citac')
require File.join(File.dirname(__FILE__), 'kuhinja')

module MiSt
  module Elementi
    VERZIJA = "1.17.0".freeze
    FORMAT = "mist-sketchup-elementi".freeze
    VERZIJA_FORMATA = 1
    DIALOG_HTML = File.join(File.dirname(__FILE__), 'dialog.html')
    FASCIKLA = File.dirname(__FILE__)
    FAJLOVI_KODA = %w[analiza model_citac kuhinja main].freeze

    module_function

    # ---------- Ažuriranje bez restarta SketchUp-a ----------

    # Ponovo učitava kod dodatka sa diska (posle instalacije nove verzije).
    # Otvoren prozor se zatvara i otvara ponovo, da bi dobio novi izgled.
    def ponovo_ucitaj(javi = true)
      bio_otvoren = @dialog && @dialog.visible?
      if @dialog
        @dialog.close
        @dialog = nil
      end
      stari = $VERBOSE
      $VERBOSE = nil # bez upozorenja o ponovo definisanim konstantama
      begin
        FAJLOVI_KODA.each { |f| load File.join(FASCIKLA, "#{f}.rb") }
      ensure
        $VERBOSE = stari
      end
      MiSt::Elementi.pokreni if bio_otvoren
      UI.messagebox("MiSt Elementi #{MiSt::Elementi::VERZIJA} je učitan.\nRestart SketchUp-a nije potreban.") if javi
      true
    rescue StandardError, ScriptError => e
      UI.messagebox("Ponovno učitavanje nije uspelo:\n#{e.message}")
      false
    end

    # Instalira izabrani .rbz preko postojeće verzije i odmah učitava novi kod.
    def azuriraj_iz_rbz
      putanja = UI.openpanel("Izaberi novu verziju dodatka MiSt Elementi", nil, "SketchUp dodatak (*.rbz)|*.rbz||")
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

    def prepoznaj
      model = Sketchup.active_model
      rez = ModelCitac.citaj(model)
      @pod = Analiza.pod_od(rez[:kandidati])
      elementi = Analiza.obradi(rez[:kandidati], rez[:markeri], pod: @pod, masine: rez[:masine])
      @kuhinja = elementi.any? { |e| %w[KUHINJA GORNJI].include?(e["tip"]) }
      @putanje = {}
      (rez[:kandidati] + rez[:masine]).each { |k| @putanje[k[:id]] = k[:putanja] || [] }
      @elementi_ids = elementi.flat_map { |e| e["ids"] }
      {
        "verzija" => VERZIJA,
        "model" => model.title.to_s.empty? ? "Bez naziva" : model.title.to_s,
        "izvor" => rez[:izvor],
        "korpusa" => rez[:kandidati].size,
        "markera" => rez[:markeri].map { |m| "#{m[:vrsta]}: #{m[:ime]}" },
        "rucice" => model.get_attribute(DICT_MODELA, "rucice", true) != false,
        "projekat" => procitaj_projekat(model),
        "elementi" => elementi
      }
    end

    DICT_MODELA = "MiSt_Model".freeze

    # LED napajanje / daljinski i diht lajsna: podešavanja za celu kuhinju, pamte se u modelu.
    def procitaj_projekat(model)
      h = JSON.parse(model.get_attribute(DICT_MODELA, "projekat", "{}").to_s)
      h.is_a?(Hash) ? h : {}
    rescue StandardError
      {}
    end

    def zapamti_projekat(json)
      h = JSON.parse(json.to_s)
      return unless h.is_a?(Hash)
      model = Sketchup.active_model
      model.start_operation("MiSt Elementi: LED i diht lajsna", true)
      model.set_attribute(DICT_MODELA, "projekat", JSON.generate(h.select { |k, _| %w[ledSnaga ledDaljinski dihtLajsna uredjaji].include?(k) }))
      model.commit_operation
    rescue StandardError => e
      puts "MiSt Elementi: projekat: #{e.message}"
    end

    # „Frontovi imaju ručice“ pamti se u modelu (važi za ceo projekat).
    def zapamti_rucice(json)
      vrednost = JSON.parse("[#{json}]").first != false
      model = Sketchup.active_model
      model.start_operation("MiSt Elementi: ručice", true)
      model.set_attribute(DICT_MODELA, "rucice", vrednost)
      model.commit_operation
    rescue StandardError => e
      puts "MiSt Elementi: ručice: #{e.message}"
    end

    def pokreni
      if @dialog && @dialog.visible?
        @dialog.bring_to_front
        posalji_rezultat
        return
      end
      @dialog = UI::HtmlDialog.new(
        dialog_title: "MiSt – Elementi za kalkulaciju",
        preferences_key: "MiSt_Elementi",
        width: 1280, height: 720, min_width: 760, min_height: 400,
        style: UI::HtmlDialog::STYLE_DIALOG
      )
      # HTML se čita sa diska pri svakom otvaranju (set_html), da SketchUp ne prikaže stari prozor iz keša posle ažuriranja.
      @dialog.set_html(File.read(DIALOG_HTML, encoding: "UTF-8"))
      @dialog.add_action_callback("spreman") { |_c, _a| posalji_rezultat }
      @dialog.add_action_callback("ponovo") { |_c, _a| posalji_rezultat }
      @dialog.add_action_callback("sacuvaj") { |_c, json| sacuvaj(json) }
      @dialog.add_action_callback("pokazi") { |_c, json| pokazi(json) }
      # Dijagnostika: prvo se prikaže u prozoru (može da se menja), pa se tek onda čuva.
      @dialog.add_action_callback("dijagnostika") { |_c, _a| prikazi_dijagnostiku }
      @dialog.add_action_callback("sacuvaj_dijagnostiku") { |_c, tekst| sacuvaj_tekst_dijagnostike(tekst) }
      @dialog.add_action_callback("zapamti") { |_c, json| zapamti(json) }
      @dialog.add_action_callback("zaboravi") { |_c, json| zaboravi(json) }
      @dialog.add_action_callback("preimenuj") { |_c, json| preimenuj(json) }
      @dialog.add_action_callback("rucice") { |_c, json| zapamti_rucice(json) }
      @dialog.add_action_callback("projekat") { |_c, json| zapamti_projekat(json) }
      @dialog.add_action_callback("aktivni") { |_c, json| oznaci_aktivne(json) }
      @dialog.add_action_callback("izaberi") { |_c, json| izaberi_u_modelu(JSON.parse(json.to_s), false) }
      @dialog.set_on_closed { odvezi_posmatraca; ugasi_okvire }
      @dialog.show
      povezi_posmatraca
    end

    def js(fn, podaci)
      @dialog.execute_script("#{fn}(#{JSON.generate(podaci)})") if @dialog
    end

    def posalji_rezultat
      js("prikazi", prepoznaj)
    rescue StandardError => e
      js("greska", "Prepoznavanje nije uspelo: #{e.message}")
      puts "MiSt Elementi: #{e.class}: #{e.message}\n#{e.backtrace.first(8).join("\n")}"
    end

    def podrazumevana_fascikla
      p = Sketchup.active_model.path.to_s
      p.empty? ? nil : File.dirname(p)
    end

    def bezbedno_ime(s)
      s.to_s.gsub(/[\\\/:*?"<>|]+/, "_").strip
    end

    DICT = ModelCitac::DICT
    INTERNA_POLJA = %w[ids ukljucen sema slika model3d rucno vrsta_info].freeze

    def entiteti(model, ids)
      (ids || []).map { |id| model.find_entity_by_id(id.to_i) }.compact
    end

    # Ručna oznaka iz prozora → odmah se pamti u grupi (atribut MiSt_Element/rucno).
    # { ids: [...], rucno: { polje: vrednost }, imenuj: true } — imenuj: upiši i naziv grupe.
    def zapamti(json)
      p = JSON.parse(json.to_s)
      model = Sketchup.active_model
      ents = entiteti(model, p["ids"])
      if ents.empty?
        js("poruka", "Grupa nije pronađena u modelu (klikni „Ponovo prepoznaj“).")
        return
      end
      rucno = p["rucno"].is_a?(Hash) ? p["rucno"].select { |k, _| Analiza::RUCNA_POLJA.include?(k) } : {}
      model.start_operation("MiSt Elementi: zapamti oznaku", true)
      ents.each do |e|
        if rucno.empty?
          e.delete_attribute(DICT, "rucno")
        else
          e.set_attribute(DICT, "rucno", JSON.generate(rucno))
        end
        naziv = rucno["naziv"].to_s.strip
        e.name = naziv if p["imenuj"] && !naziv.empty?
      end
      model.commit_operation
      js("poruka", rucno.empty? ? "Vraćeno na automatsko prepoznavanje." :
                                  "Zapamćeno u modelu (#{ents.size == 1 ? '1 grupa' : "#{ents.size} grupe"}): #{rucno.keys.join(', ')}")
    rescue StandardError => e
      begin
        Sketchup.active_model.abort_operation
      rescue StandardError
        nil
      end
      js("poruka", "Pamćenje nije uspelo: #{e.message}")
    end

    # Vrsta se promenila (npr. štiklirana žica) → grupe čije je ime bilo stari automatski naziv dobijaju novi.
    # { ids: [...], staro: "Donji kuhinjski jednokrilni 25", novo: "Element sa žicom 25" }
    def preimenuj(json)
      p = JSON.parse(json.to_s)
      staro = p["staro"].to_s.strip
      novo = p["novo"].to_s.strip
      return if staro.empty? || novo.empty? || staro == novo
      model = Sketchup.active_model
      ents = entiteti(model, p["ids"]).select { |e| e.name.to_s.strip == staro }
      return if ents.empty?
      model.start_operation("MiSt Elementi: novi naziv grupe", true)
      ents.each { |e| e.name = novo }
      model.commit_operation
    rescue StandardError => e
      puts "MiSt Elementi: preimenovanje: #{e.message}"
    end

    def zaboravi(json)
      ids = JSON.parse(json.to_s)
      zapamti(JSON.generate("ids" => ids, "rucno" => {}))
      posalji_rezultat
    end

    # Pri čuvanju fajla: u svaku grupu upiši šta je prepoznato, a grupe bez imena dobijaju naziv elementa.
    def upisi_prepoznato(model, elementi)
      model.start_operation("MiSt Elementi: upiši prepoznato", true)
      sada = Time.now.iso8601
      elementi.each do |e|
        podaci = JSON.generate(e.reject { |k, _| INTERNA_POLJA.include?(k) || k == "kol" || k == "okov" })
        naziv = e["naziv"].to_s.strip
        entiteti(model, e["ids"]).each do |ent|
          ent.set_attribute(DICT, "prepoznato", podaci)
          ent.set_attribute(DICT, "datum", sada)
          ent.name = naziv if ent.name.to_s.strip.empty? && !naziv.empty?
        end
      end
      model.commit_operation
    rescue StandardError => e
      model.abort_operation
      puts "MiSt Elementi: upis u model nije uspeo: #{e.message}"
    end

    def sacuvaj(json)
      podaci = JSON.parse(json.to_s)
      elementi = (podaci["elementi"] || []).map do |e|
        e.reject { |k, _| INTERNA_POLJA.include?(k) }
      end
      if elementi.empty?
        js("poruka", "Nema elemenata za čuvanje.")
        return
      end
      model = Sketchup.active_model
      naziv = model.title.to_s.empty? ? "model" : model.title.to_s
      putanja = UI.savepanel("Sačuvaj elemente za aplikaciju", podrazumevana_fascikla, "#{bezbedno_ime(naziv)}-elementi.json")
      return if putanja.nil?
      putanja += ".json" unless putanja.downcase.end_with?(".json")
      fajl = {
        "format" => FORMAT,
        "verzija" => VERZIJA_FORMATA,
        "izvor" => "SketchUp #{Sketchup.version}",
        "model" => naziv,
        "datum" => Time.now.iso8601,
        "elemRucice" => podaci["elemRucice"] != false, # aplikacija preuzima „Frontovi imaju ručice“
        "projekat" => podaci["projekat"].is_a?(Hash) ? podaci["projekat"] : {}, # LED napajanje, daljinski, diht lajsna
        "elementi" => elementi
      }
      File.open(putanja, "w:UTF-8") { |f| f.write(JSON.pretty_generate(fajl)) }
      upisi_prepoznato(model, podaci["elementi"] || [])
      kom = elementi.sum { |e| e["kol"].to_i }
      js("poruka", "Sačuvano #{elementi.size} elemenata (#{kom} kom): #{putanja}. Prepoznato je upisano i u grupe u modelu.")
    rescue StandardError => e
      js("poruka", "Čuvanje nije uspelo: #{e.message}")
    end

    def pokazi(json)
      izaberi_u_modelu(JSON.parse(json.to_s), true)
    end

    # Grupe iznad elementa (od korena), da bi element mogao da se izabere i kad je u grupi „Kuhinja“.
    def put_do(e)
      put = []
      cur = e
      while cur.parent.is_a?(Sketchup::ComponentDefinition)
        inst = cur.parent.instances.first
        break unless inst
        put.unshift(inst)
        cur = inst
      end
      put
    end

    # Izaberi grupu elementa u modelu (klik na red); zoom: i približi kameru (klik na sličicu).
    def izaberi_u_modelu(ids, zoom)
      model = Sketchup.active_model
      nadjeni = entiteti(model, ids)
      if nadjeni.empty?
        js("poruka", "Grupa nije pronađena u modelu (možda je model izmenjen – klikni „Ponovo prepoznaj“).")
        return
      end
      prvi = nadjeni.first
      put = entiteti(model, (@putanje || {})[prvi.entityID])
      put = put_do(prvi) if put.empty? && prvi.parent.is_a?(Sketchup::ComponentDefinition)
      @sopstveni_izbor = prvi.entityID
      begin
        # otvori grupe iznad elementa (kao u Outliner-u), da bi izbor bio moguć
        model.active_path = put.empty? ? nil : put if model.respond_to?(:active_path=)
      rescue StandardError
        nil
      end
      model.selection.clear
      begin
        model.selection.add(nadjeni.select { |e| e.parent == prvi.parent })
      rescue StandardError
        nil
      end
      return unless zoom
      bb = Geom::BoundingBox.new
      nadjeni.each { |e| bb.add(svetska_bb(e)) }
      model.active_view.zoom(bb) unless bb.empty?
    rescue StandardError => e
      js("poruka", "Izbor u modelu nije uspeo: #{e.message}")
    end

    # ---------- „Aktivni elementi“: obeleži sve grupe koje ulaze u obračun ----------
    # { ids: [...], ukljuci: true/false } – izbor (kad su sve u istoj grupi) + zeleni okviri preko crteža (SketchUp 2023+).
    def oznaci_aktivne(json)
      p = JSON.parse(json.to_s)
      model = Sketchup.active_model
      unless p["ukljuci"] != false
        ugasi_okvire
        js("poruka", "Oznake aktivnih elemenata su sklonjene.")
        return
      end
      ents = entiteti(model, p["ids"])
      if ents.empty?
        js("poruka", "Nijedna grupa iz liste nije pronađena u modelu (klikni „Ponovo prepoznaj“).")
        return
      end
      izabrano = false
      if ents.map(&:parent).uniq.size == 1
        put = put_do(ents.first)
        begin
          model.active_path = put.empty? ? nil : put if model.respond_to?(:active_path=)
          model.selection.clear
          model.selection.add(ents)
          izabrano = true
        rescue StandardError
          izabrano = false
        end
      end
      okviri = prikazi_okvire(model, ents)
      poruka = "Obeleženo #{ents.size} grupa koje ulaze u obračun"
      poruka += izabrano ? " (izabrane u modelu)" : " (u različitim grupama – vidi zelene okvire)"
      poruka += okviri ? ". Zeleni okvir = u obračunu; grupa bez okvira nije u obračunu." : ". Zeleni okviri rade od SketchUp 2023."
      js("poruka", poruka)
    rescue StandardError => e
      js("poruka", "Obeležavanje nije uspelo: #{e.message}")
    end

    def prikazi_okvire(model, ents)
      return false unless defined?(MiSt::Elementi::OkviriElemenata)
      if @okviri.nil? || @okviri_model != model
        ugasi_okvire
        @okviri = OkviriElemenata.new
        model.overlays.add(@okviri)
        @okviri_model = model
      end
      @okviri.kutije = ents.map { |e| svetska_bb(e) }
      @okviri.enabled = true
      model.active_view.invalidate
      true
    rescue StandardError => e
      puts "MiSt Elementi: okviri: #{e.message}"
      false
    end

    def ugasi_okvire
      return unless @okviri
      @okviri.kutije = []
      begin
        @okviri.enabled = false
        @okviri_model.active_view.invalidate if @okviri_model
      rescue StandardError
        nil
      end
    end

    # ---------- Klik na grupu u modelu → istakni ili dodaj red ----------

    def povezi_posmatraca
      odvezi_posmatraca
      @posmatrac ||= PosmatracIzbora.new
      @posmatrani_model = Sketchup.active_model
      @posmatrani_model.selection.add_observer(@posmatrac)
    rescue StandardError
      nil
    end

    def odvezi_posmatraca
      @posmatrani_model.selection.remove_observer(@posmatrac) if @posmatrani_model && @posmatrac
      @posmatrani_model = nil
    rescue StandardError
      nil
    end

    def izbor_promenjen
      return unless @dialog && @dialog.visible?
      return if @tajmer_izbora
      @tajmer_izbora = UI.start_timer(0.25, false) do
        @tajmer_izbora = nil
        obradi_izbor
      end
    end

    def obradi_izbor
      model = Sketchup.active_model
      izabran = model.selection.find { |e| ModelCitac.instanca?(e) }
      lanac = ([izabran] + (model.active_path || []).reverse).compact
      return if lanac.empty?
      poznati = @elementi_ids || []
      pogodak = lanac.find { |e| poznati.include?(e.entityID) }
      if pogodak
        js("istakni", pogodak.entityID)
        return
      end
      return unless izabran && model.selection.size == 1
      dodaj_grupu(model, izabran)
    rescue StandardError => e
      puts "MiSt Elementi: izbor: #{e.message}"
    end

    # Grupa izabrana u modelu, a nije u listi: prepoznaj je i dodaj (zapamti da je element).
    def dodaj_grupu(model, g)
      ime_g = ModelCitac.ime(g)
      if (@putanje || {}).values.any? { |p| p.include?(g.entityID) }
        js("poruka", "„#{ime_g}“ je grupa više elemenata – klikni na pojedinačni element.")
        return
      end
      t = model.active_path ? model.edit_transform : Geom::Transformation.new
      k = ModelCitac.kandidat_od(g, t, (model.active_path || []).map(&:entityID))
      unless Analiza.korpus?(k[:delovi].reject { |d| d[:kontejner] })
        js("poruka", "„#{ime_g.empty? ? 'Izabrana grupa' : ime_g}“ nije element (nema stranice, dno i ostale table korpusa).")
        return
      end
      k[:rucno] = (k[:rucno] || {}).merge("element" => true)
      el = Analiza.obradi([k], [], pod: @pod || 0.0, kuhinja: @kuhinja).first
      return unless el
      model.start_operation("MiSt Elementi: dodaj element", true)
      g.set_attribute(DICT, "rucno", JSON.generate(k[:rucno]))
      model.commit_operation
      (@putanje ||= {})[g.entityID] = k[:putanja]
      (@elementi_ids ||= []) << g.entityID
      js("dodaj_red", el)
    end

    # Svetska kutija ugnježdene instance: penje se kroz roditelje (prva instanca definicije).
    def svetska_bb(e)
      t = Geom::Transformation.new
      cur = e
      while cur.parent.is_a?(Sketchup::ComponentDefinition)
        inst = cur.parent.instances.first
        break unless inst
        t = inst.transformation * t
        cur = inst
      end
      bb = Geom::BoundingBox.new
      b = e.bounds
      (0..7).each { |i| bb.add(b.corner(i).transform(t)) }
      bb
    end

    def prikazi_dijagnostiku
      js("prikazi_dijagnostiku", ModelCitac.dijagnostika(Sketchup.active_model))
    rescue StandardError => e
      js("poruka", "Dijagnostika nije uspela: #{e.message}")
    end

    # Tekst dijagnostike iz prozora (možda izmenjen) → fajl .txt
    def sacuvaj_tekst_dijagnostike(tekst)
      model = Sketchup.active_model
      naziv = model.title.to_s.empty? ? "model" : model.title.to_s
      putanja = UI.savepanel("Sačuvaj dijagnostiku", podrazumevana_fascikla, "#{bezbedno_ime(naziv)}-dijagnostika.txt")
      return if putanja.nil?
      putanja += ".txt" unless putanja.downcase.end_with?(".txt")
      File.open(putanja, "w:UTF-8") { |f| f.write(tekst.to_s) }
      js("poruka", "Dijagnostika je sačuvana: #{putanja}")
    rescue StandardError => e
      js("poruka", "Čuvanje dijagnostike nije uspelo: #{e.message}")
    end

    def sacuvaj_dijagnostiku
      model = Sketchup.active_model
      tekst = ModelCitac.dijagnostika(model)
      naziv = model.title.to_s.empty? ? "model" : model.title.to_s
      putanja = UI.savepanel("Sačuvaj dijagnostiku", podrazumevana_fascikla, "#{bezbedno_ime(naziv)}-dijagnostika.txt")
      return if putanja.nil?
      File.open(putanja, "w:UTF-8") { |f| f.write(tekst) }
      js("poruka", "Dijagnostika je sačuvana: #{putanja}")
    rescue StandardError => e
      js("poruka", "Dijagnostika nije uspela: #{e.message}")
    end

    # Zeleni okviri oko grupa koje ulaze u obračun (Overlay API, SketchUp 2023+).
    if defined?(Sketchup::Overlay)
      class OkviriElemenata < Sketchup::Overlay
        IVICE = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]].freeze
        attr_accessor :kutije

        def initialize
          super("mist.elementi.aktivni", "MiSt – aktivni elementi")
          @kutije = []
        end

        def draw(view)
          return if @kutije.nil? || @kutije.empty?
          view.line_width = 3
          view.line_stipple = ""
          view.drawing_color = Sketchup::Color.new(30, 190, 80)
          @kutije.each do |bb|
            c = (0..7).map { |i| bb.corner(i) }
            view.draw(GL_LINES, IVICE.flat_map { |a, b| [c[a], c[b]] })
          end
        end
      end
    end

    class PosmatracIzbora < Sketchup::SelectionObserver
      def onSelectionBulkChange(_izbor)
        MiSt::Elementi.izbor_promenjen
      end

      def onSelectionAdded(_izbor, _entitet)
        MiSt::Elementi.izbor_promenjen
      end
    end

    unless file_loaded?(__FILE__)
      meni = UI.menu("Extensions").add_submenu("MiSt Elementi")
      meni.add_item("Prepoznaj elemente za kalkulaciju…") { MiSt::Elementi.pokreni }
      meni.add_item("Sačuvaj dijagnostiku modela…") { MiSt::Elementi.sacuvaj_dijagnostiku_bez_prozora }
      meni.add_separator
      meni.add_item("Ažuriraj dodatak (.rbz)…") { MiSt::Elementi.azuriraj_iz_rbz }
      meni.add_item("Ponovo učitaj dodatak") { MiSt::Elementi.ponovo_ucitaj(true) }
      file_loaded(__FILE__)
    end

    # Traka sa alatima „MiSt Elementi“: ikonica radi isto što i meni „Prepoznaj elemente…“.
    # Pravi se jednom po pokretanju SketchUp-a (i posle ažuriranja bez restarta).
    def napravi_traku
      return @traka if @traka
      cmd = UI::Command.new("Prepoznaj elemente") { MiSt::Elementi.pokreni }
      ikona = File.join(FASCIKLA, "ikone", "prepoznaj.svg")
      cmd.small_icon = ikona
      cmd.large_icon = ikona
      cmd.tooltip = "MiSt – Prepoznaj elemente za kalkulaciju"
      cmd.status_bar_text = "Prepoznaje elemente u modelu (ili u izboru) i otvara listu za proveru i čuvanje."
      traka = UI::Toolbar.new("MiSt Elementi")
      traka.add_item(cmd)
      traka.get_last_state == TB_NEVER_SHOWN ? traka.show : traka.restore
      @traka = traka
    rescue StandardError => e
      puts "MiSt Elementi: traka sa alatima nije napravljena (#{e.message})"
      nil
    end
    napravi_traku

    def sacuvaj_dijagnostiku_bez_prozora
      model = Sketchup.active_model
      naziv = model.title.to_s.empty? ? "model" : model.title.to_s
      putanja = UI.savepanel("Sačuvaj dijagnostiku", podrazumevana_fascikla, "#{bezbedno_ime(naziv)}-dijagnostika.txt")
      return if putanja.nil?
      File.open(putanja, "w:UTF-8") { |f| f.write(ModelCitac.dijagnostika(model)) }
      UI.messagebox("Dijagnostika je sačuvana:\n#{putanja}")
    end
  end
end
