# encoding: UTF-8
#
# Čitanje aktivnog SketchUp modela: pronalazi korpuse (grupe/komponente čija su deca table)
# i markere (sudopera, rerna, aspirator, LED... po imenu, tagu ili tekstu).
#
require 'json'

module MiSt
  module Elementi
    module ModelCitac
      IN_MM = 25.4
      MAKS_DUBINA = 14
      GENERICKO = /\A\s*(group|grupa|component|komponenta)\s*#?\s*\d*\s*\z/i

      DICT = "MiSt_Element".freeze # rečnik atributa u grupi elementa

      module_function

      # Ručne oznake iz prozora, zapamćene u grupi.
      def procitaj_rucno(e)
        s = e.get_attribute(DICT, "rucno")
        return nil if s.nil? || s.to_s.strip.empty?
        h = JSON.parse(s.to_s)
        h.is_a?(Hash) ? h : nil
      rescue StandardError
        nil
      end

      def instanca?(e)
        e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
      end

      def vidljiv?(e)
        return false if e.respond_to?(:hidden?) && e.hidden?
        if e.respond_to?(:layer) && e.layer
          return false if e.layer.respond_to?(:visible?) && !e.layer.visible?
        end
        true
      end

      def tag_ime(e)
        return "" unless e.respond_to?(:layer) && e.layer
        n = e.layer.name.to_s
        n =~ /\A(Layer0|Untagged|Bez oznake|Neoznačeno)\z/i ? "" : n
      end

      # Ime za prepoznavanje: ime instance, ime definicije (ako nije "Group#12") i tag.
      def ime(e)
        delovi = [e.name.to_s]
        dn = e.definition.name.to_s
        delovi << dn unless dn =~ GENERICKO
        delovi << tag_ime(e)
        delovi.map(&:strip).reject(&:empty?).uniq.join(" | ")
      end

      def skala(t)
        [Geom::Vector3d.new(1, 0, 0), Geom::Vector3d.new(0, 1, 0), Geom::Vector3d.new(0, 0, 1)].map do |v|
          v.transform(t).length.to_f
        end
      end

      # Kutija deteta u koordinatama roditelja (mm), sa razmerom roditelja.
      def lokalna_kutija(b, s)
        {
          min: [b.min.x.to_f * IN_MM * s[0], b.min.y.to_f * IN_MM * s[1], b.min.z.to_f * IN_MM * s[2]],
          max: [b.max.x.to_f * IN_MM * s[0], b.max.y.to_f * IN_MM * s[1], b.max.z.to_f * IN_MM * s[2]]
        }
      end

      # Kutija u svetskim koordinatama (mm). b je u koordinatama roditelja, t je transformacija roditelja.
      def svetska_kutija(b, t)
        tacke = (0..7).map { |i| b.corner(i).transform(t) }
        {
          min: [tacke.map(&:x).min, tacke.map(&:y).min, tacke.map(&:z).min].map { |v| v.to_f * IN_MM },
          max: [tacke.map(&:x).max, tacke.map(&:y).max, tacke.map(&:z).max].map { |v| v.to_f * IN_MM }
        }
      end

      def deca_instance(e)
        e.definition.entities.select { |c| instanca?(c) && vidljiv?(c) }
      end

      # Direktna deca instance kao "delovi" za analizu.
      def delovi_od(e, t_sveta)
        s = skala(t_sveta)
        deca_instance(e).map do |c|
          d = lokalna_kutija(c.bounds, s)
          d[:ime] = ime(c)
          d[:id] = c.entityID
          unuka = deca_instance(c)
          d[:kontejner] = !unuka.empty?
          if d[:kontejner]
            s2 = skala(t_sveta * c.transformation)
            d[:paneli_unutra] = unuka.count { |u| Analiza.tabla?(lokalna_kutija(u.bounds, s2)) }
          end
          d
        end
      end

      # Kutija u koordinatama elementa (mm): b je u koordinatama roditelja, tr vodi od roditelja do elementa.
      def kutija_kroz(b, tr, s)
        tacke = (0..7).map { |i| b.corner(i).transform(tr) }
        {
          min: [tacke.map { |p| p.x.to_f }.min * IN_MM * s[0], tacke.map { |p| p.y.to_f }.min * IN_MM * s[1], tacke.map { |p| p.z.to_f }.min * IN_MM * s[2]],
          max: [tacke.map { |p| p.x.to_f }.max * IN_MM * s[0], tacke.map { |p| p.y.to_f }.max * IN_MM * s[1], tacke.map { |p| p.z.to_f }.max * IN_MM * s[2]]
        }
      end

      def boja_materijala(m)
        return nil unless m && m.respond_to?(:color)
        c = m.color
        format("#%02x%02x%02x", c.red, c.green, c.blue)
      rescue StandardError
        nil
      end

      def boja_lica(defn)
        f = defn.entities.find { |x| x.is_a?(Sketchup::Face) && (x.material || x.back_material) }
        f && boja_materijala(f.material || f.back_material)
      end

      # Da li je grupa jedan element (korpus), a ne grupa više elemenata (npr. cela kuhinja)?
      # - ima 2 ili više podgrupa koje su same korpusi (a nisu fioke) → grupa elemenata
      # - ima tačno jednu takvu podgrupu, a ostalo su frontovi/ručke oko nje → element (npr. "Korpus" + "Fronte")
      # - inače: element ako su joj direktna deca table korpusa
      def element?(e, te)
        s = skala(te)
        korpusna = deca_instance(e).select do |c|
          next false if Analiza.grupa_fioke?(ime(c))
          next false unless Analiza.korpus?(delovi_od(c, te * c.transformation))
          Analiza.ext(lokalna_kutija(c.bounds, s), 2) > 320
        end
        return false if korpusna.size >= 2
        if korpusna.size == 1
          kc = lokalna_kutija(korpusna[0].bounds, s)
          cela = lokalna_kutija(e.definition.bounds, s)
          return (0..2).all? { |a| Analiza.ext(cela, a) <= Analiza.ext(kc, a) + 150 }
        end
        Analiza.korpus?(delovi_od(e, te))
      end

      # Svi delovi elementa, i iz podgrupa (fronte, fioke, front + ručka…), u koordinatama elementa.
      def delovi_ravno(e, t_sveta)
        rez = []
        ravnaj(e, Geom::Transformation.new, skala(t_sveta), rez, 0, false, boja_materijala(e.material))
        rez
      end

      def ravnaj(roditelj, tr, s, rez, nivo, iz_fioke, boja_nas)
        deca_instance(roditelj).each do |c|
          d = kutija_kroz(c.bounds, tr, s)
          d[:ime] = ime(c)
          d[:id] = c.entityID
          d[:iz_fioke] = iz_fioke
          boja_c = boja_materijala(c.material) || boja_nas
          tc = tr * c.transformation
          unuka = deca_instance(c)
          table_unutra = unuka.count { |u| Analiza.tabla?(kutija_kroz(u.bounds, tc, s)) }

          # list: tabla (može imati ručku unutra), ili deo bez podgrupa
          if unuka.empty? || nivo >= 4 || (Analiza.tabla?(d) && table_unutra <= 1)
            d[:kontejner] = false
            d[:boja] = boja_lica(c.definition) || boja_c
            rez << d
            next
          end

          fioka = Analiza.ime_ima?(d, :fioka) || (table_unutra >= 3 && Analiza.ext(d, 2) <= 400)
          rez << d.merge(kontejner: true, paneli_unutra: table_unutra) if fioka # oznaka fioke (kutija)

          # sopstvena lica podgrupe (npr. front nacrtan licima, a ručka je podgrupa)
          lica = c.definition.entities.grep(Sketchup::Face)
          unless lica.empty?
            bb = Geom::BoundingBox.new
            lica.each { |f| bb.add(f.bounds) }
            rez << kutija_kroz(bb, tc, s).merge(ime: d[:ime], id: c.entityID, iz_fioke: iz_fioke || fioka,
                                                kontejner: false, boja: boja_lica(c.definition) || boja_c)
          end
          ravnaj(c, tc, s, rez, nivo + 1, iz_fioke || fioka, boja_c)
        end
      end

      # Vraća { kandidati:, markeri:, izvor: "izbor"/"model", broj_korena: }
      def citaj(model)
        rez = { kandidati: [], markeri: [], masine: [] }
        if model.selection.empty?
          koreni = model.entities.to_a
          t0 = Geom::Transformation.new
          rez[:izvor] = "ceo model"
        else
          koreni = model.selection.to_a
          t0 = model.active_path ? model.edit_transform : Geom::Transformation.new
          rez[:izvor] = "izbor (#{koreni.size})"
        end
        put0 = model.selection.empty? || model.active_path.nil? ? [] : model.active_path.map(&:entityID)
        obidji(koreni, t0, rez, 0, put0)
        rez
      end

      # Kandidat (element) iz grupe e; t = transformacija roditelja, put = id-jevi grupa iznad nje.
      def kandidat_od(e, t, put)
        { id: e.entityID, ime: ime(e), delovi: delovi_ravno(e, t * e.transformation), svet: svetska_kutija(e.bounds, t),
          rucno: procitaj_rucno(e), putanja: put }
      end

      def obidji(entiteti, t, rez, dubina, put = [])
        return if dubina > MAKS_DUBINA
        entiteti.each do |e|
          next unless vidljiv?(e)

          if e.is_a?(Sketchup::Text)
            v = Analiza.vrsta_markera(e.text)
            if v && e.point
              p = e.point.transform(t)
              m = [p.x, p.y, p.z].map { |x| x.to_f * IN_MM }
              rez[:markeri] << { vrsta: v, min: m, max: m, tekst: true, ime: e.text.to_s }
            end
            next
          end
          next unless instanca?(e)

          n = ime(e)
          te = t * e.transformation
          rucno = procitaj_rucno(e)
          if (rucno && rucno["element"] == true) || element?(e, te)
            rez[:kandidati] << kandidat_od(e, t, put)
            next
          end

          sk = svetska_kutija(e.bounds, t)
          # Mašina za sudove: front 450/600 mm koji stoji sam (bez elementa), ili grupa nazvana „mašina za sudove“.
          front_masine = Analiza.masina_front?(sk) &&
                         deca_instance(e).count { |c| Analiza.tabla?(lokalna_kutija(c.bounds, skala(te))) } <= 1
          if front_masine || (Analiza.masina_ime?(n) && [Analiza.ext(sk, 0), Analiza.ext(sk, 1)].max.between?(430, 620))
            rez[:masine] << { id: e.entityID, ime: n, svet: sk, rucno: rucno, putanja: put,
                              boja: boja_lica(e.definition) || boja_materijala(e.material) }
            next
          end

          v = Analiza.vrsta_markera(n)
          if v
            rez[:markeri] << sk.merge(vrsta: v, tekst: false, ime: n)
            next # unutrašnjost sudopere, rerne... nije bitna
          end

          obidji(e.definition.entities, te, rez, dubina + 1, put + [e.entityID])
        end
      end

      # ---------- Dijagnostika: stablo modela kao tekst ----------

      def dijagnostika(model, maks_redova = 4000)
        redovi = []
        redovi << "MiSt – Elementi: dijagnostika modela"
        redovi << "Model: #{model.title}  |  SketchUp #{Sketchup.version}"
        redovi << "Format: [K]=prepoznat korpus, [T]=tabla; mere u mm (lokalno: X × Y × Z); svet: dno Z od 0"
        redovi << ""
        koreni = model.selection.empty? ? model.entities.to_a : model.selection.to_a
        t0 = (!model.selection.empty? && model.active_path) ? model.edit_transform : Geom::Transformation.new
        stablo(koreni, t0, 0, redovi, maks_redova)
        redovi << "… (skraćeno)" if redovi.size >= maks_redova
        redovi.join("\n")
      end

      def stablo(entiteti, t, nivo, redovi, maks)
        entiteti.each do |e|
          return if redovi.size >= maks
          if e.is_a?(Sketchup::Text)
            redovi << "#{'  ' * nivo}TEKST \"#{e.text}\"" if vidljiv?(e)
            next
          end
          next unless instanca?(e)
          te = t * e.transformation
          s = skala(t)
          d = lokalna_kutija(e.bounds, s)
          mere = (0..2).map { |a| (d[:max][a] - d[:min][a]).round }.join(" × ")
          sk = svetska_kutija(e.bounds, t)
          oznaka = element?(e, te) ? "[K]" : (Analiza.tabla?(d) ? "[T]" : "   ")
          skriveno = vidljiv?(e) ? "" : " (skriveno)"
          vrsta = e.is_a?(Sketchup::Group) ? "G" : "C"
          redovi << "#{'  ' * nivo}#{oznaka} #{vrsta} \"#{ime(e)}\"  #{mere}  svet Z #{sk[:min][2].round}–#{sk[:max][2].round}#{skriveno}"
          stablo(e.definition.entities, te, nivo + 1, redovi, maks) if nivo < 6 && vidljiv?(e)
        end
      end
    end
  end
end
