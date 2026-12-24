# encoding: UTF-8
# MIST Merenje: prozor za merenje (html/index.html: isti ekrani kao u aplikaciji; html/detaljno.html: pređašnji prikaz sa svim merama), čuvanje mera u modelu i crtanje grupe „MIST Prostor“.
# Aplikacija MiSt Nameštaj se oslanja na: MIST::Merenje.otvori, @dlg, naslov prozora „MIST Merenje“,
# atribut modela MIST_Merenje/merenje i atribut grupe MIST_Merenje/prostor. Ta imena se ne menjaju.
require 'sketchup.rb'
require 'json'

module MIST
  module Merenje
    RECNIK = "MIST_Merenje"
    SLIKE  = "MIST_Merenje_slike"
    GRUPA  = "MIST Prostor"
    FOLDER = File.dirname(__FILE__).dup.force_encoding("UTF-8")
    SLOJEVI = { "Zidovi" => true, "Pod" => true, "Pločice" => true, "Otvori" => true, "Struja" => true, "Voda i gas" => true,
                "Prepreke" => true, "Oznake" => true, "Zone" => false, "Kote" => false }.freeze   # false = na početku ugašeno

    # Kad se u istom prozoru otvori drugi model, prozor merenja se zatvara: mere jednog prostora ne smeju u drugi model.
    class Cuvar < Sketchup::AppObserver
      def onNewModel(_m);  MIST::Merenje.drugi_model; end
      def onOpenModel(_m); MIST::Merenje.drugi_model; end
    end

    # Bosch laser (dodatak „Bosch GLM 50-27 C Bridge“) kad MiSt Nameštaj nije instaliran; inače to radi MiSt Nameštaj.
    module Laser
      private

      def handle_measurement(payload)
        gotovo = begin
          MIST::Merenje.primi_laser(payload)
        rescue StandardError => e
          puts "MIST Merenje, laser: #{e.message}"
          false
        end
        super unless gotovo
      end
    end

    class << self
      # ---------- prozor ----------
      def otvori
        if @dlg && @dlg.visible?
          @dlg.bring_to_front
          return
        end
        @model = Sketchup.active_model
        @dlg = UI::HtmlDialog.new(dialog_title: "MIST Merenje", preferences_key: "MIST_Merenje_prozor", width: 1200, height: 820,
                                  min_width: 400, min_height: 560, resizable: true, style: UI::HtmlDialog::STYLE_WINDOW)
        @dlg.add_action_callback("spreman")     { |_c, *_a| posalji_sacuvano }
        @dlg.add_action_callback("sacuvaj")     { |_c, json| sacuvaj("merenje", json) }
        @dlg.add_action_callback("podesavanja") { |_c, json| Sketchup.write_default(RECNIK, "podesavanja", [json.to_s].pack("m0")) }
        @dlg.add_action_callback("foto")        { |_c, zid, slika| sacuvaj_sliku(zid, slika) }
        @dlg.add_action_callback("izvoz")       { |_c, ime, json| kasnije { izvezi(ime, json) } }
        @dlg.add_action_callback("uvoz")        { |_c, *_a| kasnije { uvezi } }
        @dlg.add_action_callback("nacrtaj")     { |_c, json| kasnije { nacrtaj(JSON.parse(json)) } }
        @dlg.add_action_callback("prikaz")      { |_c, ime| kasnije { prikaz(ime) } }
        prikaz("index")
        @dlg.show
        povezi_laser
      end

      # „index“ = korak po korak, „detaljno“ = sve mere na jednom ekranu; oba rade sa istim merama iz modela
      def prikaz(ime)
        @dlg.set_file(File.join(FOLDER, "html", ime == "detaljno" ? "detaljno.html" : "index.html")) if @dlg
      end

      def drugi_model
        @dlg.close if @dlg && @dlg.visible?
        @dlg = nil
      end

      # prozori i duže crtanje ne smeju iz samog poziva strane; tajmer se prvo gasi, inače poruka u njemu ponavlja posao
      def kasnije
        t = UI.start_timer(0.05, false) do
          UI.stop_timer(t)
          begin
            yield
          rescue StandardError => e
            puts "#{e.message}\n#{e.backtrace.to_a.first(5).join("\n")}"
            UI.messagebox("MIST Merenje:\n#{e.message}")
          end
        end
      end

      def js(x)
        JSON.generate([x])[1..-2].gsub("\u2028", '\\u2028').gsub("\u2029", '\\u2029')
      end

      def model
        @model && @model.valid? ? @model : Sketchup.active_model
      end

      # ---------- čuvanje ----------
      def posalji_sacuvano
        mere = model.get_attribute(RECNIK, "merenje").to_s
        slike = {}
        d = model.attribute_dictionary(SLIKE)
        d.each_pair { |zid, s| slike[zid] = s } if d
        pod = Sketchup.read_default(RECNIK, "podesavanja", "").to_s.unpack("m")[0].to_s.force_encoding("UTF-8")
        @dlg.execute_script("MIST.ucitaj(#{mere.empty? ? 'null' : js(mere)}, #{js(slike)}, #{pod.empty? ? 'null' : js(pod)}, #{laser_ima?})")
      end

      def sacuvaj(kljuc, json)
        return if json.to_s.empty? || model.get_attribute(RECNIK, kljuc) == json
        u_koraku("MIST mere") { model.set_attribute(RECNIK, kljuc, json) }
      end

      def sacuvaj_sliku(zid, slika)
        return unless zid.to_s =~ /\A[A-Z1-9]\z/
        stara = model.get_attribute(SLIKE, zid)
        if slika.to_s.empty?
          u_koraku("MIST slika") { model.delete_attribute(SLIKE, zid) } if stara
        elsif stara != slika
          u_koraku("MIST slika") { model.set_attribute(SLIKE, zid, slika) }
        end
      end

      def u_koraku(ime)
        m = model
        m.start_operation(ime, true)
        r = yield
        m.commit_operation
        r
      rescue StandardError
        m.abort_operation
        raise
      end

      def izvezi(ime, json)
        put = UI.savepanel("Sačuvaj merenje", nil, ime.to_s)
        return unless put
        put += ".json" unless put.downcase.end_with?(".json")
        File.write(put, json, mode: "w:UTF-8")
        @dlg.execute_script("MIST.javi(#{js('Fajl je sačuvan.')})") if @dlg
      end

      def uvezi
        put = UI.openpanel("Učitaj merenje", nil, "Merenje|*.json||")
        return unless put && @dlg
        @dlg.execute_script("MIST.uvezi(#{js(File.read(put, mode: 'r:BOM|UTF-8'))})")
      end

      # ---------- crtanje ----------
      # Ponovno crtanje menja sadržaj iste grupe: položaj grupe u modelu i ugašeni slojevi ostaju kako ih je korisnik ostavio.
      def nacrtaj(paket)
        c = paket["crtez"]
        prostor = paket["prostor"].to_s
        raise "Nema mera za crtanje." unless c && !c["tela"].to_a.empty? && !prostor.empty?
        m = model
        m.close_active while m.active_path
        nova = false
        nije = []
        u_koraku("MIST Prostor") do
          g = m.entities.grep(Sketchup::Group).find { |x| x.get_attribute(RECNIK, "prostor") }
          if g
            g.locked = false if g.locked?
            g.make_unique
            g.entities.clear!
          else
            nova = true
            g = m.entities.add_group
          end
          # prazna grupa bi nestala, zato se u nju odmah crta
          c["tela"].each { |t| nije << t["ime"].to_s unless telo(m, g.entities, t) }
          c["tekst"].to_a.each { |t| oznaka(m, g.entities, t) }
          c["kote"].to_a.each { |k| kota(m, g.entities, k) }
          raise "Prostor nije mogao da se nacrta." if g.deleted? || g.entities.length.zero?
          g.name = GRUPA
          g.set_attribute(RECNIK, "prostor", prostor)
        end
        m.active_view.zoom_extents if nova
        @dlg.execute_script("window.MIST && MIST.nacrtano && MIST.nacrtano()") if @dlg && nije.empty?
        UI.messagebox("Prostor je nacrtan, ali ovo nije uspelo:\n#{nije.uniq.join("\n")}") unless nije.empty?
      end

      def telo(m, ents, t)
        g = ents.add_group
        g.name = t["ime"].to_s
        g.layer = sloj(m, t["sloj"])
        g.set_attribute(RECNIK, "sifra", t["sifra"].to_s)
        if t["delovi"]
          t["delovi"].each { |d| ploca(m, g.entities.add_group, d) }   # svaki deo u svojoj grupi, da se ivice ne spajaju
          g.entities.grep(Sketchup::Group).each { |x| x.erase! if x.entities.length.zero? }
        else
          ploca(m, g, t)
        end
        return true if g.entities.length > 0
        g.erase!
        false
      rescue StandardError => e
        puts "MIST Merenje, #{t['ime']}: #{e.message}"
        g.erase! if g && g.valid?
        false
      end

      # ravna površina sa rupama, izvučena za vektor
      def ploca(m, g, t)
        e = g.entities
        lice = e.add_face(tacke(t["pts"]))
        return unless lice
        t["rupe"].to_a.each do |r|
          rupa = e.add_face(tacke(r))
          rupa.erase! if rupa && rupa != lice
        end
        v = Geom::Vector3d.new(*t["vec"].map { |x| x.to_f.mm })
        put = v % lice.normal
        lice.pushpull(put) if put.abs > 0.0005
        g.material = boja(m, t)
        if t["tekstura"]                                            # tekstura se vidi samo na licima, ne na celoj grupi
          mat = g.material
          e.grep(Sketchup::Face).each { |f| f.material = mat }
        end
      end

      def tacke(l)
        r = l.map { |p| Geom::Point3d.new(p[0].to_f.mm, p[1].to_f.mm, p[2].to_f.mm) }
        r = r.each_with_index.reject { |p, i| i > 0 && p.distance(r[i - 1]) < 0.002 }.map(&:first)
        r.pop if r.length > 1 && r.first.distance(r.last) < 0.002
        r
      end

      TEKSTURE = { "laminat" => ["laminat.png", 1200, 760], "plocice" => ["plocice.png", 600, 600] }.freeze

      def boja(m, t)
        tek = TEKSTURE[t["tekstura"]]
        hex = t["boja"].to_s =~ /\A#\h{6}\z/ ? t["boja"] : "#cccccc"
        alfa = (t["alfa"] || 1).to_f
        ime = tek ? "MIST #{t['tekstura']}" : "MIST #{hex}#{alfa < 1 ? " #{(alfa * 100).round}%" : ''}"
        mat = m.materials[ime]
        return mat if mat
        mat = m.materials.add(ime)
        mat.color = Sketchup::Color.new(hex[1, 2].hex, hex[3, 2].hex, hex[5, 2].hex)
        mat.alpha = alfa if alfa < 1
        if tek
          mat.texture = File.join(FOLDER, "teksture", tek[0])
          mat.texture.size = [tek[1].mm, tek[2].mm] if mat.texture
        end
        mat
      end

      def sloj(m, ime)
        puno = "MIST #{ime}"
        l = m.layers[puno]
        return l if l
        l = m.layers.add(puno)
        l.visible = SLOJEVI.fetch(ime, true)
        l
      end

      def tacka(p)
        Geom::Point3d.new(p[0].to_f.mm, p[1].to_f.mm, p[2].to_f.mm)
      end

      def vektor(p)
        Geom::Vector3d.new(p[0].to_f.mm, p[1].to_f.mm, p[2].to_f.mm)
      end

      def oznaka(m, ents, t)
        x = ents.add_text(t["t"].to_s, tacka(t["p"]), vektor(t["v"]))
        x.layer = sloj(m, "Oznake") if x
      end

      def kota(m, ents, k)
        a = tacka(k["a"])
        b = tacka(k["b"])
        return if a.distance(b) < 0.04
        x = ents.add_dimension_linear(a, b, vektor(k["v"]))
        x.layer = sloj(m, "Kote") if x
      end

      # ---------- laser ----------
      def laser_ima?
        !!(defined?(GLMBridge::Protocol) && GLMBridge.respond_to?(:handle_measurement, true))
      end

      def povezi_laser
        return MiSt::Kuhinja.povezi_laser if defined?(MiSt::Kuhinja) && MiSt::Kuhinja.respond_to?(:povezi_laser)
        return false unless defined?(GLMBridge::Protocol) && GLMBridge.respond_to?(:handle_measurement, true)
        k = GLMBridge.singleton_class
        k.send(:prepend, Laser) unless k.ancestors.include?(Laser)
        true
      end

      # true = mera je predata prozoru, Bridge je ne kuca u SketchUp
      def primi_laser(payload)
        return false unless @dlg && @dlg.visible?
        napred = GLMBridge::FocusGuard::WindowsWindowApi.new.foreground_window || {}
        return false unless napred[:process_id] == Process.pid && napred[:title].to_s.start_with?("MIST Merenje")
        metri = GLMBridge::Protocol.distance_meters(JSON.parse(payload))
        mm = metri && GLMBridge::MeasurementFormatter.value_mm(metri, offset_mm: GLMBridge::Settings.offset_mm, rounding_step: GLMBridge::Settings.rounding_step_mm)
        return false unless mm
        @dlg.execute_script("window.MIST && window.MIST.laser('#{mm == mm.to_i ? mm.to_i : mm}mm')")
        true
      end
    end

    unless @postavljeno
      @postavljeno = true
      Sketchup.add_observer(Cuvar.new)
      k = UI::Command.new("MIST Merenje") { MIST::Merenje.otvori }
      k.tooltip = "MIST Merenje"
      k.status_bar_text = "Izmeri prostor i nacrtaj ga u modelu"
      k.small_icon = k.large_icon = File.join(FOLDER, "ikone", Sketchup.platform == :platform_osx ? "merenje.png" : "merenje.svg")
      UI.menu("Extensions").add_item(k)
      t = UI::Toolbar.new("MIST Merenje")
      t.add_item(k)
      t.restore
      t.show if t.get_last_state == TB_NEVER_SHOWN
    end
  end
end
