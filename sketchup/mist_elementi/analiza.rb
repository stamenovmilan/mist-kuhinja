# encoding: UTF-8
#
# MiSt – Elementi za kalkulaciju: prepoznavanje elemenata (korpusa) iz delova modela.
#
# Ovaj fajl NE koristi SketchUp API, da bi mogao da se testira i van SketchUp-a.
# Ulaz su "kandidati" (grupe/komponente čija su direktna deca table) i "markeri"
# (sudopera, rerna, aspirator, LED... pronađeni po imenu ili tekstu u modelu).
# Sve mere su u milimetrima.
#
module MiSt
  module Elementi
    module Analiza
      KLIZACI = [300, 350, 400, 450, 500].freeze

      KLJUCNE = {
        front:     /front|vrat|[cč]el[oa]|klapn|door/i,
        fioka:     /fiok(?!ar)|ladic(?!ar)|drawer/i, # „fiokar“ je element, ne fioka
        polica:    /polic|shelf/i,
        ledja:     /le[dđ]j|\bhdf\b|\bback\b|zadnj/i,
        stranica:  /stranic|\bbok|\bside/i,
        radna:     /radn[aeiu]|worktop|countertop/i,
        sokla:     /sokl|plinth|cokl/i,
        sudopera:  /sudoper|\bsink|lavabo|korito/i,
        rerna:     /rern|\boven|pe[cć]nic/i,
        aspirator: /aspirat|\bnapa\b|\bhood/i,
        zica:      /[zž]i[cč]an|[zž]ic[aeu]\b|fla[sš]/i,
        amortizer: /amortiz|aventos|klapn/i,
        mikrotalasna: /mikrotalas|mikroval|microwave/i,        frizider:  /fri[zž]id|fridge|hladnjak/i,        kanta:     /\bkant[aeiu]\b|otpad|sme[cćč]e/i, # ne „kant“ (kant traka)
        led:       /\bled\b|led[ _-]?trak|led[ _-]?rasvet/i
      }.freeze

      # Redosled je bitan: prva vrsta čije se ime poklopi.
      VRSTE_MARKERA = [:sudopera, :kanta, :mikrotalasna, :rerna, :aspirator, :frizider, :zica, :amortizer, :led].freeze

      TIPOVI = {
        "DONJI"   => "Donji element",
        "KUHINJA" => "Kuhinjski donji element",
        "GORNJI"  => "Gornji viseći element",
        "PLAKAR"  => "Plakar / visoki ormar"
      }.freeze

      # Tip iz imena grupe elementa (ima prednost nad pogađanjem po visini).
      TIP_PO_IMENU = [
        [/gornj|vise[cć]|zidn/i, "GORNJI"],
        [/visok|plakar|ormar|kolon/i, "PLAKAR"],
        [/donj|kuhinjsk[ia] donj/i, "DONJI"]
      ].freeze

      GORNJI_OD_PODA = 1000 # dno elementa 1000 mm od poda ili više: gornji (viseći) element
      VISOKI_OD      = 1400  # visina korpusa od ove vrednosti: plakar / visoki ormar

      module_function

      # ---------- pomoćne funkcije za kutije ({min: [x,y,z], max: [x,y,z]}) ----------

      def ext(b, a)
        b[:max][a] - b[:min][a]
      end

      def centar(b, a)
        (b[:max][a] + b[:min][a]) / 2.0
      end

      def unija(lista)
        return nil if lista.nil? || lista.empty?
        mn = [0, 1, 2].map { |a| lista.map { |b| b[:min][a] }.min }
        mx = [0, 1, 2].map { |a| lista.map { |b| b[:max][a] }.max }
        { min: mn, max: mx }
      end

      def preklop(a, b, osa)
        [0.0, [a[:max][osa], b[:max][osa]].min - [a[:min][osa], b[:min][osa]].max].max
      end

      def prosiri(b, d)
        { min: b[:min].map { |v| v - d }, max: b[:max].map { |v| v + d } }
      end

      def sadrzi?(b, p)
        (0..2).all? { |a| p[a] >= b[:min][a] && p[a] <= b[:max][a] }
      end

      # Tabla: najmanja dimenzija do 45 mm, a srednja bar 60 mm i bar 2,5× deblja (letve i noge nisu table).
      def tabla?(d)
        e = [0, 1, 2].map { |a| ext(d, a) }.sort
        e[0] <= 45 && e[1] >= [60, 2.5 * e[0]].max
      end

      def tanka_osa(d)
        e = [0, 1, 2].map { |a| ext(d, a) }
        e.index(e.min)
      end

      def ime_ima?(d, kljuc)
        !!(d[:ime].to_s =~ KLJUCNE[kljuc])
      end

      def vrsta_markera(tekst)
        t = tekst.to_s
        return nil if t.strip.empty?
        VRSTE_MARKERA.find { |v| t =~ KLJUCNE[v] }
      end

      # Grupa/komponenta je korpus ako su joj direktna deca uglavnom table:
      # bar 3 table, od toga bar 2 vertikalne i 1 horizontalna.
      def korpus?(delovi)
        return false if delovi.nil? || delovi.size < 3
        table = delovi.select { |d| tabla?(d) }
        return false if table.size < 3 || table.size < delovi.size * 0.5
        vert = table.count { |t| tanka_osa(t) != 2 }
        horiz = table.count { |t| tanka_osa(t) == 2 }
        vert >= 2 && horiz >= 1
      end

      def bliza_strana(t, ub, a)
        c = centar(t, a)
        (c - ub[:min][a]) <= (ub[:max][a] - c) ? :min : :max
      end

      def suprotna(s)
        s == :min ? :max : :min
      end

      # Vraća [osa dubine, strana frontova (:min/:max), siguran?]
      def odredi_dubinu(table)
        ub = unija(table)
        vert = table.reject { |t| tanka_osa(t) == 2 }

        # 1) table koje se zovu front/vrata/čelo/klapna
        vert.each do |t|
          next unless ime_ima?(t, :front)
          a = tanka_osa(t)
          return [a, bliza_strana(t, ub, a), true]
        end

        # 2) leđa: po imenu, ili tanka (do 10 mm) velika vertikalna tabla
        vert.each do |t|
          a = tanka_osa(t)
          druga = a == 0 ? 1 : 0
          velika = ext(t, druga) * ext(t, 2) >= 0.4 * ext(ub, druga) * ext(ub, 2)
          next unless ime_ima?(t, :ledja) || (ext(t, a) <= 10 && velika)
          return [a, suprotna(bliza_strana(t, ub, a)), true]
        end

        # 3) stranice: visoke table koje stoje na oba kraja svoje ose
        visina = ext(ub, 2)
        oba_kraja = [0, 1].select do |a|
          visoke = vert.select { |t| tanka_osa(t) == a && ext(t, 2) >= 0.6 * visina }
          visoke.any? { |t| t[:min][a] - ub[:min][a] <= 25 } && visoke.any? { |t| ub[:max][a] - t[:max][a] <= 25 }
        end
        # Za svaku moguću osu stranica: koliko tabli štrči ispred/iza stranica (to su frontovi).
        procene = oba_kraja.map do |a|
          b = a == 0 ? 1 : 0
          stranice = vert.select { |t| tanka_osa(t) == a && ext(t, 2) >= 0.6 * visina }
          smin = stranice.map { |t| t[:min][b] }.min
          smax = stranice.map { |t| t[:max][b] }.max
          na_b = vert.select { |t| tanka_osa(t) == b }
          [a, b, na_b.count { |t| t[:max][b] <= smin + 1 }, na_b.count { |t| t[:min][b] >= smax - 1 }, na_b]
        end
        strce = procene.select { |p| p[2] + p[3] > 0 }
        unless strce.empty?
          _a, b, mn, mx, = strce.max_by { |p| p[2] + p[3] }
          return [b, mx > mn ? :max : :min, strce.size == 1]
        end
        if procene.size == 1
          _a, b, _mn, _mx, na_b = procene[0]
          na_min = na_b.count { |t| bliza_strana(t, ub, b) == :min }
          na_max = na_b.size - na_min
          return [b, na_max > na_min ? :max : :min, na_b.any?]
        end

        # 4) SketchUp pravilo: širina po crvenoj (X), dubina po zelenoj (Y), front napred (manje Y)
        [1, :min, false]
      end

      # Analiza jednog korpusa u njegovim lokalnim koordinatama.
      def analiziraj_korpus(k)
        delovi = k[:delovi]
        # kontejner = podgrupa (npr. kutija fioke) koja je samo oznaka; njene table su već među delovima
        table = delovi.select { |d| !d[:kontejner] && tabla?(d) }
        table = delovi.select { |d| tabla?(d) } if table.size < 3
        ub = unija(table)
        b, strana, siguran = odredi_dubinu(table)
        a = b == 0 ? 1 : 0

        horiz = table.select { |t| tanka_osa(t) == 2 }
        najnize_dno = horiz.map { |t| t[:min][2] }.min || ub[:min][2]

        # Frontovi: vertikalne table tanke po dubini, na prednjoj ivici elementa.
        prednja = strana == :min ? ub[:min][b] : ub[:max][b]
        frontovi = table.select do |t|
          next false if tanka_osa(t) != b
          next false if ime_ima?(t, :ledja) || ime_ima?(t, :stranica) || ime_ima?(t, :polica) || ime_ima?(t, :sokla)
          next true if ime_ima?(t, :front)
          udaljenost = strana == :min ? t[:min][b] - prednja : prednja - t[:max][b]
          udaljenost <= 30 && ext(t, 2) >= 100 && ext(t, a) >= 120 && t[:max][2] > najnize_dno + 5
        end
        # Tabla iza drugog fronta (npr. unutrašnja prednja strana fioke) nije front.
        od_prednje = ->(t) { strana == :min ? t[:min][b] - prednja : prednja - t[:max][b] }
        vidljivi = []
        frontovi.sort_by { |t| od_prednje.call(t) }.each do |t|
          povrsina = ext(t, a) * ext(t, 2)
          vidljivi << t unless vidljivi.any? { |p| preklop(p, t, a) * preklop(p, t, 2) >= 0.5 * povrsina }
        end
        frontovi = vidljivi

        # Radna ploča u istoj grupi: debela horizontalna tabla na vrhu, ne ulazi u mere korpusa.
        vrh_z = ub[:max][2]
        radne = horiz.select do |t|
          ime_ima?(t, :radna) || (ext(t, 2) >= 25 && t[:max][2] >= vrh_z - 1 && horiz.all? { |o| o.equal?(t) || o[:max][2] <= t[:min][2] + 5 })
        end

        korpus_table = table - frontovi - radne
        korpus_table = table - frontovi if korpus_table.empty?
        cb = unija(korpus_table) || ub
        sirina = ext(cb, a)
        dubina = ext(cb, b)
        visina = ext(cb, 2)

        # Police
        kh = korpus_table.select { |t| tanka_osa(t) == 2 }
        pune = kh.select { |t| ext(t, a) >= 0.6 * sirina }
        dno_z = pune.map { |t| centar(t, 2) }.min || cb[:min][2]
        vrh_pz = pune.size >= 2 ? pune.map { |t| centar(t, 2) }.max : cb[:max][2]
        police = kh.select do |t|
          next false if t[:iz_fioke] || ime_ima?(t, :radna) || ime_ima?(t, :sokla) || ime_ima?(t, :fioka)
          next true if ime_ima?(t, :polica)
          z = centar(t, 2)
          z > dno_z + 30 && z < vrh_pz - 30 && ext(t, b) >= 0.45 * dubina && ext(t, a) >= 0.3 * sirina && ext(t, 2) >= 12
        end

        # Šema za prikaz spreda: "desno" u pogledu spreda. Smer pogleda je +B kad je front na :min, inače -B.
        d_znak = strana == :min ? 1 : -1
        desno_znak = (b == 1 ? 1 : -1) * d_znak
        horiz_x = lambda do |t|
          if desno_znak > 0
            [t[:min][a] - cb[:min][a], t[:max][a] - cb[:min][a]]
          else
            [cb[:max][a] - t[:max][a], cb[:max][a] - t[:min][a]]
          end
        end
        z0 = cb[:min][2]

        # Fioke kao posebne grupe (kutije) unutar elementa
        kutije = delovi.select do |d|
          next false if tabla?(d) && !d[:kontejner]
          next false unless d[:kontejner] || d[:paneli_unutra]
          next true if ime_ima?(d, :fioka)
          # sudopera, rerna, aspirator… unutar elementa nisu fioke
          next false if vrsta_markera(d[:ime])
          # kutija koja izlazi iznad vrha korpusa (npr. korito sudopere u radnoj ploči) nije fioka
          next false if d[:max][2] > cb[:max][2] + 5
          d[:paneli_unutra].to_i >= 3 && ext(d, 2) <= 400
        end

        # 3D prikaz: svi delovi (table, ručke…) u pogledu spreda: u = desno, v = dubina od fronta, z = gore
        od_fronta = lambda do |t|
          strana == :min ? [t[:min][b] - prednja, t[:max][b] - prednja] : [prednja - t[:max][b], prednja - t[:min][b]]
        end
        model3d = delovi.reject { |d| d[:kontejner] }.first(300).map do |d|
          u = horiz_x.call(d)
          v = od_fronta.call(d)
          [u[0].round, u[1].round, v[0].round, v[1].round, (d[:min][2] - z0).round, (d[:max][2] - z0).round, d[:boja]]
        end

        # Oznake u imenima delova i samog elementa (npr. grupa "Rerna" unutar elementa)
        oznake = {}
        ([{ ime: ime_za_oznake(k[:ime]) }] + delovi).each do |d|
          v = vrsta_markera(d[:ime])
          oznake[v] = true if v
        end

        {
          sirina: sirina, dubina: dubina, visina: visina,
          frontovi: frontovi.map do |f|
            x = horiz_x.call(f)
            { sirina: ext(f, a), visina: ext(f, 2), ime: f[:ime].to_s, iz_fioke: !!f[:iz_fioke], boja: f[:boja],
              x0: x[0].round, x1: x[1].round, z0: (f[:min][2] - z0).round, z1: (f[:max][2] - z0).round }
          end,
          police_sema: police.map { |p| x = horiz_x.call(p); [x[0].round, x[1].round, (centar(p, 2) - z0).round] },
          police: police.size,
          model3d: model3d,
          kutije: kutije.size,
          dubina_kutije: kutije.map { |d| ext(d, b) }.max,
          oznake: oznake,
          siguran: siguran,
          # najčešća boja tabli korpusa (bez frontova)
          boja_korpusa: korpus_table.map { |t| t[:boja] }.compact.group_by(&:itself).max_by { |_, v| v.size }&.first
        }
      end

      # ---------- Mašina za sudove: front 450 ili 600 mm (±3) bez elementa iza sebe ----------
      MASINA_SIRINE = [450, 600].freeze

      # Uspravna tabla (front) širine 450/600 ±3 mm i visine 500–830 mm.
      def masina_front?(d)
        e = [0, 1, 2].map { |a| ext(d, a) }
        tanka = e.index(e.min)
        return false if tanka == 2 || e.min > 45
        sirina = tanka == 0 ? e[1] : e[0]
        MASINA_SIRINE.any? { |s| (sirina - s).abs <= 3 } && e[2].between?(500, 830)
      end

      # Otvorene niše po visini: delovi visine elementa koje ne pokriva nijedan front širok bar pola elementa.
      # Vraća [{ od:, do:, visina: }] (mm od dna korpusa), od dole ka gore, samo niše od 300 mm i više.
      # Otvor između vrata se deli policama (npr. rerna dole, mikrotalasna gore, polica između).
      def nise_izmedju_frontova(frontovi, sirina, visina, police_z = [])
        pokriveno = frontovi.select { |f| f[:sirina] >= 0.5 * sirina }.map { |f| [f[:z0].to_f, f[:z1].to_f] }.sort
        otvori = []
        z = 0.0
        pokriveno.each do |a, b|
          otvori << [z, a] if a - z >= 300
          z = [z, b].max
        end
        otvori << [z, visina.to_f] if visina.to_f - z >= 300
        otvori.flat_map do |od, gore|
          granice = [od] + police_z.map(&:to_f).select { |p| p > od + 50 && p < gore - 50 }.sort + [gore]
          granice.each_cons(2).map { |a, b| { od: a, do: b, visina: b - a } }.select { |n| n[:visina] >= 300 }
        end
      end

      def masina_ime?(ime)
        !!(ime.to_s =~ /ma[sš]in[aeiu]? za sud|sudoma[sš]|dishwash|perilic/i)
      end

      # masine: [{ id:, ime:, svet:, rucno:, boja: }] – slobodni frontovi iz modela.
      # Front koji stoji uz neki element (ispred njega) je front tog elementa, ne mašina.
      def dodaj_masine(elementi, masine, kandidati, pod)
        masine.each do |m|
          s = m[:svet]
          next if s[:min][2] - pod >= GORNJI_OD_PODA
          siroka = ext(s, 0) >= ext(s, 1) ? 0 : 1
          tanka = siroka == 0 ? 1 : 0
          povrsina = ext(s, siroka) * ext(s, 2)
          oko = prosiri(s, 40)
          pripada = kandidati.any? do |k|
            preklop(oko, k[:svet], tanka) > 0 && preklop(s, k[:svet], siroka) * preklop(s, k[:svet], 2) >= 0.5 * povrsina
          end
          next if pripada
          w = ext(s, siroka)
          vrsta = "Mašina za sudove #{(w / 10.0).round}"
          ime = m[:ime].to_s.split(" | ").first.to_s
          x = {
            "naziv" => genericko_ime?(ime) ? vrsta : ime, "vrsta" => vrsta, "tip" => "KUHINJA", "kol" => 1,
            "frontCount" => 1, "slepiUgao" => 0, "drawerCount" => 0, "shelfCount" => 0, "klizac" => 500,
            "hasSink" => false, "kanta" => false, "rerna" => false, "aspirator" => false, "zica" => false,
            "led" => false, "ledM" => 0, "amortizer" => false, "masina" => true,
            "sirina" => (w / 10.0).round(1), "visina" => (ext(s, 2) / 10.0).round(1), "dubina" => (ext(s, tanka) / 10.0).round(1),
            "napomena" => "front bez elementa iza – mašina za sudove", "ids" => [m[:id]],
            "model3d" => [[0, w.round, 0, ext(s, tanka).round, 0, ext(s, 2).round, m[:boja]]],
            "vrsta_info" => { "kuhinja" => true, "frizider" => false }
          }
          elementi << primeni_rucno(x, m[:rucno])
        end
        elementi
      end

      # Kad su frontovi u kuhinji druge boje od korpusa (npr. roze/hrast frontovi, sivi korpus),
      # tabla spreda u boji korpusa nije front (zatvaranje, leđa, oplata) – ne dobija šarke ni ručicu.
      def filtriraj_frontove_po_boji(el)
        parovi = el.flat_map { |e| e[:r][:frontovi].map { |f| [f[:boja], e[:r][:boja_korpusa]] } }.select { |b, k| b && k }
        return if parovi.size < 3 || parovi.count { |b, k| b != k } < 0.6 * parovi.size
        el.each do |e|
          k = e[:r][:boja_korpusa]
          next unless k
          pre = e[:r][:frontovi].size
          e[:r][:frontovi] = e[:r][:frontovi].reject { |f| f[:boja] == k }
          e[:r][:front_u_boji_korpusa] = pre - e[:r][:frontovi].size
        end
      end

      def izaberi_klizac(dubina_mm)
        return 500 if dubina_mm.nil? || dubina_mm <= 0
        KLIZACI.select { |d| d <= dubina_mm - 30 }.max || KLIZACI.first
      end

      def najblizi_klizac(duzina)
        KLIZACI.min_by { |d| (d - duzina).abs }
      end

      def genericko_ime?(ime)
        ime.to_s.strip.empty? || ime.to_s =~ /\A\s*(group|grupa|component|komponenta)\s*#?\s*\d*\s*\z/i
      end

      # Glavna funkcija: kandidati + markeri → spisak elemenata (spojeni isti, sa količinom).
      # kandidat: { id:, ime:, delovi: [...], svet: {min:, max:} }
      # marker:   { vrsta:, min:, max:, tekst: true/false, ime: }
      # Pod je na visini 0 modela (i kad je izabrano samo nekoliko gornjih elemenata).
      # Samo ako je cela kuhinja nacrtana ispod nule ili mnogo iznad (npr. na spratu), pod je najniže dno elemenata.
      def pod_od(kandidati)
        return 0.0 if kandidati.nil? || kandidati.empty?
        pod = kandidati.map { |k| k[:svet][:min][2] }.min
        pod.between?(-50, 2500) ? 0.0 : pod
      end

      # Naziv koji je dodatak sam dao grupi (vrsta + širina, npr. „Element za rernu 32“) ne sme da bude oznaka
      # za rernu, sudoperu, žicu… – inače bi jednom pogrešno pogođena oznaka ostala zauvek.
      AUTO_NAZIV = /\A(element|visokar|gornji|donji|fiokar|ma[sš]ina|plakar|otvoren|kuhinjski)\b.*\s\d+\s*\z/i

      def ime_za_oznake(ime)
        ime.to_s.split(" | ").reject { |deo| deo.strip =~ AUTO_NAZIV }.join(" | ")
      end

      # Ime grupe počinje sa „Fioka/Fioke/Ladica“ → to je fioka. („Element sa fiokom“ i „Fiokar“ su elementi.)
      FIOKA_GRUPA = /\A[^[:alpha:]]*(fiok[aei]?|ladic[aei]?|drawer)\b/i

      def grupa_fioke?(ime)
        ime.to_s.split(" | ").any? { |deo| deo =~ FIOKA_GRUPA }
      end

      # Grupa koja je cela unutar zapremine drugog elementa (npr. fioka) deo je tog elementa – ne obračunava se posebno.
      def bez_unutrasnjih(kandidati)
        zapremina = ->(k) { (0..2).map { |a| ext(k[:svet], a) }.reduce(:*) }
        kandidati.reject do |k|
          next false if k[:rucno].is_a?(Hash) && k[:rucno]["element"] == true
          kandidati.any? do |o|
            !o.equal?(k) && zapremina.call(o) > zapremina.call(k) &&
              (0..2).all? { |a| k[:svet][:min][a] >= o[:svet][:min][a] - 5 && k[:svet][:max][a] <= o[:svet][:max][a] + 5 }
          end
        end
      end

      # Fioka kao grupa nije element za obračun (njen okov ide uz element u kome je).
      def fioka?(k, r, rel)
        return false if k[:rucno].is_a?(Hash) && k[:rucno]["element"] == true
        return true if grupa_fioke?(k[:ime])
        r[:visina] <= 320 && rel < GORNJI_OD_PODA
      end

      # pod/kuhinja: zadaju se kad se dodaje jedna grupa (klik u modelu), da tip bude isti kao u celoj listi.
      def obradi(kandidati, markeri, pod: nil, kuhinja: nil, masine: [])
        return [] if kandidati.nil? || kandidati.empty?
        pod ||= pod_od(kandidati)
        kandidati = bez_unutrasnjih(kandidati)

        el = kandidati.map do |k|
          r = analiziraj_korpus(k)
          rel = k[:svet][:min][2] - pod
          next nil if fioka?(k, r, rel)
          po_imenu = TIP_PO_IMENU.find { |re, _| k[:ime].to_s =~ re }
          tip = if po_imenu then po_imenu[1]
                elsif rel >= GORNJI_OD_PODA then "GORNJI"
                elsif r[:visina] >= VISOKI_OD then "PLAKAR"
                else "DONJI"
                end
          { k: k, r: r, tip: tip, oznake: r[:oznake].dup, led_m: 0.0 }
        end.compact
        return [] if el.empty?

        dodeli_markere(el, markeri || [])
        led_ispod_gornjih(el)
        filtriraj_frontove_po_boji(el)

        if kuhinja.nil?
          kuhinja = el.any? { |e| e[:tip] == "GORNJI" } ||
                    el.any? { |e| e[:oznake][:sudopera] || e[:oznake][:rerna] || e[:oznake][:aspirator] }
        end
        el.each do |e|
          e[:tip] = "KUHINJA" if e[:tip] == "DONJI" && kuhinja
          e[:kuhinja] = kuhinja
        end

        elementi = el.map do |e|
          x = primeni_rucno(u_element(e), e[:k][:rucno])
          x["vrsta_info"] = { "kuhinja" => !!e[:kuhinja], "frizider" => !!e[:oznake][:frizider] }
          osvezi_vrstu(x) unless x["rucno"].empty?
          x
        end
        dodaj_masine(elementi, masine || [], kandidati, pod)
        spoji(elementi)
      end

      # Posle ručnih oznaka (žica, rerna, sudopera, tip…) vrsta se računa ponovo.
      # Naziv prati vrstu ako je bio automatski (jednak staroj vrsti) i nije ručno menjan.
      def osvezi_vrstu(x)
        info = x["vrsta_info"] || {}
        stara = x["vrsta"]
        if x["masina"]
          x["vrsta"] = "Mašina za sudove #{x['sirina'].to_f.round}"
          x["naziv"] = x["vrsta"] if x["naziv"] == stara && !x["rucno"].key?("naziv")
          return x
        end
        o = { sudopera: x["hasSink"], rerna: x["rerna"], mikrotalasna: x["mikrotalasna"], aspirator: x["aspirator"], zica: x["zica"], frizider: info["frizider"] }
        x["vrsta"] = vrsta_elementa(x["tip"], o, x["frontCount"].to_i, x["drawerCount"].to_i, x["sirina"].to_f * 10,
                                    x["amortizer"], info["kuhinja"], x["slepiUgao"].to_i)
        x["naziv"] = x["vrsta"] if x["naziv"] == stara && !x["rucno"].key?("naziv")
        x
      end

      # Polja koja korisnik može ručno da označi u prozoru; pamte se u grupi u modelu.
      RUCNA_POLJA = %w[naziv tip frontCount slepiUgao drawerCount shelfCount klizac hasSink kanta masina rerna mikrotalasna aspirator zica led ledM amortizer ukljucen element okovIzmene].freeze

      # Ručno označene vrednosti imaju prednost nad prepoznatim.
      def primeni_rucno(el, rucno)
        el["ukljucen"] = true
        el["rucno"] = {}
        return el unless rucno.is_a?(Hash)
        rucno.each do |k, v|
          next unless RUCNA_POLJA.include?(k.to_s)
          el[k.to_s] = v
          el["rucno"][k.to_s] = v
        end
        el
      end

      # LED traka ide ispod visećih elemenata iz donjeg reda gornjih (ispod njih nema drugog visećeg),
      # dužine širine elementa. Gornji red (npr. klapne iznad) ne dobija traku.
      def led_ispod_gornjih(el)
        gornji = el.select { |e| e[:tip] == "GORNJI" }
        gornji.each do |e|
          s = e[:k][:svet]
          ispod = gornji.any? do |o|
            !o.equal?(e) && preklop(o[:k][:svet], s, 0) > 20 && preklop(o[:k][:svet], s, 1) > 20 &&
              o[:k][:svet][:max][2] <= s[:min][2] + 10
          end
          next if ispod
          e[:oznake][:led] = true
          e[:led_m] = [e[:led_m], e[:r][:sirina] / 1000.0].max
        end
      end

      def dodeli_markere(el, markeri)
        markeri.each do |m|
          v = m[:vrsta]
          tacka = m[:tekst] || (0..2).all? { |a| ext(m, a) < 1 }
          if v == :led
            if tacka
              e = najblizi_sadrzi(el, m[:min], 250)
              if e
                e[:oznake][:led] = true
                e[:led_m] = [e[:led_m], e[:r][:sirina] / 1000.0].max
              end
            else
              duga = ext(m, 0) >= ext(m, 1) ? 0 : 1
              el.each do |e|
                box = prosiri(e[:k][:svet], 60)
                next unless (0..2).all? { |a| preklop(box, m, a) > 0 }
                e[:oznake][:led] = true
                e[:led_m] += [preklop(e[:k][:svet], m, duga), e[:r][:sirina]].min / 1000.0
              end
            end
            next
          end

          cilj =
            if tacka
              najblizi_sadrzi(el, m[:min], 150)
            elsif v == :sudopera
              kand = el.reject { |e| e[:tip] == "GORNJI" }
              najveci_preklop(kand, m, [0, 1])
            elsif v == :aspirator
              najveci_preklop(el, m, [0, 1, 2]) || najveci_preklop(el.select { |e| e[:tip] == "GORNJI" }, m, [0, 1])
            else
              najveci_preklop(el, m, [0, 1, 2])
            end
          cilj[:oznake][v] = true if cilj
        end
      end

      def najveci_preklop(el, m, ose)
        best = nil
        best_v = 0
        el.each do |e|
          v = ose.map { |a| preklop(e[:k][:svet], m, a) }.reduce(:*)
          if v > best_v
            best_v = v
            best = e
          end
        end
        best
      end

      def najblizi_sadrzi(el, p, rezerva)
        kand = el.select { |e| sadrzi?(prosiri(e[:k][:svet], rezerva), p) }
        kand.min_by do |e|
          s = e[:k][:svet]
          (0..2).map { |a| (centar(s, a) - p[a])**2 }.reduce(:+)
        end
      end

      def u_element(e)
        r = e[:r]
        tip = e[:tip]
        o = e[:oznake]
        je_fioka = lambda do |f|
          !!(f[:iz_fioke] || f[:ime] =~ KLJUCNE[:fioka] ||
             (tip != "GORNJI" && f[:visina] <= 420 && f[:sirina] >= 0.9 * f[:visina]))
        end
        fioke_f = r[:frontovi].count { |f| je_fioka.call(f) }
        # Kod elementa sa sudoperom fioke se broje samo po frontovima (korito/sifon ispod nisu fioke).
        fioke = o[:sudopera] ? fioke_f : [fioke_f, r[:kutije]].max
        slepi, slepi_pogodak = slepi_ugao(ime_za_oznake(e[:k][:ime]), r[:frontovi].reject { |f| je_fioka.call(f) })
        frontova = [r[:frontovi].size - fioke_f, 0].max
        # Slepi ugao: široki krajnji deo je fiksan (bez šarki i ručice) – nije front.
        # Front pored njega ide na šarke za slepi ugao, ostali na ravne. „Frontova“ = samo vrata na šarkama.
        fiksni = slepi > 0 && frontova >= 2 ? 1 : 0
        frontova -= fiksni

        # Visokar u kuhinji sa otvorenim nišama između vrata: donja niša (≥ 52 cm) = ugradna rerna,
        # druga niša (≥ 33 cm) = ugradna mikrotalasna.
        nise_pogodak = false
        if tip == "PLAKAR" && e[:kuhinja]
          nise = nise_izmedju_frontova(r[:frontovi], r[:sirina], r[:visina], (r[:police_sema] || []).map { |p| p[2] })
          rerna_nisa = nise.find { |n| n[:visina] >= 520 }
          mikro_nisa = nise.find { |n| !n.equal?(rerna_nisa) && n[:visina] >= 330 }
          if rerna_nisa && !o[:rerna]
            o[:rerna] = true
            nise_pogodak = true
          end
          if mikro_nisa && !o[:mikrotalasna]
            o[:mikrotalasna] = true
            nise_pogodak = true
          end
        end

        amortizer = !!o[:amortizer]
        if tip == "GORNJI" && !r[:frontovi].empty? && r[:frontovi].all? { |f| f[:sirina] >= 1.4 * f[:visina] }
          amortizer = true # klapna (front položen)
        end

        klizac = r[:dubina_kutije] ? najblizi_klizac(r[:dubina_kutije]) : izaberi_klizac(r[:dubina])

        vrsta = vrsta_elementa(tip, o, frontova, fioke, r[:sirina], amortizer, e[:kuhinja], slepi)
        ime = e[:k][:ime].to_s.split(" | ").first.to_s
        naziv = genericko_ime?(ime) ? vrsta : ime

        napomene = []
        napomene << "širok #{r[:sirina].round} mm – proveri da nije više elemenata u jednoj grupi" if r[:sirina] > 1500 && slepi.zero?
        napomene << "nije sigurno gde je front" unless r[:siguran]
        napomene << "slepi ugao prepoznat po širini fronta – proveri" if slepi_pogodak == :sirina
        napomene << "fiksni deo slepog ugla se ne broji kao front" if fiksni > 0
        napomene << "tabla spreda u boji korpusa nije računata kao front" if r[:front_u_boji_korpusa].to_i > 0
        napomene << "rerna/mikrotalasna prepoznate po otvorenim nišama – proveri" if nise_pogodak

        led_m = o[:led] ? (e[:led_m] > 0 ? e[:led_m] : r[:sirina] / 1000.0) : 0
        {
          "naziv" => naziv,
          "tip" => tip,
          "kol" => 1,
          "frontCount" => frontova,
          "drawerCount" => fioke,
          "slepiUgao" => slepi,
          "shelfCount" => r[:police],
          "klizac" => klizac,
          "hasSink" => !!o[:sudopera],          "kanta" => !!o[:kanta], "masina" => false, # ugradna kanta: izbor (štiklira se), ne ide automatski uz sudoperu
          "rerna" => !!o[:rerna],
          "mikrotalasna" => !!o[:mikrotalasna],
          "aspirator" => !!o[:aspirator],
          "zica" => !!o[:zica],
          "led" => !!o[:led],
          "ledM" => led_m.round(2),
          "amortizer" => amortizer,
          "sirina" => (r[:sirina] / 10.0).round(1),
          "visina" => (r[:visina] / 10.0).round(1),
          "dubina" => (r[:dubina] / 10.0).round(1),
          "napomena" => napomene.join("; "),
          "vrsta" => vrsta,
          "ids" => [e[:k][:id]].compact,
          "model3d" => r[:model3d]
        }
      end

      # Koji je to element kuhinje (ili plakar), po prepoznatom okovu i obliku.
      def krila(frontova)
        case frontova
        when 1 then " jednokrilni"
        when 2 then " dvokrilni"
        when 0 then ""
        else " #{frontova}-krilni"
        end
      end

      # Slepi ugao: koliko frontova (vrata) ide na šarke za slepi ugao; ostala vrata na ravnu klap šarku.
      # Vraća [broj, kako je prepoznato: :ime / :sirina / nil].
      def slepi_ugao(ime, vrata)
        return [0, nil] if vrata.empty?
        return [1, :ime] if ime.to_s =~ /slep|\bugao|ugaon/i
        return [0, nil] if vrata.size < 2
        najuza = vrata.map { |f| f[:sirina] }.min
        poredjana = vrata.sort_by { |f| f[:x0].to_f }
        siroki = [poredjana.first, poredjana.last].uniq.any? { |f| f[:sirina] >= 450 && f[:sirina] >= 1.5 * najuza }
        siroki ? [1, :sirina] : [0, nil]
      end

      def vrsta_elementa(tip, o, frontova, fioke, sirina_mm, amortizer, kuhinja, slepi = 0)
        return "#{vrsta_elementa(tip, o, frontova, fioke, sirina_mm, amortizer, kuhinja).sub(/ \d+\z/, '')} sa slepim uglom #{(sirina_mm / 10.0).round}" if slepi.to_i > 0
        v =
          case tip
          when "GORNJI"
            if o[:aspirator] then "Gornji za aspirator"
            elsif amortizer then frontova >= 2 ? "Gornji sa #{frontova} klapne" : "Gornji sa klapnom"
            elsif frontova.zero? then "Gornji otvoren"
            else "Gornji viseći#{krila(frontova)}"
            end
          when "PLAKAR"
            if o[:rerna] && o[:mikrotalasna] then "Visokar za rernu i mikrotalasnu"
            elsif o[:mikrotalasna] then "Visokar za mikrotalasnu"
            elsif o[:rerna] then "Visokar za rernu"
            elsif o[:frizider] then "Visokar za frižider"
            elsif kuhinja then "Visokar#{krila(frontova)}"
            else "Plakar#{krila(frontova)}"
            end
          else
            if o[:sudopera] then "Element sudopere#{krila(frontova)}"
            elsif o[:rerna] then "Element za rernu"
            elsif o[:zica] then "Element sa žicom"
            elsif fioke >= 2 && frontova.zero? then "Fiokar"
            elsif fioke >= 1 && frontova >= 1 then "Element sa fiokom i vratima"
            elsif fioke == 1 then "Element sa fiokom"
            elsif frontova.zero? then "Otvoren element (niša)"
            elsif kuhinja then "Donji kuhinjski#{krila(frontova)}"
            else "Donji element#{krila(frontova)}"
            end
          end
        "#{v} #{(sirina_mm / 10.0).round}"
      end

      KLJUC_SPAJANJA = %w[tip frontCount slepiUgao drawerCount shelfCount klizac hasSink kanta masina rerna mikrotalasna aspirator zica led ledM amortizer sirina visina dubina].freeze

      # Ključ za poređenje: stvarne vrednosti (ne odakle su – prepoznate ili ručno označene).
      # Mere na ceo cm; klizač samo ako ima fioka; LED metri samo ako ima LED; ručno dat naziv razdvaja.
      def kljuc_spajanja(e)
        k = KLJUC_SPAJANJA.map do |p|
          v = e[p]
          case p
          when "sirina", "visina", "dubina" then v.to_f.round
          when "frontCount", "slepiUgao", "drawerCount", "shelfCount" then v.to_i
          when "klizac" then e["drawerCount"].to_i > 0 ? v.to_i : nil
          when "ledM" then e["led"] ? v.to_f.round(1) : nil
          when "tip" then v.to_s
          else !!v # da/ne oznake (sudopera, rerna, žica…)
          end
        end
        # Naziv razdvaja samo ako je ručno dat i razlikuje se od automatskog (vrste).
        rucno = e["rucno"] || {}
        naziv = e["naziv"].to_s.strip.downcase
        svoj_naziv = rucno.key?("naziv") && naziv != e["vrsta"].to_s.strip.downcase
        k << (e["ukljucen"] != false) << (svoj_naziv ? naziv : nil)
        # ručne izmene okova (štiklirano/količine) razdvajaju redove
        izmene = rucno["okovIzmene"]
        k << (izmene.is_a?(Hash) ? izmene.to_a.sort_by { |a, _| a.to_s } : nil)
      end

      # Isti elementi spajaju se u jedan red sa količinom – i kad nisu kopije iste komponente.
      def spoji(elementi)
        grupe = {}
        redosled = []
        elementi.each do |e|
          kljuc = kljuc_spajanja(e)
          if grupe[kljuc]
            g = grupe[kljuc]
            g["kol"] += 1
            g["ids"] += e["ids"]
            g["rucno"] = (e["rucno"] || {}).merge(g["rucno"] || {})
            g["napomena"] = [g["napomena"], e["napomena"]].reject(&:empty?).uniq.join("; ")
          else
            grupe[kljuc] = e
            redosled << kljuc
          end
        end
        tip_red = %w[KUHINJA DONJI GORNJI PLAKAR]
        redosled.map { |k| grupe[k] }.sort_by.with_index { |e, i| [tip_red.index(e["tip"]) || 9, i] }
      end
    end
  end
end
