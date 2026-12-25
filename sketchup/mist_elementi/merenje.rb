# encoding: UTF-8
# Merenje prostora u dodatku MiSt (2.2.0): mere se uzimaju u aplikaciji (isti prozor), a ovde se crta grupa „MIST Prostor“ i čuva merenje u modelu.
# Zapis je isti kao u dodatku MIST Merenje, pa raniji modeli rade dalje; taj dodatak više nije potreban.
require 'sketchup.rb'
require 'json'

module MiSt
  module Merenje
    RECNIK = "MIST_Merenje".freeze
    SLIKE  = "MIST_Merenje_slike".freeze
    GRUPA  = "MIST Prostor".freeze
    FASCIKLA = File.dirname(__FILE__).dup.force_encoding("UTF-8")
    SLOJEVI = { "Zidovi" => true, "Pod" => true, "Pločice" => true, "Otvori" => true, "Struja" => true, "Voda i gas" => true,
                "Prepreke" => true, "Oznake" => true, "Zone" => false, "Kote" => false }.freeze   # false = na početku ugašeno
    TEKSTURE = { "laminat" => ["laminat.png", 1200, 760], "plocice" => ["plocice.png", 600, 600] }.freeze

    class << self
      # merenje koje već stoji u modelu (i nedovršeno), za nastavak u aplikaciji
      def stanje
        m = Sketchup.active_model
        slike = {}
        d = m.attribute_dictionary(SLIKE)
        d.each_pair { |zid, s| slike[zid] = s } if d
        { "merenje" => m.get_attribute(RECNIK, "merenje").to_s, "slike" => slike }
      end

      def grupa(m = Sketchup.active_model)
        m.entities.grep(Sketchup::Group).find { |x| x.get_attribute(RECNIK, "prostor") }
      end

      # drugi stan u istom modelu ne sme da se pregazi bez pitanja
      def sme_preko?(g, prostor)
        return true unless g
        stari = JSON.parse(g.get_attribute(RECNIK, "prostor").to_s)["id"] rescue nil
        novi = JSON.parse(prostor)["id"] rescue nil
        return true if stari.nil? || stari == novi
        UI.messagebox("U ovom modelu je već nacrtan drugi izmereni prostor.\nDa ga zamenim novim?", MB_YESNO) == IDYES
      end

      # Ponovno crtanje menja sadržaj iste grupe: položaj grupe u modelu i ugašeni slojevi ostaju kako ih je korisnik ostavio.
      # paket: { crtez, prostor (zapis kao tekst), merenje (posao za dalje merenje, kao tekst) }; vraća true kad je nacrtano
      def nacrtaj(paket)
        c = paket["crtez"]
        prostor = paket["prostor"].to_s
        raise "Nema mera za crtanje." unless c && !c["tela"].to_a.empty? && !prostor.empty?
        m = Sketchup.active_model
        m.close_active while m.active_path
        g = grupa(m)
        return false unless sme_preko?(g, prostor)
        nova = g.nil?
        nije = []
        u_koraku("MiSt: izmeren prostor") do
          if g
            g.locked = false if g.locked?
            g.make_unique
            g.entities.clear!
          else
            g = m.entities.add_group
          end
          # prazna grupa bi nestala, zato se u nju odmah crta
          cel = c["celina"].to_a.select { |t| telo(m, g.entities, t) }   # svi zidovi kao jedno telo, bez linija na spojevima (2.5.0)
          c["tela"].each { |t| nije << t["ime"].to_s unless (t["sloj"] == "Zidovi" && !cel.empty?) || telo(m, g.entities, t) }
          c["tekst"].to_a.each { |t| oznaka(m, g.entities, t) }
          c["kote"].to_a.each { |k| kota(m, g.entities, k) }
          raise "Prostor nije mogao da se nacrta." if g.deleted? || g.entities.length.zero?
          g.name = GRUPA
          g.set_attribute(RECNIK, "prostor", prostor)
          m.set_attribute(RECNIK, "merenje", paket["merenje"].to_s) unless paket["merenje"].to_s.empty?
        end
        m.active_view.zoom_extents if nova
        UI.messagebox("Prostor je nacrtan, ali ovo nije uspelo:\n#{nije.uniq.join("\n")}") unless nije.empty?
        true
      end

      def u_koraku(ime)
        m = Sketchup.active_model
        m.start_operation(ime, true)
        r = yield
        m.commit_operation
        r
      rescue StandardError
        m.abort_operation
        raise
      end

      def telo(m, ents, t)
        g = ents.add_group
        g.name = t["ime"].to_s
        g.layer = sloj(m, t["sloj"])
        g.set_attribute(RECNIK, "sifra", t["sifra"].to_s)
        if t["lica"]
          return false unless telo_iz_lica(m, g, t)
        elsif t["delovi"]
          t["delovi"].each { |d| ploca(m, g.entities.add_group, d) }   # svaki deo u svojoj grupi, da se ivice ne spajaju
          g.entities.grep(Sketchup::Group).each { |x| x.erase! if x.entities.length.zero? }
        else
          ploca(m, g, t)
        end
        return true if g.entities.length > 0
        g.erase!
        false
      rescue StandardError => e
        puts "MiSt merenje, #{t['ime']}: #{e.message}"
        g.erase! if g && g.valid?
        false
      end

      # zatvoreno telo iz gotovih lica (sa otvorima); lica se spajaju po ivicama
      def telo_iz_lica(m, g, t)
        e = g.entities
        t["lica"].each do |l|
          f = e.add_face(tacke(l["pts"]))
          raise "lice nije napravljeno" unless f
          l["rupe"].to_a.each do |r|
            rupa = e.add_face(tacke(r))
            rupa.erase! if rupa && rupa != f
          end
          f.reverse! if f.valid? && (f.normal % Geom::Vector3d.new(*l["nor"].map(&:to_f))) < 0
        end
        g.material = boja(m, t)
        true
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
          mat.texture = File.join(FASCIKLA, "teksture", tek[0])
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
    end
  end
end
