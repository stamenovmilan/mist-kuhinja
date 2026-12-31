# encoding: UTF-8
# Konfirmator u SketchUp-u: uvoz kuhinje iz aplikacije (fajl .mist ili GitHub) – svaka ploča kao posebna grupa
# sa materijalom (dezen) i kantom po ivicama, tako da OpenCutList prepozna ploče, debljine, dezene i kantove.
# Aplikacija Konfirmator može da se otvori i u prozoru SketchUp-a (sve opcije kao na telefonu) i da projekat pošalje pravo u model.
require 'sketchup.rb'
require 'json'
require 'net/http'
require 'uri'
require 'base64'
require 'tmpdir'
require 'time'
require 'fileutils'
require 'securerandom'
require 'digest/md5'
require 'digest'
require 'zlib'

module MiSt
  module Kuhinja
    OCL = "ladb_opencutlist".freeze      # OpenCutList: atributi materijala
    OCL_PLOCA = 2                         # tip materijala: ploča (sheet good)
    OCL_OKOV = 5                          # tip materijala: okov (hardware)
    OCL_KANT = 4                          # tip materijala: kant (edge)
    PODESAVANJA = "MiSt_Kuhinja".freeze
    module_function

    # ---------- podešavanja (GitHub repozitorijum i token upisuje korisnik; čuvaju se samo na ovom računaru) ----------
    def citaj(k, pod = "") Sketchup.read_default(PODESAVANJA, k, pod).to_s end
    REPO = "stamenovmilan/mist-projekti".freeze   # privatni repozitorijum MiSt projekata (isti kao u telefonu); token upisuje korisnik
    def repo() r = citaj("repo"); r.empty? ? REPO : r end
    def pisi(k, v) Sketchup.write_default(PODESAVANJA, k, v.to_s) end

    def podesavanja_github
      r = UI.inputbox(["Repozitorijum (vlasnik/ime)", "GitHub token", "Adresa aplikacije (Konfirmator)"],
                      [repo, citaj("token").empty? ? "" : "••• (nepromenjen)", adresa_aplikacije(citaj("app_url"))], "Konfirmator – GitHub i aplikacija")
      return unless r
      pisi("repo", r[0].strip.sub(%r{\Ahttps?://github\.com/}, "").sub(/\.git\z/, ""))
      pisi("token", r[1].strip) unless r[1].start_with?("•••")
      pisi("app_url", adresa_aplikacije(r[2]))
      github_veza_iz_aplikacije("")                     # otvorena aplikacija u SketchUp-u odmah dobija novi token
      MiSt::Kuhinja.poruka_su("Sačuvano. Token se čuva samo na ovom računaru.")
    end

    def github(put, metod = :get, telo = nil, sirovo = false)
      repo, token = self.repo, citaj("token")
      raise "Upišite GitHub repozitorijum i token (Konfirmator → GitHub podešavanja)." if repo.empty? || token.empty?
      uri = URI("https://api.github.com/repos/#{repo}#{put}")
      zahtev = metod == :put ? Net::HTTP::Put.new(uri) : Net::HTTP::Get.new(uri)
      zahtev["Authorization"] = "Bearer #{token}"
      zahtev["Accept"] = sirovo ? "application/vnd.github.raw+json" : "application/vnd.github+json"
      zahtev["User-Agent"] = "MiSt-Kuhinja-SketchUp"
      zahtev.body = JSON.generate(telo) if telo
      odg = Net::HTTP.start(uri.host, uri.port, use_ssl: true, read_timeout: 120) { |h| h.request(zahtev) }
      return nil if odg.code == "404"
      raise "GitHub #{odg.code}: #{(JSON.parse(odg.body)['message'] rescue odg.body.to_s[0, 200])}" unless odg.code.start_with?("2")
      sirovo ? odg.body.force_encoding("UTF-8") : JSON.parse(odg.body.force_encoding("UTF-8"))
    end

    # ---------- povezivanje uređaja jednim kodom (isti kod kao u aplikaciji: MIST-<base64url JSON {r, t}>) ----------
    def kod_povezivanja
      raise "Ovaj računar još nije povezan sa GitHub-om (nema tokena)." if citaj("token").empty?
      "MIST-" + Base64.urlsafe_encode64(JSON.generate({ "r" => repo, "t" => citaj("token") })).delete("=")
    end

    def procitaj_kod(kod)
      k = kod.to_s.gsub(/\s+/, "")
      raise "To nije kod za povezivanje (počinje sa MIST-)." unless k.upcase.start_with?("MIST-")
      b = k[5..-1].to_s
      b += "=" * ((4 - b.length % 4) % 4)
      j = begin
        JSON.parse(Base64.urlsafe_decode64(b).force_encoding("UTF-8"))
      rescue ArgumentError, JSON::ParserError
        raise "Kod nije ceo – kopirajte ga ponovo."
      end
      raise "Kod nije ispravan." unless !j["t"].to_s.empty? && j["r"].to_s =~ %r{\A[\w.-]+/[\w.-]+\z}
      [j["r"].to_s, j["t"].to_s]
    end

    def povezi_kodom
      r = UI.inputbox(["Kod sa povezanog uređaja (MIST-…)"], [""], "Konfirmator – poveži sa postojećim uređajem")
      return unless r
      rp, tk = procitaj_kod(r[0])
      pisi("repo", rp)
      pisi("token", tk)
      github("")                                     # provera veze
      github_veza_iz_aplikacije("")                  # otvorena aplikacija u SketchUp-u dobija novu vezu
      MiSt::Kuhinja.poruka_su("✓ Povezano sa GitHub-om (#{rp}).
Projekti sa telefona i drugih uređaja: Extensions → Konfirmator → Uvezi projekat sa GitHub-a.
Aplikacija Konfirmator u SketchUp-u dobija vezu sama.")
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Povezivanje nije uspelo:
#{e.message}")
    end

    def prikazi_kod
      UI.inputbox(["Kod (označite i kopirajte: Ctrl+A, Ctrl+C)"], [kod_povezivanja], "Konfirmator – kod za drugi uređaj (vredi kao lozinka – šaljite ga samo sebi)")
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su(e.message)
    end

    # aplikacija u prozoru SketchUp-a i dodatak dele vezu: ko je ima, daje je drugom
    # Kad se tokeni razlikuju: token upravo upisan u aplikaciji (novi) se preuzima; inače se oba proveravaju na GitHub-u i važi onaj koji radi.
    def github_veza_iz_aplikacije(json)
      j = json.to_s.empty? ? {} : (JSON.parse(json) rescue {})
      app_t, app_r = j["token"].to_s, j["repo"].to_s
      app_ok = !app_t.empty? && app_r =~ %r{\A[\w.-]+/[\w.-]+\z}
      moj = citaj("token")
      daj = -> { @dlg.execute_script("window.mistGithubIzSketchupa && window.mistGithubIzSketchupa(#{JSON.generate(repo)}, #{JSON.generate(moj)})") if @dlg }
      uzmi = -> { pisi("repo", app_r); pisi("token", app_t) }
      if app_ok && (moj.empty? || j["novi"])
        uzmi.call
      elsif app_ok && (app_t != moj || app_r != repo)
        radi = token_radi?(repo, moj)                      # nil (bez interneta): ništa se ne menja
        if radi == false && token_radi?(app_r, app_t) then uzmi.call
        elsif radi then daj.call
        end
      elsif !moj.empty? && !app_ok
        daj.call
      end
    rescue StandardError
      nil
    end

    # true = token radi, false = GitHub ga odbija (istekao, obrisan, bez prava), nil = nema interneta (ništa se ne menja)
    def token_radi?(rp, tk)
      uri = URI("https://api.github.com/repos/#{rp}")
      z = Net::HTTP::Get.new(uri)
      z["Authorization"] = "Bearer #{tk}"
      z["User-Agent"] = "MiSt-Kuhinja-SketchUp"
      odg = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 8, read_timeout: 15) { |h| h.request(z) }
      odg.code.start_with?("2")
    rescue StandardError
      nil
    end

    # ---------- samoažuriranje dodatka sa GitHub-a (objavljeno uz aplikaciju: …/mist-kuhinja/sketchup/verzija.json) ----------
    AZURIRANJE = "https://stamenovmilan.github.io/mist-kuhinja/sketchup/verzija.json".freeze
    def http_get(adresa)
      uri = URI(adresa)
      Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https", open_timeout: 10, read_timeout: 60) do |h|
        z = Net::HTTP::Get.new(uri)
        z["User-Agent"] = "MiSt-Elementi-SketchUp"
        z["Cache-Control"] = "no-cache"
        h.request(z)
      end
    end

    def novija?(a, b) (a.to_s.split(".").map(&:to_i) <=> b.to_s.split(".").map(&:to_i)) == 1 end

    # Dodatak Konfirmator i (ako je instaliran) MIST Merenje. Vraća true kad je provera uspela (i kad nema ničeg novog), false kad nije (nema interneta).
    def proveri_azuriranje(javi = false)
      sada = defined?(MiSt::Elementi::VERZIJA) ? MiSt::Elementi::VERZIJA : "0"
      odg = http_get(AZURIRANJE + "?t=#{Time.now.to_i}")
      raise "server je vratio #{odg.code}" unless odg.code == "200"
      m = JSON.parse(odg.body.force_encoding("UTF-8").sub(/\A\uFEFF/, ""))   # bez BOM-a na početku (inače JSON ne prolazi)
      novo = []
      novo << "MIST Merenje #{m["merenje"]["verzija"]}" if azuriraj_merenje(m["merenje"])   # pre glavnog dodatka: on posle upisa ponovo učitava ovaj kod
      nova = m["verzija"].to_s
      if novija?(nova, sada)
        azuriraj_dodatak(m, nova)
        novo << "Konfirmator dodatak #{sada} → #{nova}"
      end
      if novo.empty? then MiSt::Kuhinja.poruka_su("Konfirmator dodatak #{sada} je najnovija verzija.") if javi
      elsif javi then MiSt::Kuhinja.poruka_su("Ažurirano: #{novo.join(", ")}.\nNova verzija je učitana (restart nije potreban).")
      else obavesti_tiho("Ažurirano: #{novo.join(", ")}. Restart nije potreban.")
      end
      true
    rescue StandardError => e
      puts "Konfirmator, ažuriranje: #{e.message}"
      MiSt::Kuhinja.poruka_su("Ažuriranje dodatka nije uspelo:\n#{e.message}") if javi
      false
    end

    # Sama provera (31.12.): 10 s posle pokretanja SketchUp-a; bez interneta ponovo na 10 minuta dok ne uspe, a zatim na 3 sata.
    # Dok je otvoren prozor aplikacije ili program na računaru povezan, ne dira se ništa: čeka se sledeća provera.
    def pokreni_azuriranje
      UI.stop_timer(@az_sat) if @az_sat
      @az_sat = UI.start_timer(600, true) do
        proveri_u_pozadini if (@az_dalje.nil? || Time.now >= @az_dalje) && !zauzet_prozorom?
      end
    end

    def proveri_u_pozadini
      return if @az_radi
      @az_radi = true
      @az_dalje = Time.now + 3 * 3600 if proveri_azuriranje(false)
    ensure
      @az_radi = false
    end

    def zauzet_prozorom?
      !!((@dlg && @dlg.visible?) || (defined?(MiSt::Most) && MiSt::Most.respond_to?(:prozor) && MiSt::Most.prozor))
    rescue StandardError
      true
    end

    def obavesti_tiho(tekst)
      e = Sketchup.extensions["Konfirmator"]
      if e && defined?(UI::Notification) then (@az_obavest = UI::Notification.new(e, tekst)).show   # u uglu, ne prekida rad
      else Sketchup.status_text = tekst
      end
    rescue StandardError
      nil
    end

    def isti_otisak?(telo, otisak) otisak.to_s.empty? || Digest::SHA256.hexdigest(telo) == otisak end

    def azuriraj_dodatak(m, nova)
      baza = AZURIRANJE.sub(/verzija\.json\z/, "")
      otisci = m["sha256"] || {}
      fajlovi = (m["fajlovi"] || []).map do |p|
        raise "neispravan put #{p}" if p.include?("..") || p.start_with?("/") || !(p == "mist_elementi.rb" || p.start_with?("mist_elementi/"))
        r = http_get("#{baza}#{p}?v=#{nova}")
        raise "#{p}: #{r.code}" unless r.code == "200"
        raise "#{p}: nije stigao ceo fajl" unless isti_otisak?(r.body, otisci[p])   # polustara mešavina se ne upisuje
        [p, r.body]
      end
      raise "spisak fajlova je prazan" if fajlovi.empty?
      upisi_fajlove(File.dirname(File.dirname(__FILE__)), fajlovi)
      MiSt::Elementi.ponovo_ucitaj(false) if MiSt::Elementi.respond_to?(:ponovo_ucitaj)
    end

    # Prvo se sve upiše pored, pa tek onda zameni staro: prekid usred upisa ne ostavlja pola nove verzije.
    def upisi_fajlove(plugins, fajlovi)
      parovi = fajlovi.map do |p, telo|
        cilj = File.join(plugins, p)
        FileUtils.mkdir_p(File.dirname(cilj))
        File.binwrite(cilj + ".novo", telo)
        [cilj + ".novo", cilj]
      end
      parovi.each { |a, b| File.rename(a, b) }
    ensure
      (parovi || []).each { |a, _b| File.delete(a) if File.exist?(a) }
    end

    # MIST Merenje: samo ako je već instaliran, i ne dok se u njemu meri.
    def azuriraj_merenje(o)
      return false unless o.is_a?(Hash)
      plugins = File.dirname(File.dirname(__FILE__))
      glavni = File.join(plugins, "mist_merenje.rb")
      return false unless File.file?(glavni)
      sada = File.read(glavni, encoding: "UTF-8")[/ext\.version\s*=\s*'([\d.]+)'/, 1] || "0"
      return false unless novija?(o["verzija"], sada)
      ucitan = defined?(MIST::Merenje) && MIST::Merenje.respond_to?(:otvori)
      d = ucitan && MIST::Merenje.instance_variable_get(:@dlg)
      return false if d && d.visible?
      r = http_get("#{AZURIRANJE.sub(%r{sketchup/verzija\.json\z}, "")}sketchup-merenje/MIST_Merenje.rbz?v=#{o["verzija"]}")
      raise "MIST Merenje: #{r.code}" unless r.code == "200"
      raise "MIST Merenje: nije stigao ceo fajl" unless isti_otisak?(r.body, o["sha256"])
      fajlovi = raspakuj(r.body).select { |p, _t| !p.include?("..") && (p == "mist_merenje.rb" || p.start_with?("mist_merenje/")) }
      raise "MIST Merenje: paket je prazan" unless fajlovi.any? { |p, _t| p == "mist_merenje.rb" }
      upisi_fajlove(plugins, fajlovi)
      if ucitan
        stari = $VERBOSE
        begin
          $VERBOSE = nil
          load File.join(plugins, "mist_merenje", "main.rb")
        ensure
          $VERBOSE = stari
        end
      end
      true
    rescue StandardError => e                        # greška kod merenja ne sprečava ažuriranje glavnog dodatka
      puts "Konfirmator, ažuriranje merenja: #{e.message}"
      false
    end

    # .rbz je zip: [[put, sadržaj], …]
    def raspakuj(b)
      b = b.dup.force_encoding("BINARY")
      k = b.rindex("PK\x05\x06".b) or raise "paket nije ispravan"
      broj, _vel, poz = b[k + 10, 10].unpack("vVV")
      Array.new(broj) do
        nacin, = b[poz + 10, 2].unpack("v")
        crc, sab, = b[poz + 16, 12].unpack("VVV")
        ln, lx, lk = b[poz + 28, 6].unpack("vvv")
        lok, = b[poz + 42, 4].unpack("V")
        ime = b[poz + 46, ln].force_encoding("UTF-8")
        poz += 46 + ln + lx + lk
        a, c = b[lok + 26, 4].unpack("vv")
        t = b[lok + 30 + a + c, sab]
        t = Zlib::Inflate.new(-Zlib::MAX_WBITS).inflate(t) if nacin == 8
        raise "#{ime}: oštećen" unless Zlib.crc32(t) == crc
        [ime, t]
      end.reject { |ime, _t| ime.end_with?("/") }
    end

    # ---------- izvoz podešavanja OpenCutList-a iz otvorenog modela (uzor za dezene i kantove MiSt uvoza) ----------
    # Na radnu površinu: MiSt-OpenCutList-<model>/materijali.json + slike tekstura. Čita se sve: materijali sa svim
    # atributima (ladb_opencutlist i ostali) i primeri delova – koji materijal je na pločama, a koji na ivicama (kant).
    def atributi(ent)
      (ent.attribute_dictionaries || []).map { |d| [d.name, d.to_h.transform_values { |v| v.is_a?(Numeric) || v == true || v == false || v.nil? ? v : v.to_s }] }.to_h
    rescue StandardError
      {}
    end

    def izvezi_opencutlist
      model = Sketchup.active_model
      ime = File.basename(model.path.to_s, ".skp")
      ime = "model" if ime.empty?
      desktop = [File.join(ENV["USERPROFILE"].to_s, "Desktop"), File.join(ENV["USERPROFILE"].to_s, "OneDrive", "Desktop")].find { |d| File.directory?(d) } || Dir.tmpdir
      fas = File.join(desktop, "MiSt-OpenCutList-#{ime.gsub(/[^\p{L}\p{N}_-]+/, '_')}")
      FileUtils.mkdir_p(File.join(fas, "teksture"))
      mm = ->(d) { (d.to_f * 25.4).round(1) }                     # SketchUp interno: inči
      materijali = model.materials.map do |m|
        t = m.texture
        slika = nil
        if t
          slika = "teksture/#{m.name.gsub(/[^\p{L}\p{N}_-]+/, '_')[0, 60]}#{File.extname(t.filename.to_s).empty? ? '.png' : File.extname(t.filename.to_s)}"
          begin t.write(File.join(fas, slika)) rescue slika = nil end
        end
        { "ime" => m.name, "prikaz" => m.display_name, "boja" => m.color.to_a, "alfa" => m.alpha,
          "tekstura" => t ? { "fajl" => slika, "izvor" => File.basename(t.filename.to_s), "sirina_mm" => mm[t.width], "visina_mm" => mm[t.height] } : nil,
          "atributi" => atributi(m) }
      end
      # primeri delova: ploče (grupe / komponente sa površinama), materijal na velikim stranama i na ivicama
      delovi = []
      obidji = lambda do |ents, put, tr|
        ents.each do |e|
          break if delovi.size >= 400
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
          lica = defn.entities.grep(Sketchup::Face)
          ime_e = e.name.to_s.empty? ? defn.name.to_s : e.name.to_s
          if lica.size >= 6
            bb = defn.bounds
            dim = [bb.width, bb.height, bb.depth].map { |v| mm[v] }.sort
            deb = dim[0]
            strane = lica.group_by { |f| (f.material || e.material)&.name.to_s }.map { |mat, fs| [mat, fs.size] }.to_h
            velike = lica.sort_by { |f| -f.area }.first(2).map { |f| (f.material || e.material)&.name.to_s }.uniq
            ivice = lica.sort_by { |f| -f.area }.drop(2).first(4).map { |f| f.material&.name.to_s }
            delovi << { "put" => (put + [ime_e]).join(" / "), "definicija" => defn.name.to_s, "materijal_dela" => e.material&.name.to_s,
                        "dimenzije_mm" => dim, "debljina_mm" => deb, "velike_strane" => velike, "ivice" => ivice, "materijali_lica" => strane,
                        "atributi_dela" => atributi(e).merge(atributi(defn)) }
          end
          obidji.call(defn.entities, put + [ime_e], tr)
        end
      end
      obidji.call(model.entities, [], nil)
      podaci = { "format" => "mist-opencutlist-izvoz", "verzija" => 1, "model" => model.path.to_s, "izvezeno" => Time.now.iso8601,
                 "jedinice" => "mm", "materijali" => materijali, "delovi" => delovi,
                 "ocl_model" => atributi(model).select { |k, _| k.to_s =~ /ladb|opencut/i } }
      File.write(File.join(fas, "materijali.json"), JSON.pretty_generate(podaci), encoding: "UTF-8")
      MiSt::Kuhinja.poruka_su("Izvezeno: #{materijali.size} materijala, #{delovi.size} delova.\nFascikla na radnoj površini:\n#{fas}\n\nJavi u Claude-u da je izvezeno.")
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Izvoz nije uspeo:\n#{e.message}")
    end

    # sakriven objekat, ili na sakrivenom tagu (sloju) / u sakrivenoj fascikli tagova – ne ide u izvoz ni u skicu
    def skriven?(e)
      return true if e.respond_to?(:hidden?) && e.hidden?
      l = e.respond_to?(:layer) ? e.layer : nil
      return false unless l
      return true unless l.visible?
      f = l.respond_to?(:folder) ? l.folder : nil
      while f
        return true if f.respond_to?(:visible?) && !f.visible?
        f = f.respond_to?(:folder) ? f.folder : nil
      end
      false
    end

    # ---------- ručno nacrtana kuhinja → projekat „Iz SketchUp-a“ u aplikaciji (krojna lista, okov po pravilima, ponuda) ----------
    # Svaka ploča (grupa/komponenta sa površinama) postaje deo: mere (najduža = dužina), materijal, kant po ivicama (materijal bočnih strana).
    # razmera po osi dela (grupa razvučena alatom Scale): mera u modelu = mera definicije × razmera svih grupa iznad
    def razmera_ose(tr, osa)
      ORIGIN.transform(tr).distance(Geom::Point3d.new(osa.x, osa.y, osa.z).transform(tr)).to_f
    end

    # mere ploče kako su u nacrtu, od najveće: [[mera, osa definicije], …]
    def ose_dela(defn, tr)
      bb = defn.bounds
      mere = [[bb.width, X_AXIS], [bb.height, Y_AXIS], [bb.depth, Z_AXIS]]
      lica = defn.entities.grep(Sketchup::Face)
      # meri se samo ploča (njena lica): okvir komponente uračuna i zaostale linije i krive
      sve = lica.flat_map { |x| x.outer_loop.vertices.map(&:position) }
      mere = [X_AXIS, Y_AXIS, Z_AXIS].map { |o| r = sve.map { |q| (q - ORIGIN) % o }; [r.max - r.min, o] } unless sve.empty?
      # ploča nacrtana ukoso u svojoj grupi: okvir po osama je veći od ploče – meri se po njenim ivicama
      velika = lica.max_by(&:area)
      if velika
        n = velika.normal
        t = velika.outer_loop.vertices.map(&:position)
        iv = t.each_with_index.map { |q, i| t[(i + 1) % t.size] - q }.select { |v| v.length > 0 }
        ose = [X_AXIS, Y_AXIS, Z_AXIS]
        # kružni deo se meri po celom prečniku, a ne po dužima od kojih je luk nacrtan; crtica luka uz osu ne znači da je ploča ravna po osama
        # (ogledalo sa zaobljenim ćoškom i ukošenim osama: 630 × 1444 je izlazilo 773 × 1494, 28.12.)
        prave = velika.outer_loop.edges.reject(&:curve).map { |x| x.end.position - x.start.position }.select { |v| v.length > 0 }
        iv = prave unless prave.empty?
        samo_luk = prave.empty? && ose.any? { |o| n.parallel?(o) }
        mere = [[bb.width, X_AXIS], [bb.height, Y_AXIS], [bb.depth, Z_AXIS]] if samo_luk
        unless iv.empty? || samo_luk || (ose.any? { |o| n.parallel?(o) } && iv.any? { |v| ose.any? { |o| v.parallel?(o) } })
          a = iv.max_by(&:length).normalize
          c = n.normalize
          mere = [a, c * a, c].map { |o| r = sve.map { |q| (q - ORIGIN) % o }; [r.max - r.min, o] }
        end
      end
      mere.map { |v, o| [v.to_f * razmera_ose(tr, o), o] }.sort_by { |v, _| -v }
    end

    # strana ploče po crvenoj osi (X) komada: tu ide god, kao u OpenCutList-u ("d" = dužina, "s" = širina)
    def osa_x(ose)
      i = ose.first(2).index { |_, o| o.parallel?(X_AXIS) }
      i.nil? ? nil : %w[d s][i]
    end

    # materijal ploče kako se vidi: kad su dve velike strane različito obojene, važi spoljna (dalja od sredine korpusa) – npr. front prefarban samo spreda
    def materijal_ploce(e, velike, mat_e)
      a, b = velike
      boja = ->(f) { f && !sirova?(f.material) ? f.material : nil }
      ma = boja.(a) || mat_e
      mb = boja.(b) || mat_e
      return ma || mb if a.nil? || b.nil? || ma.nil? || mb.nil? || ma == mb
      rod = e.parent
      return velike.map(&boja).compact.first || mat_e unless rod.is_a?(Sketchup::ComponentDefinition)
      ca = a.bounds.center.transform(e.transformation)
      cb = b.bounds.center.transform(e.transformation)
      sredina = Geom::Point3d.linear_combination(0.5, ca, 0.5, cb)
      ((sredina - rod.bounds.center) % (cb - ca)).to_f > 0 ? mb : ma
    end

    # naziv materijala druge velike strane, ako se razlikuje (aplikacija upozorava)
    def druga_strana(velike, mat_e, mat)
      velike.map { |f| f.material && !sirova?(f.material) ? f.material : mat_e }.compact.map(&:display_name).find { |n| mat && n != mat.display_name }
    end

    def delovi_modela(model)
      cm = ->(v) { (v.to_f * 2.54).round(2) }
      delovi = {}
      obidji = lambda do |ents, roditelj, mat_roditelja, tr|
        ents.each do |e|
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          next if skriven?(e)
          defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
          t2 = tr * e.transformation
          lica = defn.entities.grep(Sketchup::Face)
          ime = e.name.to_s.empty? ? defn.name.to_s : e.name.to_s
          mat_e = e.material || mat_roditelja
          if lica.size >= 6 && defn.entities.grep(Sketchup::Group).empty? && defn.entities.grep(Sketchup::ComponentInstance).empty?
            ose = ose_dela(defn, t2)
            duz_osa, sir_osa = ose[0][1], ose[1][1]
            velike = lica.sort_by { |x| -x.area }.first(2)
            mat = materijal_ploce(e, velike, mat_e)
            ogl = ([mat_e] + velike.flat_map { |x| [x.material, x.back_material] }).compact.find { |m| m.display_name =~ /mirror|ogledal/i }
            mat = ogl if ogl   # ogledalo (materijal „Mirror“ na bilo kojoj strani) – aplikacija ga vodi kao posebnu stavku
            kant = {}
            lica.each do |x|
              next if velike.include?(x)
              n = x.normal
              km = x.material
              next unless km && !sirova?(km) && km != mat && !velike.map(&:material).include?(km)
              if n.parallel?(sir_osa) then kant[kant.key?("d1") ? "d2" : "d1"] = km.display_name
              elsif n.parallel?(duz_osa) then kant[kant.key?("s1") ? "s2" : "s1"] = km.display_name
              end
            end
            d = { "naziv" => ime.sub(/#\d+\z/, ""), "element" => roditelj.to_s, "kol" => 1, "duzina" => cm.(ose[0][0]), "sirina" => cm.(ose[1][0]),
                  "debljina" => cm.(ose[2][0]), "materijal" => mat ? mat.display_name : "", "mat2" => druga_strana(velike, mat_e, mat), "kant" => kant, "gx" => osa_x(ose), "gxS" => (defn.get_attribute("mist", "god_x") || defn.get_attribute("mist", "oblik_ploce") ? 1 : nil) }.compact
            kljuc = [d["naziv"], d["duzina"], d["sirina"], d["debljina"], d["materijal"], kant.sort].to_s
            if delovi[kljuc] then delovi[kljuc]["kol"] += 1 else delovi[kljuc] = d end
          else
            obidji.call(defn.entities, ime, mat_e, t2)
          end
        end
      end
      izbor = model.selection.to_a.select { |e| e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance) }
      obidji.call(izbor.empty? ? model.active_entities : izbor, "", nil, model.edit_transform)
      delovi.values
    end

    # vrsta komponente po nazivu dela i grupe (korpus, front, polica, maska, lajsna, cokla, radna ploča); prozor i uređaji nisu ploče – idu u spisak „ostalo“
    VRSTE_DELA = [["prozor", /prozor|window/i], ["uredjaj", /rerna|ploča za kuvanje|ploca za kuvanje|frižider|frizider|aspirator uređaj|mašina za sudove|masina za sudove|sudopera \(uređaj\)|mikrotalas/i],
                  ["radna", /radna/i], ["cokla", /cokl/i], ["lajsna", /lajsn/i], ["maska", /mask|obloga/i], ["front", /front|vrata|klapn/i],
                  ["polica", /polic/i], ["fioka", /fiok/i], ["korpus", /bočn|bocn|stranic|dno|vrh|plafon|podnic|rasponk|leđa|ledja|korpus/i]].freeze
    def razvrstaj_delove(delovi)
      ploce = []; ostalo = []
      delovi.each do |d|
        tekst = "#{d['naziv']} #{d['element']}"
        vrsta = (VRSTE_DELA.find { |_, r| d["naziv"].to_s =~ r } || VRSTE_DELA.find { |_, r| tekst =~ r } || ["ostalo"])[0]
        d["vrsta"] = vrsta
        if %w[prozor uredjaj].include?(vrsta) then ostalo << d else ploce << d end
      end
      [ploce, ostalo]
    end

    # ---------- skica za aplikaciju (PDF ponude, obračun, krojna lista): 3D (trenutni pogled), bočno (sleva) i spreda ----------
    # Slike su bez teksta (bez kota i natpisa mera) – spoljne mere idu ispod slika u aplikaciji. Kamera i izbor se vraćaju kako su bili.
    # Slike su JPEG (data URL), mere u cm.
    # položaj svake ploče na slici skice (0..1 od širine/visine slike): velike strane i bočne strane po ivicama d1/d2/s1/s2
    # (isti redosled kao pri učitavanju: prvo strane sa trakom) – aplikacija pri prelazu mišem preko dela ističe deo i trake na skici
    def polozaj_delova(model, view, ents, elementi = nil)   # elementi (niz): grupe sa merama (cm, po osama sveta) i okvirom na slici – za skicu spreda sa merama u PDF-u
      cm = ->(v) { (v.to_f * 2.54).round(2) }
      # položaj na slici (0..1) računa se iz kamere (oko, cilj, ugao, razmera), ne iz piksela ekrana – ne zavisi od uvećanja ekrana u Windows-u
      cam = view.camera
      ar = (cam.aspect_ratio.to_f rescue 0.0)
      ar = view.vpwidth.to_f / [view.vpheight.to_f, 1].max if ar <= 0
      oko = cam.eye
      smer = cam.target - oko
      smer.normalize!
      desno = smer * cam.up
      desno.normalize!
      gore = desno * smer
      gore.normalize!
      po_visini = cam.respond_to?(:fov_is_height?) ? cam.fov_is_height? : true
      persp = cam.perspective?
      if persp
        tg = Math.tan(cam.fov.degrees / 2.0)
        hh = po_visini ? tg : tg / ar
      else
        hh = cam.height.to_f / 2.0
        hh /= ar unless po_visini
      end
      hw = hh * ar
      uv = lambda do |pt|
        d = pt - oko
        x = d % desno
        y = d % gore
        if persp
          z = d % smer
          z = 1e-6 if z.abs < 1e-6
          x /= z
          y /= z
        end
        [(0.5 + x / (2 * hw)).round(4), (0.5 - y / (2 * hh)).round(4)]
      end
      tacke = ->(f, tr) { f.outer_loop.vertices.map { |v| uv.(v.position.transform(tr)) } }
      out = []
      obidji = lambda do |lista, tr, mat_r, rod|
        lista.each do |e|
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          next if skriven?(e)
          defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
          t2 = tr * e.transformation
          lica = defn.entities.grep(Sketchup::Face)
          mat_e = e.material || mat_r
          if lica.size >= 6 && defn.entities.grep(Sketchup::Group).empty? && defn.entities.grep(Sketchup::ComponentInstance).empty?
            ime = (e.name.to_s.empty? ? defn.name.to_s : e.name.to_s).sub(/#\d+\z/, "")
            ose = ose_dela(defn, t2)
            velike = lica.sort_by { |x| -x.area }.first(2)
            mat = materijal_ploce(e, velike, mat_e)
            ima = ->(x) { x.material && !sirova?(x.material) && x.material != mat && !velike.map(&:material).include?(x.material) }
            bocne = lica - velike
            iv = {}
            [["d", ose[1][1]], ["s", ose[0][1]]].each do |sl, osa|
              str = bocne.select { |x| x.normal.parallel?(osa) }
              str = str.select { |x| ima.(x) } + str.reject { |x| ima.(x) }
              str.first(2).each_with_index { |f, i| iv["#{sl}#{i + 1}"] = tacke.(f, t2) }
            end
            out << { "k" => [ime, *ose.map { |v, _| (cm.(v) * 10).round }].join("|"), "g" => (rod ? rod.entityID : 0), "p" => velike.map { |f| tacke.(f, t2) }, "iv" => iv }   # g = korpus (grupa) kome ploča pripada
          else
            if elementi
              b = defn.bounds
              ug = (0..7).map { |i| b.corner(i).transform(t2) }
              sc = ug.map { |q| uv.(q) }
              ime_g = (e.name.to_s.empty? ? defn.name.to_s : e.name.to_s).sub(/#\d+\z/, "")
              elementi << { "g" => e.entityID, "n" => ime_g, "x" => cm.(ug.map(&:x).max - ug.map(&:x).min), "y" => cm.(ug.map(&:y).max - ug.map(&:y).min), "z" => cm.(ug.map(&:z).max - ug.map(&:z).min),
                            "b" => [sc.map(&:first).min, sc.map(&:last).min, sc.map(&:first).max, sc.map(&:last).max] }
            end
            obidji.call(defn.entities.to_a, t2, mat_e, e)
          end
        end
      end
      obidji.call(ents, model.edit_transform, nil, nil)
      out
    rescue StandardError => e
      puts "MiSt položaj delova: #{e.message}"
      []
    end

    # ploče u prostoru (cm, ose modela) za skicu koju crta aplikacija: lica ploče (velika i ivice d1..s2), korpus (g) i nazivi grupa
    def ploce_3d(model, ents)
      c3 = ->(q) { [q.x, q.y, q.z].map { |v| (v.to_f * 2.54).round(3) } }   # tačke na 0,01 mm: mere u aplikaciji su iste kao u modelu
      cm = ->(v) { (v.to_f * 2.54).round(2) }
      out = []
      grupe = {}
      novi_id = 2_000_000_000                                             # kopije istog elementa: grupe u njima imaju isti entityID, pa svaka sledeća dobija svoj broj
      roditelji = {}                                                      # id grupe → id nadgrupe (fioka → korpus → kuhinja)
      oznake = {}                                                         # id grupe korpusa → { oznaka iz aplikacije, mere grupe }
      obidji = lambda do |lista, tr, mat_r, rod|
        lista.each do |e|
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          next if skriven?(e)
          defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
          t2 = tr * e.transformation
          lica = defn.entities.grep(Sketchup::Face)
          mat_e = e.material || mat_r
          ime = (e.name.to_s.empty? ? defn.name.to_s : e.name.to_s).sub(/#\d+\z/, "")
          if lica.size >= 6 && defn.entities.grep(Sketchup::Group).empty? && defn.entities.grep(Sketchup::ComponentInstance).empty?
            ose = ose_dela(defn, t2)
            velike = lica.sort_by { |x| -x.area }.first(2)
            mat = materijal_ploce(e, velike, mat_e)
            ima = ->(x) { x.material && !sirova?(x.material) && x.material != mat && !velike.map(&:material).include?(x.material) }
            poli = ->(f) { f.outer_loop.vertices.map { |v| c3.(v.position.transform(t2)) } }
            kant = {}
            ogl = ([mat_e] + velike.flat_map { |x| [x.material, x.back_material] }).compact.find { |m| m.display_name =~ /mirror|ogledal/i }
            bocne = lica - velike
            iv = {}
            [["d", ose[1][1]], ["s", ose[0][1]]].each do |sl, osa|
              str = bocne.select { |x| x.normal.parallel?(osa) }
              str = str.select { |x| ima.(x) } + str.reject { |x| ima.(x) }
              str.first(2).each_with_index { |f, i| iv["#{sl}#{i + 1}"] = poli.(f); kant["#{sl}#{i + 1}"] = f.material.display_name if ima.(f) }
            end
            mat = ogl if ogl
            out << { "k" => [ime, *ose.map { |v, _| (cm.(v) * 10).round }].join("|"), "g" => (rod || 0), "mat" => (mat ? mat.display_name : ""), "mat2" => druga_strana(velike, mat_e, mat), "kant" => kant, "m" => ose.map { |v, _| cm.(v) }, "p" => velike.map { |f| poli.(f) }, "iv" => iv, "gx" => osa_x(ose), "gxS" => (defn.get_attribute("mist", "god_x") || defn.get_attribute("mist", "oblik_ploce") ? 1 : nil) }.compact
            otv = velike[0].loops.reject(&:outer?).map { |lp| lp.vertices.map { |v| c3.(v.position.transform(t2)) } }   # otvori u ploči (nacrt za CNC)
            out.last["r"] = otv unless otv.empty?
          else
            id = grupe.key?(e.entityID.to_s) ? (novi_id += 1) : e.entityID
            grupe[id.to_s] = ime
            roditelji[id.to_s] = rod if rod
            # korpus kuhinje iz aplikacije: oznaka (zid:red:indeks) – po njoj aplikacija nalazi ploče korpusa za „Osveži iz SketchUp-a“ (1.45.0)
            ozn = e.get_attribute("mist", "kljuc").to_s
            oznake[id.to_s] = { "k" => ozn } unless ozn.empty?
            obidji.call(defn.entities.to_a, t2, mat_e, id)
          end
        end
      end
      obidji.call(ents, model.edit_transform, nil, nil)
      { "ploce" => out, "grupe" => grupe, "roditelji" => roditelji, "oznake" => oznake }
    rescue StandardError => e
      puts "MiSt ploče 3D: #{e.message}"
      nil
    end
    def skice_modela(model, zadati = nil)                                 # zadati: grupe koje se čitaju (osvežavanje), inače izbor ili ceo model
      view = model.active_view
      izbor = zadati || model.selection.to_a.select { |e| e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance) }
      ents = izbor.empty? ? model.active_entities.to_a.select { |e| (e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)) && !skriven?(e) } : izbor
      return nil if ents.empty?
      bb = Geom::BoundingBox.new
      ents.each { |e| bb.add(e.bounds) }
      cm = ->(v) { (v.to_f * 2.54).round(2) }
      mere = { "sirina" => cm.(bb.width), "dubina" => cm.(bb.height), "visina" => cm.(bb.depth) }
      cam = view.camera
      stara = [cam.eye, cam.target, cam.up, cam.perspective?, cam.perspective? ? cam.fov : cam.height]
      stari_izbor = model.selection.to_a
      c = bb.center
      d = bb.diagonal * 3
      kamere = {
        "bocno" => Sketchup::Camera.new(Geom::Point3d.new(c.x - d, c.y, c.z), c, Z_AXIS, false),
        "spreda" => Sketchup::Camera.new(Geom::Point3d.new(c.x, c.y - d, c.z), c, Z_AXIS, false)
      }
      nazivi = { "3d" => "3D pogled", "bocno" => "Bočno", "spreda" => "Spreda" }
      slike = []
      ro = model.rendering_options
      skriveno = %w[DisplayText DisplayDims DisplaySketchAxes].map { |o| [o, (ro[o] rescue nil)] }.reject { |_, x| x.nil? }   # tekst i kote iz modela se ne slikaju
      begin
        model.selection.clear
        skriveno.each { |o, _| ro[o] = false rescue nil }
        %w[3d bocno spreda].each do |v|
          view.camera = kamere[v] if kamere[v]
          view.zoom(ents)
          put = File.join(Dir.tmpdir, "mist_skica_#{v}_#{SecureRandom.hex(4)}.jpg")
          visina = (1400.0 * view.vpheight / [view.vpwidth, 1].max).round
          view.write_image(filename: put, width: 1400, height: visina, antialias: true, compression: 0.85, transparent: false)
          el = []
          slike << { "naziv" => nazivi[v], "slika" => "data:image/jpeg;base64," + Base64.strict_encode64(File.binread(put)), "delovi" => polozaj_delova(model, view, ents, el), "elementi" => el }
          File.delete(put) rescue nil
        end
      ensure
        skriveno.each { |o, x| ro[o] = x rescue nil }
        k = Sketchup::Camera.new(stara[0], stara[1], stara[2])
        k.perspective = stara[3]
        if stara[3] then k.fov = stara[4] else k.height = stara[4] end
        view.camera = k
        model.selection.add(stari_izbor.select(&:valid?)) unless stari_izbor.empty?
      end
      p3 = ploce_3d(model, ents)
      { "slike" => slike, "mere" => mere, "pv" => 4, "ploce3d" => p3 && p3["ploce"], "grupe" => p3 && p3["grupe"], "roditelji" => p3 && p3["roditelji"], "oznake" => p3 && p3["oznake"], "koren" => (izbor.empty? ? nil : ents.map(&:persistent_id)), "prostor" => prostor_skice(model, p3), "app" => app_iz_modela(ents) }
    rescue StandardError => e
      puts "MiSt skica: #{e.message}"
      nil
    end
    # kuhinja poslata iz aplikacije nosi ceo projekat (mere, prostor, prozori, uređaji) – aplikacija iz njega posle sama prepozna prostor i frižider, i na drugom računaru
    def app_iz_modela(ents)
      out = []
      obidji = lambda do |lista, tr, dub|
        lista.each do |e|
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          t2 = tr * e.transformation
          s = e.get_attribute("mist", "paket").to_s
          if !s.empty?
            pk = (JSON.parse(s) rescue nil)
            next unless pk.is_a?(Hash) && pk["projekat"].is_a?(Hash)
            pr = pk["projekat"].reject { |k, _| %w[delovi skice slike].include?(k) }
            out << { "projekat" => pr, "zidovi" => ((pk["model"] || {})["zidovi"] || []), "t" => t2.to_a }
          elsif dub < 2
            defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
            obidji.call(defn.entities.to_a, t2, dub + 1)
          end
        end
      end
      obidji.call(ents, Geom::Transformation.new, 0)
      out
    rescue StandardError => e
      puts "MiSt prostor iz aplikacije: #{e.message}"
      []
    end

    # izvoz delova modela u fajl za aplikaciju (telefon, Windows): „📂 Otvori fajl“ u aplikaciji pravi projekat sa krojnom listom, okovom i ponudom
    def izvezi_delove_json
      model = Sketchup.active_model
      ploce, ostalo = razvrstaj_delove(delovi_modela(model))
      return MiSt::Kuhinja.poruka_su("U modelu (ili izboru) nema ploča – izaberite kuhinju ili ostavite prazan izbor za ceo model.") if ploce.empty?
      ime = File.basename(model.path.to_s, ".skp"); ime = "Kuhinja iz SketchUp-a" if ime.empty?
      put = UI.savepanel("Sačuvaj model za aplikaciju Konfirmator", Dir.home, "#{ime}.mist-skp.json")
      return unless put
      put += ".json" unless put =~ /\.json\z/i
      skice = skice_modela(model)
      File.write(put, JSON.pretty_generate({ "format" => "mist-skp-delovi", "verzija" => 1, "ime" => ime, "delovi" => ploce, "ostalo" => ostalo, "skice" => skice }), mode: "w:UTF-8")
      MiSt::Kuhinja.poruka_su("Sačuvano: #{ploce.size} vrsta ploča#{ostalo.empty? ? '' : ", #{ostalo.size} ostalo (prozor, uređaji)"}.\n#{put}\n\nU aplikaciji: „📂 Otvori fajl“ i izaberite ovaj fajl.")
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Izvoz nije uspeo:\n#{e.message}")
    end

    def prepoznaj_rucni_model
      model = Sketchup.active_model
      delovi, = razvrstaj_delove(delovi_modela(model))
      return MiSt::Kuhinja.poruka_su("U modelu (ili izboru) nema ploča – izaberite kuhinju ili ostavite prazan izbor za ceo model.") if delovi.empty?
      ime = File.basename(model.path.to_s, ".skp")
      ime = "Kuhinja iz SketchUp-a" if ime.empty?
      skice = skice_modela(model)
      @na_cekanju = [JSON.generate(delovi), ime, skice ? JSON.generate(skice) : nil]
      if @dlg && @dlg.visible?
        posalji_na_cekanju
      else
        otvori_aplikaciju                                # aplikacija javi „spreman“, pa se delovi pošalju
      end
    end

    # osvežavanje projekta: čita iste grupe kao pri prvom uvozu (koren), inače ceo model; slučajno izabran deo se ne uzima kao cela kuhinja
    def osvezi_skicu(json = nil)
      paket = (JSON.parse(json.to_s) rescue {})
      paket = {} unless paket.is_a?(Hash)
      model = Sketchup.active_model
      deo = ->(e) { (e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)) && !skriven?(e) }
      koren = Array(paket["koren"])
      # otvorena grupa sa sakrivenim ostatkom modela (Hide rest of model): čita se samo ono što se vidi – sadržaj otvorene grupe, bez sakrivenih delova
      izolovano = model.active_path && !model.active_path.empty? && ((model.rendering_options["InactiveHidden"] rescue false) == true)
      if izolovano
        vidljivi = model.active_entities.to_a.select(&deo)
        return MiSt::Kuhinja.poruka_su("Skica nije napravljena – u otvorenoj grupi nema vidljivih delova.") if vidljivi.empty?
        skice = skice_modela(model, vidljivi)
        return MiSt::Kuhinja.poruka_su("Skica nije napravljena – u otvorenoj grupi nema delova.") unless skice
        skice["koren"] = koren.empty? ? nil : koren                         # sledeće osvežavanje (bez izolacije) čita istu kuhinju kao ranije
        @dlg.execute_script("window.mistSkica && window.mistSkica(#{JSON.generate(JSON.generate(skice))})") if @dlg
        return
      end
      20.times { break unless model.active_path; model.close_active }      # otvorena grupa se zatvara da bi se videla cela kuhinja (model se ne menja)
      svi = model.entities.to_a.select(&deo)
      zadati = koren.empty? ? [] : svi.select { |e| koren.include?(e.persistent_id) }
      if zadati.empty?
        izbor = model.selection.to_a.select(&deo)
        p3 = izbor.empty? ? nil : ploce_3d(model, izbor)
        zadati = p3 && p3["ploce"].size >= [paket["ploca"].to_i * 0.6, 1].max ? izbor : svi
      end
      skice = skice_modela(model, zadati)
      skice["koren"] = nil if skice && koren.empty? && zadati.equal?(svi)
      return MiSt::Kuhinja.poruka_su("Skica nije napravljena – u modelu (ili izboru) nema delova.") unless skice
      @dlg.execute_script("window.mistSkica && window.mistSkica(#{JSON.generate(JSON.generate(skice))})") if @dlg
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Skica nije osvežena:\n#{e.message}")
    end

    def posalji_na_cekanju
      if @dlg && @na_cekanju_prostor
        json, ime = @na_cekanju_prostor
        @na_cekanju_prostor = nil
        @dlg.execute_script("window.mistUvoziProstor && window.mistUvoziProstor(#{JSON.generate(json)}, #{JSON.generate(ime)})")
      end
      return unless @dlg && @na_cekanju
      json, ime, skice = @na_cekanju
      @na_cekanju = nil
      @dlg.execute_script("window.mistUvoziDelove && window.mistUvoziDelove(#{JSON.generate(json)}, #{JSON.generate(ime)}, #{JSON.generate(skice)})")
    end

    # ---------- analiza nacrtanog prostora → mere u aplikaciji → predlozi → kuhinja na zidovima ----------
    # Zidovi: unutrašnja vertikalna lica (visina ≥ 150 cm, širina ≥ 50 cm); otvori (prozori, vrata) iz unutrašnjih petlji lica;
    # natpisi (Text sa strelicom: „voda i odvod“, „tro“, „mono“, „220 aspirator“, „led 220 na prekidač“) – tačka na zidu.
    # Pravac zida = normala × Z (isti smer kao u modelu kuhinje), položaj = od početka zida u tom smeru; sve u cm.
    # za_skicu: prostor uz postojeći nacrt kuhinje (prikaz za kupca) – ploče i uređaji nisu zidovi; sredina = sredina kuhinje (unutrašnja strana zida gleda ka njoj)
    def analiza_prostora(model, za_skicu = false, sredina = nil)
      cm = ->(v) { (v.to_f * 2.54).round(1) }
      lica = []; tekstovi = []; prozori = []
      # materijal se nasleđuje sa grupe/komponente na površine bez svog materijala
      skupi = lambda do |ents, tr, mat|
        ents.each do |e|
          if e.is_a?(Sketchup::Face) then lica << [e, tr, e.material || e.back_material || mat]
          elsif e.is_a?(Sketchup::Text) then tekstovi << [e, tr]
          elsif e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
            next if e.get_attribute("mist", "projekat_id")            # uvezena kuhinja nije deo prostora
            next if skriven?(e)
            d = e.respond_to?(:definition) ? e.definition : e.entities.parent
            if za_skicu
              ime = "#{e.name} #{d.name}"; t2 = tr * e.transformation
              if ime =~ /prozor|window|balkon|ulazna vrata|sobna vrata/i
                prozori << (0..7).map { |i| d.bounds.corner(i).transform(t2) }
                next
              end
              next if nije_prostor?(d, t2, e.material || mat, ime)
            end
            skupi.call(d.entities, tr * e.transformation, e.material || mat)
          end
        end
      end
      izabrana = model.selection.grep(Sketchup::Group).select { |e| !e.get_attribute("mist", "prostor_projekat").to_s.empty? }
      if izabrana.empty? || za_skicu then skupi.call(model.entities, Geom::Transformation.new, nil)
      else izabrana.each { |e| skupi.call(e.entities, e.transformation, e.material) } end   # izabrana skica prostora: samo ona (može ih biti više u modelu)
      # pločice: vertikalne površine sa materijalom čije ime sadrži „pločice“ (ili keramika / tile) – nisu zid, iz njih se čitaju mere pločica
      plocica = ->(m) { m && "#{m.display_name} #{m.name}" =~ /plo[čc]ic|keramik|tile/i }
      kand = []; plk = []
      lica.each do |fc, tr, mat|
        n = fc.normal.transform(tr); next unless n.valid?
        n.normalize!
        next unless n.z.abs < 0.02
        pts = fc.outer_loop.vertices.map { |v| v.position.transform(tr) }
        zmin, zmax = pts.map(&:z).minmax
        x = { f: fc, tr: tr, n: Geom::Vector3d.new(n.x, n.y, 0).normalize, pts: pts, zmin: zmin, zmax: zmax, mat: mat }
        if plocica.(mat) then plk << x if cm.(zmax - zmin) >= 5
        elsif cm.(zmax - zmin) >= 30 then kand << x                      # zid iznad pločica može biti niži od 150 cm (visina se proverava za ceo zid)
        end
      end
      raise "U modelu nema zidova (vertikalnih površina višlih od 150 cm)." if kand.empty?
      sve = kand.flat_map { |k| k[:pts] }
      cx = sve.sum(&:x) / sve.size; cy = sve.sum(&:y) / sve.size
      cx, cy = sredina if sredina
      ka_sredini = lambda do |k|
        c = Geom::Point3d.new(k[:pts].sum(&:x) / k[:pts].size, k[:pts].sum(&:y) / k[:pts].size, 0)
        (Geom::Vector3d.new(cx - c.x, cy - c.y, 0) % k[:n]) > 0
      end
      unutrasnji = ka_sredini
      siroki = kand.select { |k| k[:pts].map { |q| q.x * k[:n].y - q.y * k[:n].x }.minmax.then { |a, b| cm.(b - a) >= 50 } }
      if !sredina && !siroki.empty? && siroki.all? { |k| (k[:n] % siroki[0][:n]).abs > 0.99 }          # samo jedan zid (ravna kuhinja): unutrašnja strana gleda ka kameri
        kv = model.active_view.camera.direction; kv = Geom::Vector3d.new(kv.x, kv.y, 0)
        unutrasnji = ->(k) { (k[:n] % kv) < 0 } if kv.valid? && kv.length > 0.01
      end
      unutra = kand.select(&unutrasnji)
      plk = plk.select(&unutrasnji)
      # zidovi: lica iste ravni (ista normala i udaljenost) se spajaju
      grupe = {}
      unutra.each do |k|
        d = (k[:pts][0].x * k[:n].x + k[:pts][0].y * k[:n].y)
        kljuc = [k[:n].x.round(2), k[:n].y.round(2), cm.(d).round(0)]
        (grupe[kljuc] ||= []) << k
      end
      pod = (unutra + plk).map { |k| k[:zmin] }.min
      # pločice uz zid: ista normala, ispred ravni zida do 5 cm
      ravan = ->(k) { k[:pts][0].x * k[:n].x + k[:pts][0].y * k[:n].y }
      plocice_zida = lambda do |gl|
        n = gl[0][:n]; dz = ravan.(gl[0])
        plk.select { |t| (t[:n] % n) > 0.99 && (ravan.(t) - dz) > 0.05 / 2.54 && (ravan.(t) - dz) <= 5 / 2.54 }
      end
      # zid: cela visina (sa pločicama ispred) najmanje 150 cm
      grupe.select! do |_, gl|
        z = (gl + plocice_zida.(gl)).flat_map { |k| [k[:zmin], k[:zmax]] }
        cm.(z.max - z.min) >= 150
      end
      zidovi = grupe.values.map do |gl|
        n = gl[0][:n]
        p = Z_AXIS * n; p.normalize!                        # pravac zida: udesno kad se gleda zid iz prostorije (kao nacrt u aplikaciji)
        tacke = gl.flat_map { |k| k[:pts] }
        sx = tacke.map { |q| q.x * p.x + q.y * p.y }
        a, b = sx.minmax
        q0 = tacke.min_by { |q| q.x * p.x + q.y * p.y }
        pocetak = Geom::Point3d.new(q0.x, q0.y, pod)
        x_od = ->(q) { cm.((q.x - pocetak.x) * p.x + (q.y - pocetak.y) * p.y) }
        otvori = gl.flat_map do |k|
          (k[:f].loops - [k[:f].outer_loop]).map do |lp|
            ps = lp.vertices.map { |v| v.position.transform(k[:tr]) }
            xs = ps.map { |q| x_od.(q) }; zs = ps.map { |q| cm.(q.z - pod) }
            { "x0" => xs.min, "x1" => xs.max, "z0" => zs.min, "z1" => zs.max }
          end
        end
        # pločice ovog zida: debljina (od ravni zida do lica pločica), donja i gornja ivica od poda, od–do duž zida
        pl = plocice_zida.(gl)
        plocice = nil
        unless pl.empty?
          dz = ravan.(gl[0]); tp = pl.flat_map { |k| k[:pts] }; xs = tp.map { |q| x_od.(q) }
          plocice = { "debljina" => cm.(pl.map { |k| ravan.(k) - dz }.max), "od" => cm.(pl.map { |k| k[:zmin] }.min - pod), "do" => cm.(pl.map { |k| k[:zmax] }.max - pod),
                      "x0" => xs.min, "x1" => xs.max, "boja" => boja_hex(pl[0][:mat]) }
        end
        { "duzina" => cm.(b - a), "visina" => cm.(gl.map { |k| k[:zmax] }.max - pod), "pocetak" => [cm.(pocetak.x), cm.(pocetak.y), cm.(pod)],
          "pravac" => [p.x.round(4), p.y.round(4)], "normala" => [n.x.round(4), n.y.round(4)], "otvori" => otvori, "oznake" => [], "plocice" => plocice, "boja" => boja_hex(gl[0][:mat]),
          "_d" => pocetak.x * n.x + pocetak.y * n.y, "_n" => n, "_p" => p, "_poc" => pocetak }
      end.select { |z| z["duzina"] >= 50 }
      if za_skicu                                         # prozor nacrtan kao grupa: otvor na najbližem zidu (ako zid već nema otvor na tom mestu)
        prozori.each do |ug|
          c = Geom::Point3d.new(ug.sum(&:x) / 8, ug.sum(&:y) / 8, 0)
          na = zidovi.select { |w| s = cm.((c.x - w["_poc"].x) * w["_p"].x + (c.y - w["_poc"].y) * w["_p"].y); s > 0 && s < w["duzina"] }
          w = na.min_by { |q| ((c.x * q["_n"].x + c.y * q["_n"].y) - q["_d"]).abs }
          next unless w && cm.(((c.x * w["_n"].x + c.y * w["_n"].y) - w["_d"]).abs) <= 40
          xs = ug.map { |q| cm.((q.x - w["_poc"].x) * w["_p"].x + (q.y - w["_poc"].y) * w["_p"].y) }; zs = ug.map { |q| cm.(q.z - pod) }
          o = { "x0" => [xs.min, 0].max, "x1" => [xs.max, w["duzina"]].min, "z0" => [zs.min, 0].max, "z1" => [zs.max, w["visina"]].min }
          next if w["otvori"].any? { |q| q["x0"] < o["x1"] && q["x1"] > o["x0"] && q["z0"] < o["z1"] && q["z1"] > o["z0"] }
          w["otvori"] << o if o["x1"] - o["x0"] > 20 && o["z1"] - o["z0"] > 20
        end
        return zidovi.map { |w| w.reject { |k, _| k.start_with?("_") } }
      end
      # natpisi: tačka strelice na najbližem zidu (do 20 cm od ravni)
      tekstovi.each do |tx, tr|
        next unless tx.point
        q = tx.point.transform(tr)
        z = zidovi.min_by { |w| ((q.x * w["_n"].x + q.y * w["_n"].y) - w["_d"]).abs }
        next unless z && cm.(((q.x * z["_n"].x + q.y * z["_n"].y) - z["_d"]).abs) <= 20
        z["oznake"] << { "tekst" => tx.text.to_s, "x" => cm.((q.x - z["_poc"].x) * z["_p"].x + (q.y - z["_poc"].y) * z["_p"].y), "z" => cm.(q.z - pod) }
      end
      # uloge kao u aplikaciji: čeoni = zid prema kome gleda kamera; levi = zid na početku čeonog, desni = na kraju, prednji = naspram
      v = model.active_view.camera.direction; v = Geom::Vector3d.new(v.x, v.y, 0)
      v = Geom::Vector3d.new(0, 1, 0) unless v.valid? && v.length > 0.01
      v.normalize!
      ceoni = zidovi.max_by { |w| -(w["_n"] % v) * w["duzina"] }
      uloge = { "ceoni" => ceoni }
      ostali = zidovi - [ceoni]
      kraj = ->(w, s) { s == :pocetak ? w["_poc"] : w["_poc"].offset(w["_p"], (w["duzina"] / 2.54)) }
      blizu = ->(w, tacka) { [kraj.(w, :pocetak), kraj.(w, :kraj)].map { |q| q.distance(tacka) }.min }
      paralelan = ->(w) { (w["_n"] % ceoni["_n"]).abs > 0.9 }
      levi = ostali.reject(&paralelan).min_by { |w| blizu.(w, kraj.(ceoni, :pocetak)) }
      desni = (ostali - [levi]).reject(&paralelan).min_by { |w| blizu.(w, kraj.(ceoni, :kraj)) }
      prednji = ostali.select(&paralelan).max_by { |w| w["duzina"] }
      uloge["levi"] = levi if levi; uloge["desni"] = desni if desni; uloge["prednji"] = prednji if prednji
      # izabrani zidovi (izbor u SketchUp-u pre komande): lica ili grupe zidova
      izabrani = []
      model.selection.each do |e|
        pt = e.bounds.center
        uloge.each { |kl, w| izabrani << kl if ((pt.x * w["_n"].x + pt.y * w["_n"].y) - w["_d"]).abs < 40 / 2.54 && !izabrani.include?(kl) }
      end
      cisti = ->(w) { w.reject { |k, _| k.start_with?("_") } }
      { "format" => "mist-prostor", "visina" => zidovi.map { |w| w["visina"] }.max, "zidovi" => uloge.transform_values(&cisti), "izabrani" => izabrani }
    end

    def boja_hex(mat)
      return nil unless mat
      c = mat.color
      format("#%02x%02x%02x", c.red, c.green, c.blue)
    end

    # deo nameštaja ili uređaj (ne zid): tanka ploča, uređaj po nazivu, ili pun blok veličine ormara
    def nije_prostor?(defn, tr, mat, ime)
      return false if "#{ime} #{mat ? mat.display_name : ''}" =~ /plo[čc]ic|keramik|tile/i
      return true if ime =~ VRSTE_DELA.find { |v, _| v == "uredjaj" }[1]
      lica = defn.entities.grep(Sketchup::Face)
      return false if lica.size < 6 || !defn.entities.grep(Sketchup::Group).empty? || !defn.entities.grep(Sketchup::ComponentInstance).empty?
      m = ose_dela(defn, tr).map { |v, _| v * 2.54 }
      m[2] <= 6 || (m[2] > 35 && m[1] < 120)
    end

    # zidovi, otvori i pločice iz modela za prikaz za kupca (cm, ose modela); nil ako prostor nije nacrtan
    def prostor_skice(model, p3)
      t = ((p3 && p3["ploce"]) || []).select { |x| x["m"].min <= 6 && x["mat"].to_s != "" }.flat_map { |x| x["p"].flatten(1) }
      return nil if t.empty?
      xs = t.map { |q| q[0] }.minmax; ys = t.map { |q| q[1] }.minmax
      analiza_prostora(model, true, [xs.sum / 2 / 2.54, ys.sum / 2 / 2.54])
    rescue StandardError => e
      puts "MiSt prostor za skicu: #{e.message}"
      nil
    end

    # ---------- MIST Merenje (poseban dodatak): zapis prostora iz grupe „MIST Prostor“ – samo čitanje, ništa se ne upisuje ----------
    def mist_merenje_zapis(model = Sketchup.active_model)
      g = model.entities.grep(Sketchup::Group).find { |x| x.get_attribute("MIST_Merenje", "prostor") }
      g ? g.get_attribute("MIST_Merenje", "prostor").to_s : ""
    end

    def posalji_mist_merenje(pid)
      @dlg.execute_script("window.mistMerenjeIzSketchupa && window.mistMerenjeIzSketchupa(#{JSON.generate([mist_merenje_zapis])[1..-2]}, #{JSON.generate([pid.to_s])[1..-2]})") if @dlg
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Merenje nije pročitano:\n#{e.message}")
    end

    def js_tekst(s)
      JSON.generate([s.to_s])[1..-2].gsub("\u2028", '\\u2028').gsub("\u2029", '\\u2029')
    end

    def nacrtaj_izmereno(json)
      ok = MiSt::Merenje.nacrtaj(JSON.parse(json))
      @dlg.execute_script("window.mistProstorNacrtan && window.mistProstorNacrtan(#{ok})") if @dlg
    rescue StandardError => e
      puts "#{e.message}\n#{e.backtrace.to_a.first(5).join("\n")}"
      MiSt::Kuhinja.poruka_su("Mere su sačuvane, ali prostor nije nacrtan u modelu:\n#{e.message}")
    end

    # Otvara dodatak MIST Merenje (njegovi fajlovi se ne menjaju). Kad model još nema merenje, u njega stiže ono koje kupac već ima u aplikaciji.
    def otvori_mist_merenje(json = "")
      unless defined?(MIST::Merenje) && MIST::Merenje.respond_to?(:otvori)
        MiSt::Kuhinja.poruka_su("Dodatak „MIST Merenje“ nije instaliran.\nInstalirajte MIST_Merenje.rbz (Extensions → Extension Manager → Install Extension).")
        return
      end
      prazan = Sketchup.active_model.get_attribute("MIST_Merenje", "merenje").to_s.empty?
      MIST::Merenje.otvori
      povezi_laser
      return if json.to_s.empty? || !prazan
      pokusaj = 0
      sat = UI.start_timer(0.5, true) do                       # strana se učitava: čeka se da bude spremna
        pokusaj += 1
        d = prozor_merenja
        d.execute_script("window.MIST && window.MIST._ && !window.__mistPreuzeto && (window.__mistPreuzeto = true, window.MIST.uvezi(#{json.to_s.gsub("\u2028", '\\u2028').gsub("\u2029", '\\u2029')}))") if d && pokusaj > 1
        UI.stop_timer(sat) if pokusaj >= 8 || d.nil?
      end
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("MIST Merenje nije otvoreno:\n#{e.message}")
    end

    def prozor_merenja
      d = defined?(MIST::Merenje) ? MIST::Merenje.instance_variable_get(:@dlg) : nil
      d && d.visible? ? d : nil
    end

    # ---------- Bosch laser preko dodatka „Bosch GLM 50-27 C Bridge“ (glm_bridge; njegovi fajlovi se ne menjaju) ----------
    # Bridge meru kuca u SketchUp alat samo kad je napred glavni prozor. Kad je napred MIST Merenje ili Konfirmator, mera ide u taj prozor.
    module LaserPrimalac
      private

      def handle_measurement(payload)
        gotovo = begin
          MiSt::Kuhinja.primi_laser(payload)
        rescue StandardError => e
          puts "MiSt laser: #{e.message}"
          false
        end
        super unless gotovo
      end
    end

    def povezi_laser
      return false unless defined?(GLMBridge::Protocol) && GLMBridge.respond_to?(:handle_measurement, true)
      k = GLMBridge.singleton_class
      k.send(:prepend, LaserPrimalac) unless k.ancestors.include?(LaserPrimalac)
      true
    end

    # true = mera je predata prozoru, Bridge je ne kuca u SketchUp
    def primi_laser(payload)
      naslov = (GLMBridge::FocusGuard::WindowsWindowApi.new.foreground_window || {})
      if naslov[:process_id] != Process.pid                 # Windows program „Konfirmator“ je napred: mera ide njemu
        return false unless MiSt::Most.prozor && naslov[:title].to_s.start_with?("Konfirmator", "MiSt Nameštaj")
        @dlg = MiSt::Most.prozor
      elsif naslov[:title].to_s.start_with?("Konfirmator", "MiSt Nameštaj")
        @dlg = @dlg_prozor
      end
      cilj = naslov[:title].to_s.start_with?("MIST Merenje") ? prozor_merenja : (naslov[:title].to_s.start_with?("Konfirmator", "MiSt Nameštaj") ? @dlg : nil)
      return false unless cilj
      metri = GLMBridge::Protocol.distance_meters(JSON.parse(payload))
      return false unless metri
      # ista korekcija i zaokruživanje kao u podešavanjima Bridge-a
      mm = GLMBridge::MeasurementFormatter.value_mm(metri, offset_mm: GLMBridge::Settings.offset_mm, rounding_step: GLMBridge::Settings.rounding_step_mm)
      return false unless mm
      tekst = mm == mm.to_i ? mm.to_i.to_s : mm.to_s
      cilj.execute_script(cilj.equal?(@dlg) ? "window.mistLaserMera && window.mistLaserMera(#{tekst})" : "window.MIST && window.MIST.laser('#{tekst}mm')")
      true
    end

    def ukljuci_laser
      if povezi_laser
        GLMBridge.toolbar_connect
      else
        MiSt::Kuhinja.poruka_su("Dodatak „Bosch GLM 50-27 C Bridge“ nije instaliran ili je isključen.\nProverite Extensions → Extension Manager.")
      end
    end

    # korak 2 u aplikaciji: prostor iz aktivnog modela za postojeći projekat
    def prostor_za_projekat(pid)
      return posalji_mist_merenje(pid) unless mist_merenje_zapis.empty?   # izmereni prostor ima prednost nad analizom crteža
      prostor = analiza_prostora(Sketchup.active_model)
      @dlg.execute_script("window.mistProstorZaProjekat && window.mistProstorZaProjekat(#{JSON.generate(JSON.generate(prostor))}, #{JSON.generate(pid.to_s)})") if @dlg
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Analiza prostora nije uspela:
#{e.message}")
    end

    def analiziraj_prostor
      model = Sketchup.active_model
      prostor = analiza_prostora(model)
      ime = File.basename(model.path.to_s, ".skp")
      ime = "Kuhinja – prostor" if ime.empty?
      @na_cekanju_prostor = [JSON.generate(prostor), ime]
      if @dlg && @dlg.visible? then posalji_na_cekanju else otvori_aplikaciju end
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Analiza prostora nije uspela:\n#{e.message}")
    end

    # ---------- skica prostora iz mera (aplikacija → SketchUp, samo na dugme u koraku Mere) ----------
    # Crta se tako da je analiza prostora posle prepozna (i na drugom računaru): zidovi 10 cm (unutrašnja lica tačno na meri),
    # prozori kao otvori, pločice (materijal „Pločice“ ispred zida), natpisi sa strelicom („voda i odvod“, „tro“/„mono“, „220 aspirator“, „led 220…“).
    # paket: { id, naziv, visina, debljina, zidovi: [{ uloga, duzina, otvori:[{x0,x1,z0,z1}], plocice:{od,do,debljina}, oznake:[{tekst,x,z}] }] } – sve u cm
    PRAVAC_ULOGE = { "levi" => [0, 1], "ceoni" => [1, 0], "desni" => [0, -1], "prednji" => [-1, 0] }
    def nacrtaj_prostor(paket)
      model = Sketchup.active_model
      zidovi = (paket["zidovi"] || []).select { |z| z["duzina"].to_f > 0 }
      raise "Nema zidova u merama." if zidovi.empty?
      h = [paket["visina"].to_f, 150].max; t = (paket["debljina"] || 10).to_f
      v3 = ->(a) { Geom::Vector3d.new(a[0], a[1], 0) }
      # unutrašnji uglovi (lanac zidova: svaki sledeći počinje na kraju prethodnog), u cm
      d = zidovi.map { |z| PRAVAC_ULOGE[z["uloga"]] || [1, 0] }
      n = d.map { |a| [a[1], -a[0]] }                                    # normala ka prostoriji (desno od pravca)
      p = [[0.0, 0.0]]
      zidovi.each_with_index { |z, i| p << [p[i][0] + d[i][0] * z["duzina"].to_f, p[i][1] + d[i][1] * z["duzina"].to_f] }
      q = p.each_with_index.map do |a, i|                                # spoljna strana zida (debljina t)
        nn = [n[[i - 1, 0].max], n[[i, n.size - 1].min]].uniq
        [a[0] - t * nn.sum { |x| x[0] }, a[1] - t * nn.sum { |x| x[1] }]
      end
      # pod: pravougaonik oko zidova; ravna kuhinja: 300 cm u prostoriju
      xs = p.map { |a| a[0] }; ys = p.map { |a| a[1] }
      x0, x1 = xs.minmax; y0, y1 = ys.minmax
      if x1 - x0 < 1
        if n[0][0] > 0 then x1 = x0 + 300 else x0 = x1 - 300 end
      end
      if y1 - y0 < 1
        if n[0][1] > 0 then y1 = y0 + 300 else y0 = y1 - 300 end
      end
      # pored postojećeg crteža (ništa se ne briše): 2 m desno od svega u modelu
      bb = model.bounds
      lx0 = (q.map { |a| a[0] } + [x0]).min; ly0 = (q.map { |a| a[1] } + [y0]).min
      pom = bb.valid? && !bb.empty? ? [bb.max.x.to_f * 2.54 + 200 - lx0, bb.min.y.to_f * 2.54 - ly0] : [-lx0, -ly0]
      tc = ->(a, z = 0) { Geom::Point3d.new((a[0] + pom[0]).cm, (a[1] + pom[1]).cm, z.to_f.cm) }
      model.start_operation("Konfirmator: skica prostora", true)
      g = model.active_entities.add_group
      g.name = "Prostor – #{paket['naziv']}"
      g.set_attribute("mist", "prostor_projekat", paket["id"].to_s)
      ents = g.entities
      mz = model.materials["MiSt zid"] || model.materials.add("MiSt zid").tap { |m| m.color = Sketchup::Color.new(232, 228, 220) }
      mp = model.materials["MiSt pod"] || model.materials.add("MiSt pod").tap { |m| m.color = Sketchup::Color.new(196, 178, 150) }
      mpl = model.materials["Pločice"] || model.materials.add("Pločice").tap { |m| m.color = Sketchup::Color.new(170, 200, 214) }
      # zidovi: jedna osnova (unutra p, spolja q) izvučena do plafona
      zg = ents.add_group; zg.name = "Zidovi"; zg.material = mz
      osn = zg.entities.add_face((p + q.reverse).map { |a| tc.(a) })
      osn.reverse! if osn.normal.z < 0
      osn.pushpull(h.cm)
      # prozori: otvor kroz zid (unutrašnje i spoljno lice + špaletne)
      zidovi.each_with_index do |z, i|
        (z["otvori"] || []).each do |o|
          a0 = [o["x0"].to_f, 0.5].max; a1 = [o["x1"].to_f, z["duzina"].to_f - 0.5].min
          b0 = [o["z0"].to_f, 0.5].max; b1 = [o["z1"].to_f, h - 0.5].min
          next if a1 - a0 < 5 || b1 - b0 < 5
          tacka = ->(x, s) { [p[i][0] + d[i][0] * x - n[i][0] * s, p[i][1] + d[i][1] * x - n[i][1] * s] }
          unutra = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map { |x, zz| tc.(tacka.(x, 0), zz) }
          spolja = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map { |x, zz| tc.(tacka.(x, t), zz) }
          [unutra, spolja].each { |r| (fc = zg.entities.add_face(r)) && fc.erase! }
          4.times { |k| zg.entities.add_face(unutra[k], unutra[(k + 1) % 4], spolja[(k + 1) % 4], spolja[k]) }
        end
      end
      # pod
      pg = ents.add_group; pg.name = "Pod"; pg.material = mp
      pf = pg.entities.add_face(tc.([x0, y0]), tc.([x1, y0]), tc.([x1, y1]), tc.([x0, y1]))
      pf.reverse! if pf.normal.z < 0
      # pločice (ispred zida za debljinu sa lepkom) i natpisi
      zidovi.each_with_index do |z, i|
        tacka = ->(x, s) { [p[i][0] + d[i][0] * x + n[i][0] * s, p[i][1] + d[i][1] * x + n[i][1] * s] }
        pl = z["plocice"]
        if pl && pl["do"].to_f > pl["od"].to_f
          s = [pl["debljina"].to_f, 0.3].max; l = z["duzina"].to_f
          tg = ents.add_group; tg.name = "Pločice"; tg.material = mpl
          fc = tg.entities.add_face(tc.(tacka.(0, s), pl["od"]), tc.(tacka.(l, s), pl["od"]), tc.(tacka.(l, s), pl["do"]), tc.(tacka.(0, s), pl["do"]))
          fc.reverse! if fc.normal % Geom::Vector3d.new(n[i][0], n[i][1], 0) < 0
          (z["otvori"] || []).each do |o|                                  # pločice ne prekrivaju prozor
            a0 = [o["x0"].to_f, 0.5].max; a1 = [o["x1"].to_f, l - 0.5].min
            b0 = [o["z0"].to_f, pl["od"].to_f + 0.5].max; b1 = [o["z1"].to_f, pl["do"].to_f - 0.5].min
            next if a1 - a0 < 1 || b1 - b0 < 1
            r = tg.entities.add_face(tc.(tacka.(a0, s), b0), tc.(tacka.(a1, s), b0), tc.(tacka.(a1, s), b1), tc.(tacka.(a0, s), b1))
            r.erase! if r
          end
        end
        (z["oznake"] || []).each do |o|
          ents.add_text(o["tekst"].to_s, tc.(tacka.(o["x"].to_f, 0.2), o["z"]), Geom::Vector3d.new(n[i][0] * 30.cm, n[i][1] * 30.cm, 20.cm))
        end
      end
      # osnova za kuhinju (prvi zid, kao u analizi prostora): uvezena kuhinja ovog projekta staje tačno uz zidove
      g.set_attribute("mist", "osnova", JSON.generate({ "zid" => "A", "pocetak" => [p[0][0] + pom[0], p[0][1] + pom[1], 0], "pravac" => d[0], "normala" => n[0] }))
      model.commit_operation
      # kamera gleda čeoni zid (tako analiza prostora prepoznaje uloge zidova), prostor ostaje izabran
      c = Geom::Point3d.new(((x0 + x1) / 2 + pom[0]).cm, ((y0 + y1) / 2 + pom[1]).cm, 160.cm)
      dub = [x1 - x0, y1 - y0].max
      oko = Geom::Point3d.new(c.x, c.y - (dub * 1.3).cm, (h * 0.75).cm)
      model.active_view.camera = Sketchup::Camera.new(oko, Geom::Point3d.new(c.x, c.y, (h * 0.4).cm), Z_AXIS)
      model.selection.clear; model.selection.add(g)
      model.active_view.zoom(g)
      @dlg.execute_script("window.mistProstorNacrtan && window.mistProstorNacrtan(#{JSON.generate(paket['id'].to_s)})") if @dlg
    rescue StandardError => e
      model.abort_operation if model
      MiSt::Kuhinja.poruka_su("Skica prostora nije nacrtana:\n#{e.message}")
    end

    def uvezi_sa_githuba
      lista = (github("/contents/projekti") || []).select { |f| f["name"].to_s.end_with?(".mist") }
      return MiSt::Kuhinja.poruka_su("Na GitHub-u još nema projekata (fascikla projekti/).") if lista.empty?
      paketi = lista.first(60).map { |f| [f, JSON.parse(github("/contents/projekti/#{URI.encode_www_form_component(f['name'])}", :get, nil, true))] }
      paketi = paketi.select { |_, p| p["model"] && p["model"]["elementi"] }     # kupci (bez modela) se ne uvoze – samo kuhinje i garderoberi
      return MiSt::Kuhinja.poruka_su("Na GitHub-u još nema kuhinje ni garderobera sa rasporedom.") if paketi.empty?
      imena = paketi.each_with_index.map { |(f, p), i| pr = p["projekat"] || {}; "#{i + 1}. #{[pr['kupacNaziv'], pr['naziv']].compact.join(' – ').then { |t| t.empty? ? f['name'] : t }} (#{(p['sacuvano'] || '')[0, 10]})".tr("|", "/") }
      izbor = UI.inputbox(["Projekat"], [imena.first], [imena.join("|")], "Uvezi projekat sa GitHub-a")
      return unless izbor
      uvezi_paket(paketi[imena.index(izbor[0])][1])
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Uvoz sa GitHub-a nije uspeo:\n#{e.message}")
    end


    # ---------- ceo SketchUp model uz projekat (GitHub: skp/<id>.skp) – na drugom računaru „⬇ Uvezi u SketchUp“ ubacuje isti model ----------
    # folder Documents (i kad je premešten na OneDrive) → Documents\MiSt\modeli
    def folder_modela
      doc = nil
      if Sketchup.platform == :platform_win
        begin
          require 'win32/registry'
          Win32::Registry::HKEY_CURRENT_USER.open('Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders') { |r| doc = r['Personal'] }
          doc = doc.to_s.gsub(/%([^%]+)%/) { ENV[$1].to_s }.force_encoding('UTF-8') if doc
        rescue StandardError
          doc = nil
        end
      end
      doc = File.join(Dir.home, "Documents") if doc.to_s.empty? || !File.directory?(doc)
      f = File.join(doc, "MiSt", "modeli")
      FileUtils.mkdir_p(f)
      f
    end

    # model koji nikad nije sačuvan: sačuva se sam u Documents\MiSt\modeli\<ime projekta>.skp (bez pitanja; postojeći fajl se ne prepisuje)
    def sacuvaj_nesacuvan(model, naziv)
      ime = naziv.to_s.gsub(/[\\\/:*?"<>|]/, " ").strip.squeeze(" ")
      ime = "MiSt model" if ime.empty?
      f = folder_modela
      put = File.join(f, "#{ime}.skp")
      n = 2
      while File.exist?(put)
        put = File.join(f, "#{ime} (#{n}).skp")
        n += 1
      end
      raise "Model nije sačuvan u #{put}." unless model.save(put)
      put
    end

    def posalji_skp(arg)
      j = arg.to_s.start_with?("{") ? JSON.parse(arg.to_s) : { "id" => arg.to_s }   # aplikacija šalje { id, naziv } (stara samo id)
      id = j["id"].to_s
      raise "Neispravan projekat." unless id =~ /\A[\w-]+\z/
      model = Sketchup.active_model
      naziv = j["naziv"].to_s.empty? ? model.title.to_s : j["naziv"].to_s
      model.set_attribute("mist", "skp_id", id)                    # model zna svoj projekat
      sacuvaj_nesacuvan(model, naziv) if model.path.to_s.empty?   # nov model (bez fajla): SketchUp ne pravi kopiju dok nije sačuvan
      put = File.join(Dir.tmpdir, "mist_#{id}.skp")
      model.save_copy(put)
      podaci = File.binread(put)
      File.delete(put) rescue nil
      raise "Model je veći od 60 MB – GitHub ga ne prima (očistite model: Window → Model Info → Statistics → Purge Unused)." if podaci.bytesize > 60 * 1024 * 1024
      gput = "/contents/skp/#{id}.skp"
      staro = (github(gput) rescue nil)
      github(gput, :put, { message: "MiSt SketchUp model: #{naziv}", content: Base64.strict_encode64(podaci), sha: staro.is_a?(Hash) ? staro["sha"] : nil }.compact)
      mput = "/contents/skp/#{id}.json"                    # naziv i datum za listu u meniju „Preuzmi model…“
      mstaro = (github(mput) rescue nil)
      meta = JSON.generate({ "naziv" => naziv, "sacuvano" => Time.now.utc.iso8601, "vel" => podaci.bytesize })
      github(mput, :put, { message: "MiSt SketchUp model (naziv): #{naziv}", content: Base64.strict_encode64(meta), sha: mstaro.is_a?(Hash) ? mstaro["sha"] : nil }.compact) rescue nil
      @dlg.execute_script("window.mistSkpPoslat && window.mistSkpPoslat(#{JSON.generate(id)}, #{podaci.bytesize})") if @dlg
    rescue StandardError => e
      if @dlg then @dlg.execute_script("window.mistSkpPoslat && window.mistSkpPoslat(#{JSON.generate(id.to_s)}, 0, #{JSON.generate(e.message)})")
      else MiSt::Kuhinja.poruka_su("Model nije poslat:\n#{e.message}") end
    end

    def uvezi_skp(json)
      j = JSON.parse(json)
      id, naziv = j["id"].to_s, j["naziv"].to_s
      raise "Neispravan projekat." unless id =~ /\A[\w-]+\z/
      podaci = github("/contents/skp/#{id}.skp", :get, nil, true)
      raise "Na GitHub-u nema SketchUp modela za ovaj projekat.\nNa računaru gde je nacrtan otvorite projekat → Ponuda → „💾 Sačuvaj izmene“." unless podaci
      put = File.join(Dir.tmpdir, "mist_uvoz_#{id}.skp")
      File.binwrite(put, podaci)
      model = Sketchup.active_model
      model.start_operation("Konfirmator: uvoz modela sa GitHub-a", true)
      defn = model.definitions.load(put)
      defn.name = model.definitions.unique_name(naziv.empty? ? "MiSt model" : naziv) rescue nil
      inst = model.active_entities.add_instance(defn, Geom::Transformation.new)
      inst.set_attribute("mist", "skp_projekat", id)
      model.materials.select { |x| kant_materijal?(x) }.each { |x| obelezi_traku(x) }   # stariji modeli: natpisi na trakama
      oznaci_ivice(model)
      model.commit_operation
      File.delete(put) rescue nil
      model.active_view.zoom(inst) rescue nil
      MiSt::Kuhinja.poruka_su("Model „#{naziv}“ je uvezen u SketchUp.")
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      MiSt::Kuhinja.poruka_su("Uvoz modela nije uspeo:\n#{e.message}")
    end

    # Extensions → MiSt → „Preuzmi model sa GitHub-a i ubaci u SketchUp…“: lista modela poslatih uz projekte (skp/), bez otvaranja aplikacije
    def preuzmi_model_sa_githuba
      sve = github("/contents/skp") || []
      lista = sve.select { |f| f["name"].to_s.end_with?(".skp") }
      return MiSt::Kuhinja.poruka_su("Na GitHub-u još nema SketchUp modela.\nNa računaru gde je model nacrtan otvorite u aplikaciji projekat → Ponuda → „💾 Sačuvaj izmene“.") if lista.empty?
      meta = {}
      sve.each do |f|
        next unless f["name"].to_s.end_with?(".json")
        meta[f["name"].sub(/\.json\z/, "")] = (JSON.parse(github("/contents/skp/#{URI.encode_www_form_component(f['name'])}", :get, nil, true)) rescue {})
      end
      stavke = lista.map do |f|
        id = f["name"].sub(/\.skp\z/, ""); m = meta[id] || {}
        [id, m["naziv"].to_s.empty? ? id : m["naziv"].to_s, m["sacuvano"].to_s[0, 10], (f["size"].to_f / 1048576).round(1)]
      end
      stavke.sort_by! { |s| s[2] }.reverse!
      imena = stavke.each_with_index.map { |s, i| "#{i + 1}. #{s[1]} (#{[s[2], "#{s[3]} MB"].reject(&:empty?).join(', ')})".tr("|", "/") }
      izbor = UI.inputbox(["Model"], [imena.first], [imena.join("|")], "Preuzmi model sa GitHub-a i ubaci u SketchUp")
      return unless izbor
      s = stavke[imena.index(izbor[0])]
      uvezi_skp(JSON.generate({ "id" => s[0], "naziv" => s[1] }))
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Preuzimanje modela nije uspelo:\n#{e.message}")
    end

    def uvezi_iz_fajla
      put = UI.openpanel("Izaberi projekat Konfirmator", nil, "Konfirmator projekat (*.mist;*.json)|*.mist;*.json||")
      return unless put
      uvezi_paket(JSON.parse(File.read(put, encoding: "UTF-8")))
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Uvoz nije uspeo:\n#{e.message}")
    end

    # ---------- uvoz u model ----------
    # mesto: transformacija kuhinje sa kliknute anker tačke; bez nje nov uvoz prvo traži klik (izmena postojeće kuhinje ne pita)
    def uvezi_paket(paket, mesto = nil)
      m = paket["model"]
      raise "Projekat još nema raspored (u aplikaciji izaberite raspored i dezene)." unless m && m["elementi"]
      model = Sketchup.active_model
      pr = paket["projekat"] || {}
      vrsta = m["ploce"] ? "projekat" : pr["vrsta"] == "garderober" ? "garderober" : "kuhinja"
      naziv = [pr["kupacNaziv"], pr["naziv"]].compact.map(&:to_s).reject(&:empty?).join(" – ")
      naziv = vrsta.capitalize if naziv.empty?
      pid = (paket["projekat"] || {})["id"].to_s
      zidovi = (m["zidovi"] || []).map { |z| [z["kljuc"], z] }.to_h
      koren = (paket["zameni"] && !pid.empty?) ? nadji_koren(pid) : nil
      postojao = !koren.nil?
      unless postojao || mesto
        if paket["zameni"]                            # izmena iz aplikacije, a kuhinja (još) nije u modelu
          if @anker_alat && @anker_alat.pid == pid then @anker_alat.novi_paket(paket) else javi_projekte_u_modelu end
          return
        end
        return pokreni_anker(paket)
      end
      # izmena: otvorena grupa se zatvori pa posle ponovo otvori – dok je otvorena, SketchUp mere vodi u svetu, pa bi delovi pomerene kuhinje otišli na pogrešno mesto
      otvoreno = postojao ? (model.active_path || []).to_a : []
      @tiho = true
      begin model.active_path = nil rescue nil end
      model.start_operation(postojao ? "Konfirmator: izmena kuhinje" : "Konfirmator: uvoz kuhinje", true)
      @bez_teksture = []
      mats = materijali(model, m)
      broj = 0
      ispravi_godove(model)                          # ploče iz ranijeg dodatka: god kao u aplikaciji, na mestu (30.12.)
      definicije = postojece_definicije(model)       # isti delovi = ista komponenta (kopije), i sa delovima koji su već u modelu
      # jedinice modela: svaki korpus (ili ceo stub sa svoja tri korpusa) – potpis = sadržaj; izmena iz aplikacije menja samo jedinice čiji se potpis promenio
      jedinice = []
      m["elementi"].each do |el|
        id = el["zajednicka"] ? "grupa|#{el['grupa']}" : el["grupa"] ? "stub|#{el['zid']}|#{el['kljuc'] || el['grupa']}" : "el|#{el['zid']}|#{el['kljuc'] || el['naziv']}"
        j = jedinice.find { |x| x[:id] == id }
        if j then j[:elementi] << el else jedinice << { id: id, elementi: [el] } end
      end
      # oblik = sadržaj bez položaja duž zida; poz = zid + x. Izmena iz aplikacije: isti oblik na drugom mestu se samo POMERI,
      # promenjen oblik se ponovo nacrta, a sve ostalo (i položaj cele kuhinje) ostaje kako jeste.
      jedinice.each do |x|
        x0 = x[:elementi][0]["x"].to_f
        x[:potpis] = Digest::MD5.hexdigest(JSON.generate(x[:elementi]))
        # zbirna grupa (cokle, radne ploče, deko lajsne) ide preko više zidova: u oblik ulazi i položaj tih zidova
        zbirna = x[:elementi][0]["zajednicka"] ? x[:elementi].map { |el| q = zidovi[el["zid"]] || {}; [q["pocetak"], q["pravac"], q["normala"]] }.uniq : []
        x[:oblik] = Digest::MD5.hexdigest(JSON.generate(x[:elementi].map { |el| el.merge("x" => (el["x"].to_f - x0).round(2)) } + zbirna))
        z = zidovi[x[:elementi][0]["zid"]] || {}
        x[:poz] = JSON.generate([z["pocetak"], z["pravac"], z["normala"], x0.round(2)])
      end
      zadrzano = 0
      pomereno = 0
      if koren                                       # samo izmene: nepromenjene ostaju, pomerene se pomere, promenjene i suvišne se brišu
        ents = entiteti_korena(koren)
        postojece = ents.grep(Sketchup::Group).group_by { |g| g.get_attribute("mist", "id").to_s }
        za_brisanje = []
        crtaj = []
        jedinice.each do |jed|
          g, *duplikati = postojece.delete(jed[:id]) || []
          za_brisanje.concat(duplikati)
          if g && g.get_attribute("mist", "oblik").to_s == jed[:oblik]
            stara = g.get_attribute("mist", "poz").to_s
            if stara != jed[:poz]
              g.transform!(transformacija_poz(jed[:poz]) * transformacija_poz(stara).inverse)
              g.set_attribute("mist", "poz", jed[:poz])
              pomereno += 1
            else
              zadrzano += 1
            end
            g.set_attribute("mist", "potpis", jed[:potpis])
          else
            za_brisanje << g if g
            crtaj << jed
          end
        end
        postojece.each { |id, grupe| za_brisanje.concat(grupe) unless id.empty? }   # jedinice kojih više nema (grupe koje je korisnik sam dodao ostaju)
        unless za_brisanje.empty?
          ents.erase_entities(za_brisanje)
        end
        jedinice = crtaj
      else
        koren = model.entities.add_group
        koren.set_attribute("mist", "projekat_id", pid)
        koren.name = "MiSt #{vrsta} – #{naziv}"
        ents = koren.entities
      end
      if m["ploce"]                                  # projekat uvezen iz SketchUp-a: ploče sa svojim oblikom i položajem
        broj = nacrtaj_ploce(ents, m, mats, definicije)
        jedinice = []
      end
      jedinice.each do |jed|
        z0 = zidovi[jed[:elementi][0]["zid"]] || { "pocetak" => [0, 0], "pravac" => [1, 0], "normala" => [0, 1] }
        stub = jed[:elementi][0]["grupa"]
        roditelj = nil
        if stub                                      # Stub: jedna grupa „Stub …“, u njoj tri korpusa (svaki svoja grupa sa frontovima)
          roditelj = ents.add_group
          roditelj.name = stub.to_s
          roditelj.set_attribute("mist", "vrsta", jed[:elementi][0]["zajednicka"] ? "zbirna" : "stub")
          roditelj.set_attribute("mist", "kljuc", jed[:elementi][0]["kljuc"].to_s) if jed[:elementi][0]["kljuc"]
          roditelj.set_attribute("mist", "id", jed[:id]); roditelj.set_attribute("mist", "potpis", jed[:potpis])
          roditelj.set_attribute("mist", "oblik", jed[:oblik]); roditelj.set_attribute("mist", "poz", jed[:poz])
        end
        jed[:elementi].each do |el|
          z = zidovi[el["zid"]] || z0
          g = (roditelj ? roditelj.entities : ents).add_group
          g.name = el["naziv"].to_s
          g.set_attribute("mist", "vrsta", el["deoStuba"] ? "stub_#{el['deoStuba']}" : "korpus")
          unless stub
            g.set_attribute("mist", "kljuc", el["kljuc"].to_s) if el["kljuc"]          # korpus: zid:red:indeks
            g.set_attribute("mist", "id", jed[:id]); g.set_attribute("mist", "potpis", jed[:potpis])
            g.set_attribute("mist", "oblik", jed[:oblik]); g.set_attribute("mist", "poz", jed[:poz])
          end
          fioke = {}                                 # svaka fioka je grupa u korpusu: kutija (prednja, zadnja, bočne, dno) + front fioke
          el["delovi"].each do |d|
            cilj = g
            if d["fioka"]
              cilj = fioke[d["fioka"]] ||= begin
                fg = g.entities.add_group
                fg.name = d["fioka"] == "ispod rerne" ? "Fioka ispod rerne" : "Fioka #{d['fioka']}"
                fg.set_attribute("mist", "vrsta", "fioka")
                fg
              end
            end
            ploca(cilj.entities, d, el["x"].to_f, z, mats, definicije)
            broj += 1
          end
        end
      end
      bez_slika = paket.reject { |k, _| k == "slike" }
      koren.set_attribute("mist", "paket", JSON.generate(bez_slika))
      model.set_attribute("mist", "ponuda", JSON.generate(paket["ponuda"])) if paket["ponuda"]
      model.set_attribute("mist", "projekat_id", (paket["projekat"] || {})["id"].to_s)
      javi_bez_teksture
      oznaci_ivice(model)
      koren.transformation = mesto unless postojao          # samo pri prvom uvozu: anker tačka; izmena nikad ne pomera kuhinju
      model.commit_operation
      unless otvoreno.empty?
        begin model.active_path = otvoreno.all?(&:valid?) ? otvoreno : put_do_korena(koren) rescue nil end
      end
      @tiho = false
      if postojao
        puts "Konfirmator: izmena – nepromenjeno #{zadrzano}, pomereno #{pomereno}, ponovo nacrtano #{jedinice.size}"
        izaberi_korpus(paket["izaberi"]) if paket["izaberi"]
      elsif paket["zameni"]
        begin model.active_path = [koren] rescue nil end
        izaberi_korpus(paket["izaberi"]) if paket["izaberi"]
        javi_projekte_u_modelu
      else
        javi_projekte_u_modelu
        begin model.active_path = [koren] rescue nil end  # kuhinja je otvorena: klik bira korpus (grupu), ne celu kuhinju
        MiSt::Kuhinja.poruka_su("Uvezen#{vrsta == 'kuhinja' ? 'a' : ''} #{vrsta} „#{naziv}“: #{m['elementi'].size} elemenata, #{broj} ploča.\nKlik na korpus u modelu bira ga i u aplikaciji Konfirmator (korak 4).\nIzmene iz aplikacije se crtaju od iste anker tačke.\nOpenCutList: Extensions → OpenCutList → Lista (materijali i kantovi su podešeni).")
      end
    rescue StandardError => e
      model.abort_operation if model
      MiSt::Kuhinja.poruka_su("Uvoz nije uspeo:\n#{e.message}")
      javi_projekte_u_modelu
    ensure
      @tiho = false
    end

    # materijali: ploče (dezeni, debljina) i kantovi – sa atributima za OpenCutList i cenama (atribut „mist“)
    def materijali(model, m)
      out = {}
      (m["materijali"] || {}).each do |kljuc, d|
        next unless d
        out[kljuc] = ploca_materijal(model, d, kljuc)
      end
      # kantovi: novi format { ime => { vrsta, debljina, sirina, rolna, cena, slika } }, stari: { kljuc => ime }
      (m["kantovi"] || {}).each do |kljuc, v|
        ime, k = v.is_a?(Hash) ? [kljuc, v] : [v, { "vrsta" => v.to_s =~ /PVC/ ? "PVC" : "ABS", "debljina" => v.to_s =~ /PVC/ ? 0.5 : 2, "sirina" => v.to_s =~ /radna/ ? 42 : 22 }]
        out[ime] = kant_materijal(model, ime, k)
      end
      out
    end

    # Kant traka kao OpenCutList materijal – isti zapis kao korisnikov uzor „ABS Drvo dezen“ (.skm):
    # tip 4 (edge), debljina i širina „2 mm“ / „22 mm“, dužina rolne „75 m“, cena po metru, bez smera dezena i dodataka.
    def broj_mm(v) f = v.to_f; f == f.round ? f.round.to_s : f.round(2).to_s end

    # Dezen kao OpenCutList materijal – isti zapis kao tvoji .skm (folder SKM_Dezeni): ime „šifra - naziv“, tip 2 (ploča),
    # debljina, format table, cena po m², gustina, opis i link; tekstura = slika dezena (GitHub, 1024 px).
    def ploca_materijal(model, d, kljuc = nil)
      ime = "#{d['sifra']} - #{d['naziv']}".sub(/\A - /, "").strip[0, 120]
      mat = model.materials[ime] || model.materials.add(ime)
      tekstura(mat, d["slika"]) if d["slika"]
      deb = (d["debljina"].to_f * 10).round(1)
      tabla = d["tabla"].is_a?(Array) && d["tabla"].size == 2 ? "#{d['tabla'][0].to_i} mm x #{d['tabla'][1].to_i} mm" : ""
      grain = d.key?("grain") ? d["grain"].to_i == 1 : !%w[korpus hdf].include?(kljuc.to_s)
      cena = d["cena"].to_f
      {
        "type" => OCL_PLOCA,
        "thickness" => "0", "std_thicknesses" => "#{broj_mm(deb)} mm", "std_sizes" => tabla,
        "std_prices" => JSON.generate([{ "val" => cena > 0 ? "#{broj_mm(cena)} #{d['jedinica'].to_s == "m" ? "$_m" : "$_m2"}" : "", "dim" => nil }]),   # kao tvoji .skm: radna ploča po metru, ostalo po m²
        "std_volumic_masses" => JSON.generate([{ "val" => d["gustina"].to_f > 0 ? broj_mm(d["gustina"]) : "", "dim" => nil }]),
        "std_cut_prices" => JSON.generate([{ "val" => "", "dim" => nil }]),
        "std_lengths" => "", "std_widths" => "", "std_sections" => "",
        "grained" => grain, "edge_decremented" => false, "raw_estimated" => true,
        "length_increase" => "0", "width_increase" => "0", "thickness_increase" => "0", "multiplier_coefficient" => 1.0,
        "description" => d["opis"].to_s.empty? ? "#{d['naziv']} (#{d['sifra']}) – #{broj_mm(deb)} mm" : d["opis"].to_s,
        "url" => d["url"].to_s
      }.each { |a, v| mat.set_attribute(OCL, a, v) }
      if kljuc.to_s == "staklo"                        # staklena vrata visećih: providno
        mat.color = Sketchup::Color.new(190, 215, 225)
        mat.alpha = 0.4
      end
      if d["tip"].to_s == "alu"                         # gola profil: okov po metru, ne ploča za krojenje
        mat.set_attribute(OCL, "type", OCL_OKOV)
        mat.color = Sketchup::Color.new(d["boja"].to_s) if d["boja"].to_s =~ /\A#\h{6}\z/
      end
      mat.set_attribute(OCL, "uuid", SecureRandom.uuid) if mat.get_attribute(OCL, "uuid").to_s.empty?
      mat.set_attribute("mist", "vrsta", "ploca")
      mat.set_attribute("mist", "sifra", d["sifra"].to_s)
      mat.set_attribute("mist", "cena", cena)
      mat.set_attribute("mist", "jedinica", d["jedinica"].to_s)
      mat.set_attribute("mist", "debljina", deb)
      mat
    end

    def kant_materijal(model, ime, k)
      mat = model.materials[ime] || model.materials.add(ime)
      cena = k["cena"].to_f
      {
        "type" => OCL_KANT,
        "thickness" => "#{broj_mm(k['debljina'] || 2)} mm",
        "std_widths" => "#{broj_mm(k['sirina'] || 22)} mm",
        "std_lengths" => "#{broj_mm(k['rolna'] || 75)} m",
        "std_prices" => JSON.generate([{ "val" => cena > 0 ? "#{broj_mm(cena)} $_m" : "", "dim" => nil }]),
        "std_thicknesses" => "", "std_sizes" => "", "std_sections" => "",
        "std_cut_prices" => JSON.generate([{ "val" => "", "dim" => nil }]),
        "std_volumic_masses" => JSON.generate([{ "val" => "", "dim" => nil }]),
        "grained" => false, "edge_decremented" => false, "raw_estimated" => false,
        "length_increase" => "0", "width_increase" => "0", "thickness_increase" => "0", "multiplier_coefficient" => 1.0,
        "description" => "MiSt: #{k['vrsta']} kant #{broj_mm(k['debljina'] || 2)} × #{broj_mm(k['sirina'] || 22)} mm#{k['sifra'] ? ", dezen #{k['sifra']}" : ''}",
        "url" => ""
      }.each { |a, v| mat.set_attribute(OCL, a, v) }
      mat.set_attribute(OCL, "uuid", SecureRandom.uuid) if mat.get_attribute(OCL, "uuid").to_s.empty?
      mat.set_attribute("mist", "vrsta", "kant")
      mat.set_attribute("mist", "cena", cena)
      mat.set_attribute("mist", "jedinica", "m")
      obelezi_traku(mat, k)                                # dezen trake + natpis „ABS 2 mm“ (trake.rb)
      mat
    end

    # posle uvoza: materijali čija slika dezena nije mogla da se skine (bez teksture se dezen ne vidi, ni posle kantice OpenCutList-a)
    def javi_bez_teksture
      lista = (@bez_teksture || []).uniq
      return if lista.empty?
      MiSt::Kuhinja.poruka_su("Slika dezena nije skinuta za:\n#{lista.join("\n")}\n\nMaterijal je napravljen, ali bez teksture. Proverite internet i ubacite ponovo (slika se tada skida opet).")
    end

    # slika dezena → tekstura materijala. Slika se skida (sa zaglavljem pregledača – neki sajtovi odbijaju zahteve bez njega),
    # proverava da je zaista slika (JPG/PNG) i čuva u kešu; ako ne uspe, materijal se pamti u @bez_teksture (poruka posle uvoza).
    def tekstura(mat, url)
      put = skini_sliku(mat, url)
      return unless put
      mat.texture = put
      mat.texture.size = 100.cm
    rescue StandardError => e
      (@bez_teksture ||= []) << "#{mat.name} (#{e.message[0, 60]})"
      nil
    end

    # vraća put do skinute slike ili nil
    def skini_sliku(mat, url)
      return unless url =~ %r{\Ahttps?://}
      put = File.join(Dir.tmpdir, "mist_#{Digest::MD5.hexdigest(url)}#{File.extname(URI(url).path)[0, 5]}")   # isti fajl za istu sliku (keš)
      slika_ok = ->(p) { File.exist?(p) && File.size(p) > 200 && (File.binread(p, 4).bytes.first(2) == [0xFF, 0xD8] || File.binread(p, 4).bytes == [0x89, 0x50, 0x4E, 0x47]) }
      File.delete(put) if File.exist?(put) && !slika_ok.(put)          # oštećen keš (npr. stranica greške umesto slike)
      unless File.exist?(put)
        adresa = url
        odg = nil
        5.times do                                       # prati preusmerenja (301/302) do slike
          u = URI(adresa)
          http = Net::HTTP.new(u.host, u.port)
          http.use_ssl = u.scheme == "https"
          http.open_timeout = 10
          http.read_timeout = 20
          zahtev = Net::HTTP::Get.new(u.request_uri, "User-Agent" => "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SketchUp", "Accept" => "image/avif,image/webp,image/png,image/jpeg,*/*")
          odg = http.request(zahtev)
          break unless odg.is_a?(Net::HTTPRedirection) && odg["location"]
          adresa = URI.join(adresa, odg["location"]).to_s
        end
        File.binwrite(put, odg.body) if odg && odg.code == "200"
        unless slika_ok.(put)
          File.delete(put) if File.exist?(put)
          (@bez_teksture ||= []) << "#{mat.name} (#{odg ? odg.code : 'bez odgovora'})"
          return
        end
      end
      put
    rescue StandardError => e
      (@bez_teksture ||= []) << "#{mat.name} (#{e.message[0, 60]})"
      nil
    end

    # jedna ploča: kvadar u koordinatama zida → grupa sa materijalom; bočne strane sa kantom dobijaju materijal kanta
    # jedna ploča = KOMPONENTA (OpenCutList prepoznaje delove za krojnu listu po komponentama).
    # Isti delovi (isti naziv, mere, materijal i kant) su ista komponenta – kopije, pa OpenCutList broji količinu.
    # Komponenta je nacrtana u svojim osama (x duž zida, y od zida, z gore), a kopija se postavlja na mesto u zidu.
    # aplikacija crta spreda (x udesno, y od zida ka napred) – to je ogledalo SketchUp osa; x koordinata se obrće
    def ogledalo(v)
      [-v[0].to_f, v[1].to_f, *(v[2..] || [])]   # x se obrće: front ostaje ka +Y (kao ranije), a „desno“ iz aplikacije je desno gledano spreda
    end

    # ---------- god ploče (30.12.) ----------
    # Slike dezena imaju god levo-desno, a SketchUp ih na komponentu lepi po njenoj crvenoj (X) osi; i OpenCutList kroji god po X osi.
    # Zato je X osa SVAKE ploče smer goda, a Z osa debljina. Ranije je X bila „duž zida“, pa je uspravan god u modelu ležao vodoravno.
    # Isto pravilo kao osaGoda u aplikaciji (model3d.js): 0 = duž zida, 1 = od zida ka prostoru, 2 = naviše. d = mere (cm) u osama zida.
    def osa_goda(tip, naziv, pravac, d, mat)
      deb = d.index(d.min)
      vod = pravac.to_s == "h"
      osa = if tip.to_s == "radna" || (deb == 2 && naziv =~ /lajsna/i && pravac.to_s != "v") then d[0] >= d[1] ? 0 : 1
            elsif deb == 2 then vod ? 0 : 1
            elsif deb.zero? then vod ? 1 : 2
            else vod ? 0 : 2
            end
      osa = ([0, 1, 2] - [deb]).max_by { |i| d[i] } if osa == deb
      return osa if tip.to_s == "radna"
      druga = ([0, 1, 2] - [deb, osa]).first
      t = mat ? mat.get_attribute(OCL, "std_sizes").to_s.scan(/\d+/).map(&:to_f).first(2).sort : []
      t = [2070.0, 2800.0] unless t.size == 2 && t[0] > 0       # po godu ne staje na tablu, a okrenuto staje: krojna lista je okreće
      a, b = d[osa] * 10.0, d[druga] * 10.0
      (a > t[1] + 0.05 || b > t[0] + 0.05) && b <= t[1] + 0.05 && a <= t[0] + 0.05 ? druga : osa
    end

    def mere_po_osama(df)
      t = df.entities.grep(Sketchup::Face).flat_map { |f| f.outer_loop.vertices.map(&:position) }
      return nil if t.empty?
      [X_AXIS, Y_AXIS, Z_AXIS].map { |o| r = t.map { |q| (q - ORIGIN) % o }; ((r.max - r.min).to_f * 2.54).round(2) }
    end

    # okretanje zapamćeno na komponenti: stare ose (zid) → nove (god), ili nil kad su iste
    def okret_goda(df)
      osa, deb = df.get_attribute("mist", "god_x").to_s.split(",").map(&:to_i)
      return nil if deb.nil? || (osa.zero? && deb == 2)
      ose = [X_AXIS, Y_AXIS, Z_AXIS]
      Geom::Transformation.axes(ORIGIN, ose[osa], ose[deb] * ose[osa], ose[deb]).inverse
    end

    # Komponenta nacrtana u osama zida dobija X = god, Z = debljina. Vraća okretanje (stare → nove ose), ili nil ako se ništa ne menja.
    def okreni_po_godu(df, mat, naziv)
      return nil if df.get_attribute("mist", "god_x")
      d = mere_po_osama(df)
      return nil unless d
      deb = d.index(d.min)
      osa = osa_goda(df.get_attribute("mist", "mat"), naziv, df.get_attribute("mist", "pravac"), d, mat)
      df.set_attribute("mist", "god_x", "#{osa},#{deb}")
      r = okret_goda(df)
      return nil unless r
      df.entities.transform_entities(r, df.entities.to_a)
      velike = df.entities.grep(Sketchup::Face).sort_by { |f| -f.area }.first(2)
      df.entities.grep(Sketchup::Face).each do |f|               # slike na površinama: ploča po godu, traka po dužini ivice
        m = f.material
        next unless m && m.texture
        t = f.outer_loop.vertices.map(&:position)
        iv = f.outer_loop.edges.max_by(&:length)
        u = velike.include?(f) ? X_AXIS : iv.line[1]
        begin
          f.position_material(m, [t[0], [0, 0], t[0].offset(u, m.texture.width), [1, 0]], true)
        rescue StandardError
          nil
        end
      end
      r
    end

    # OpenCutList sam proglasi dužu stranu za dužinu (i god) – kad god ide po kraćoj, komponenti se zaključa osa
    def zakljucaj_god(df, mat)
      d = mere_po_osama(df)
      return unless d
      treba = d[0] < d[1] - 0.005 && (mat.nil? || mat.get_attribute(OCL, "grained") != false)
      if treba
        return if df.get_attribute(OCL, "orientation_locked_on_axis") == true
        df.set_attribute(OCL, "orientation_locked_on_axis", true)
        df.set_attribute("mist", "god_zakljucan", 1)
      elsif df.get_attribute("mist", "god_zakljucan")
        df.set_attribute(OCL, "orientation_locked_on_axis", false)
        df.delete_attribute("mist", "god_zakljucan")
      end
    end

    # Ploče uvezene ranijim dodatkom: ose se okrenu na mestu. Položaj, mere, trake i sve ručne izmene ostaju; menja se samo smer goda.
    # Poziva se u okviru započete izmene. Vraća broj popravljenih vrsta ploča.
    def ispravi_godove(model)
      n = 0
      model.definitions.to_a.each do |df|
        next if df.image? || df.get_attribute("mist", "god_x") || df.get_attribute("mist", "mat").to_s.empty?
        next if df.entities.grep(Sketchup::Face).size < 6
        kopije = df.instances
        mat = kopije.map(&:material).compact.first
        stara = df.get_attribute("mist", "kljuc_def").to_s
        r = okreni_po_godu(df, mat, df.name.to_s)
        if r
          nazad = r.inverse
          kopije.each do |i|
            zakljucana = i.locked?
            i.locked = false if zakljucana
            i.transformation = i.transformation * nazad
            i.locked = true if zakljucana
          end
          n += 1
        end
        df.set_attribute("mist", "kljuc_def", "#{stara}|god#{df.get_attribute('mist', 'god_x').to_i}") unless stara.empty?
        zakljucaj_god(df, mat)
      end
      n
    end

    def popravi_godove
      model = Sketchup.active_model
      return MiSt::Kuhinja.poruka_su("U modelu nema ploča iz aplikacije Konfirmator.") if model.definitions.none? { |d| d.get_attribute("mist", "mat") }
      model.start_operation("Konfirmator: ispravi smer godova", true)
      begin model.active_path = nil rescue nil end
      n = ispravi_godove(model)
      model.commit_operation
      MiSt::Kuhinja.poruka_su(n.zero? ? "Godovi su već ispravni." : "Ispravljen smer goda: #{n} vrsta ploča.\nPoložaj, mere i trake nisu menjani. OpenCutList: pustite listu ponovo.")
    rescue StandardError => e
      model.abort_operation if model
      MiSt::Kuhinja.poruka_su("Ispravka godova nije uspela: #{e.message}")
    end

    # kosa ploča (viseći ispod kosine): d["kos"] = [z dole levo, z gore levo, z dole desno, z gore desno];
    # d["mera"] = stvarne mere kad ploča leži ukoso (vrh, lajsna) – komponenta je u osama ploče, pa OpenCutList čita pravu dužinu
    def kosa_ploca(ents, d, ex, z, mats, definicije)
      x0, x1, y0, y1, _z0, _z1 = d["box"].map(&:to_f)
      ld, lg, dd, dg = d["kos"].map(&:to_f)
      po, pr, no = ogledalo(z["pocetak"].map(&:to_f)), ogledalo(z["pravac"].map(&:to_f)), ogledalo(z["normala"].map(&:to_f))
      ugao = d["mera"] ? Math.atan2(dd - ld, x1 - x0) : 0.0
      c, s = Math.cos(ugao), Math.sin(ugao)
      tacke = [[0, 0], [x1 - x0, dd - ld], [x1 - x0, dg - ld], [0, lg - ld]].map { |a, b| [a * c + b * s, b * c - a * s] }   # ravan zida, u osama ploče
      mx, mz = tacke.map(&:first).min, tacke.map(&:last).min
      tacke = tacke.map { |a, b| [(a - mx).round(3), (b - mz).round(3)] }
      dim = [tacke.map(&:first).max, y1 - y0, tacke.map(&:last).max].map { |v| v.round(2) }
      naziv = d["naziv"].to_s.strip
      kljuc = [naziv, dim, tacke, d["mat"], (d["kant"] || {}).values_at("d1", "d2", "s1", "s2"), "k1", *(d["pravac"] == "h" ? ["h"] : [])].to_s + "|god#{osa_goda(d['mat'], naziv, d['pravac'], dim, mats[d['mat']])}"
      defn = definicije[kljuc] ||= begin
        df = Sketchup.active_model.definitions.add(naziv)
        lice = df.entities.add_face(tacke.map { |a, b| [a.cm, 0, b.cm] })
        lice.reverse! if lice.normal.y < 0
        lice.pushpull(dim[1].cm)
        kant(df, d, dim, [1, 0], [0, -1], mats, true)
        df.set_attribute("mist", "mat", d["mat"].to_s)
        df.set_attribute("mist", "pravac", d["pravac"].to_s) if %w[h v].include?(d["pravac"].to_s)
        df.set_attribute("mist", "kljuc_def", kljuc)
        df.set_attribute("mist", "ocl", 1)
        okreni_po_godu(df, mats[d["mat"]], naziv)
        df
      end
      px, pz = x0 + mx * c - mz * s, ld + mx * s + mz * c       # početak ploče nazad u osama zida
      pocetak = Geom::Point3d.new((po[0] + pr[0] * (ex + px) + no[0] * y1).cm, (po[1] + pr[1] * (ex + px) + no[1] * y1).cm, pz.cm)
      tr = Geom::Transformation.axes(pocetak, Geom::Vector3d.new(pr[0] * c, pr[1] * c, s), Geom::Vector3d.new(-no[0], -no[1], 0), Geom::Vector3d.new(-pr[0] * s, -pr[1] * s, c))
      mat = mats[d["mat"]]
      zakljucaj_god(defn, mat)
      ok = okret_goda(defn)
      inst = ents.add_instance(defn, ok ? tr * ok.inverse : tr)
      inst.material = mat if mat
      inst
    end

    # tačke obrisa stranice [y od prednje ivice, z od donje]; usek = [z dole, z gore, dubina]
    def profil_useka(dim, useci)
      t = [[0.0, 0.0]]
      useci.each do |a, b, dub|
        t.push([0.0, a], [dub, a], [dub, [b, dim[2]].min])
        t.push([0.0, b]) if b < dim[2] - 0.01
      end
      t.push([0.0, dim[2]]) if useci.last[1] < dim[2] - 0.01
      t.push([dim[1], dim[2]], [dim[1], 0.0])
    end

    # tačke obrisa ploče [x od leve ivice, y od prednje ivice]; zadnja ivica (y = dim[1]) sa usecima
    # napred = [od, do, dubina]: usek u prednjem uglu ploče (L ugaoni)
    def obris_izreza(dim, izrezi, napred = nil)
      t = if napred.nil? then [[0.0, 0.0], [dim[0], 0.0]]
          elsif napred[0] <= 0.01 then [[0.0, napred[2]], [napred[1], napred[2]], [napred[1], 0.0], [dim[0], 0.0]]
          else [[0.0, 0.0], [napred[0], 0.0], [napred[0], napred[2]], [dim[0], napred[2]]]
          end
      t.push([dim[0], dim[1]]) if izrezi.empty? || izrezi.last[1] < dim[0] - 0.01
      izrezi.reverse.each do |a, b, dub|
        t.push([b, dim[1]]) if b < dim[0] - 0.01
        t.push([[b, dim[0]].min, dim[1] - dub], [[a, 0.0].max, dim[1] - dub])
        t.push([a, dim[1]]) if a > 0.01
      end
      t.push([0.0, dim[1]]) if izrezi.empty? || izrezi.first[0] > 0.01
      t.each_with_index.reject { |q, i| i > 0 && (q[0] - t[i - 1][0]).abs < 0.005 && (q[1] - t[i - 1][1]).abs < 0.005 }.map(&:first)
    end

    def ploca(ents, d, ex, z, mats, definicije = {})
      return kosa_ploca(ents, d, ex, z, mats, definicije) if d["kos"].is_a?(Array) && d["kos"].length == 4
      x0, x1, y0, y1, z0, z1 = d["box"].map(&:to_f)
      po, pr, no = z["pocetak"].map(&:to_f), z["pravac"].map(&:to_f), z["normala"].map(&:to_f)
      po, pr, no = ogledalo(po), ogledalo(pr), ogledalo(no)   # aplikacija: x udesno gledano spreda, y ka napred → u SketchUp-u x se obrće, pa je „desno“ i u modelu desno
      dim = [x1 - x0, y1 - y0, z1 - z0].map { |v| v.round(2) }
      naziv = d["naziv"].to_s.strip
      naziv = "ploča" if naziv.empty?
      kljuc = [naziv, dim, d["mat"], (d["kant"] || {}).values_at("d1", "d2", "s1", "s2"), "v3"]
      kljuc << "god h" if d["pravac"] == "h"                  # god okrenut u aplikaciji: posebna komponenta (dodatak 2.9.0)
      useci = (d["useci"].is_a?(Array) ? d["useci"] : []).map { |u| [u["z0"].to_f - z0, u["z1"].to_f - z0, u["dub"].to_f].map { |v| v.round(2) } }.sort
      kljuc << useci unless useci.empty?
      # usek pozadi (stub, zubić u zidu): [x od leve ivice, x do, dubina od zida]
      napred, pozadi = (d["izrezi"].is_a?(Array) ? d["izrezi"] : []).partition { |u| u["napred"] }
      napred = napred.first && [napred.first["x0"].to_f - x0, napred.first["x1"].to_f - x0, napred.first["dub"].to_f].map { |v| v.round(2) }
      izrezi = pozadi.map { |u| [u["x0"].to_f - x0, u["x1"].to_f - x0, u["dub"].to_f].map { |v| v.round(2) } }.sort
      kljuc << ["izrezi", izrezi] unless izrezi.empty?
      kljuc << ["napred", napred] if napred
      if d["rot"].is_a?(Hash)                                  # letvica pod uglom: okreće se oko svoje sredine
        ug = d["rot"]["u"].to_f * Math::PI / 180.0
        cx, cy, co, si = d["rot"]["cx"].to_f, d["rot"]["cy"].to_f, Math.cos(ug), Math.sin(ug)
        px, py = x0 - cx, y1 - cy
        rx, ry = cx + px * co - py * si, cy + px * si + py * co
      end
      kljuc = "#{kljuc}|god#{osa_goda(d['mat'], naziv, d['pravac'], dim, mats[d['mat']])}"   # X osa = god (30.12.)
      defn = definicije[kljuc] ||= begin
        model = Sketchup.active_model
        df = model.definitions.add(naziv)
        if napred || !izrezi.empty?                            # obris odozdo (lokalna z = 0) sa usecima na zadnjoj ivici, izvučen za debljinu
          lice = df.entities.add_face(*obris_izreza(dim, izrezi, napred).map { |x, y| [x.cm, y.cm, 0] })
          lice.reverse! if lice.normal.z > 0
          lice.pushpull(-dim[2].cm)
        elsif useci.empty?
          lice = df.entities.add_face([0, 0, 0], [dim[0].cm, 0, 0], [dim[0].cm, dim[1].cm, 0], [0, dim[1].cm, 0])
          lice.reverse! if lice.normal.z > 0
          lice.pushpull(-dim[2].cm)
        else                                                   # stranica sa usecima za gola lajsnu: obris spreda (lokalna y = 0) sa zarezima, izvučen za debljinu
          lice = df.entities.add_face(*profil_useka(dim, useci).map { |y, v| [0, y.cm, v.cm] })
          lice.reverse! if lice.normal.x > 0
          lice.pushpull(-dim[0].cm)
        end
        # dezen ploče ide na komponentu (instancu), ne na površine – tako ga OpenCutList i Paint Bucket menjaju; površine kanta nose kant
        kant(df, d, dim, [1, 0], [0, -1], mats)                # kant u osama komponente (lokalna y ide od prednje ivice ka zidu)
        df.set_attribute("mist", "mat", d["mat"].to_s)
        df.set_attribute("mist", "pravac", d["pravac"].to_s) if %w[h v].include?(d["pravac"].to_s)
        df.set_attribute("mist", "kljuc_def", kljuc)
        df.set_attribute("mist", "ocl", 1)                    # dezen na komponenti (novi način)
        okreni_po_godu(df, mats[d["mat"]], naziv)
        df
      end
      ax, ay = rx || x0, ry || y1
      pocetak = Geom::Point3d.new((po[0] + pr[0] * (ex + ax) + no[0] * ay).cm, (po[1] + pr[1] * (ex + ax) + no[1] * ay).cm, z0.cm)   # prednji levi donji ugao ploče
      pr, no = [pr[0] * co + no[0] * si, pr[1] * co + no[1] * si], [no[0] * co - pr[0] * si, no[1] * co - pr[1] * si] if co
      tr = Geom::Transformation.axes(pocetak, Geom::Vector3d.new(pr[0], pr[1], 0), Geom::Vector3d.new(-no[0], -no[1], 0), Z_AXIS)   # desna orijentacija (bez ogledanja komponente)
      mat = mats[d["mat"]]
      zakljucaj_god(defn, mat)
      ok = okret_goda(defn)
      inst = ents.add_instance(defn, ok ? tr * ok.inverse : tr)
      inst.material = mat if mat
      inst
    end

    # Ploče iz aplikacije sa tačnim oblikom (izvoz3d.js): a / b = obris donjeg i gornjeg lica u osama ploče (cm), t = debljina, r = otvori,
    # k = traka po ivici obrisa, o + X + Y = položaj. X osa komponente je smer goda. Iste ploče su kopije iste komponente.
    def nacrtaj_ploce(ents, m, mats, definicije)
      gr = {}
      cekaju = (m["grupe"] || []).dup
      until cekaju.empty?                                      # nadgrupe pre svojih grupa
        sada, cekaju = cekaju.partition { |g| g["rod"].to_s.empty? || gr[g["rod"].to_s] }
        break if sada.empty?
        sada.each do |g|
          nova = (gr[g["rod"].to_s] ? gr[g["rod"].to_s].entities : ents).add_group
          nova.name = g["naziv"].to_s
          gr[g["id"].to_s] = nova
        end
      end
      m["ploce"].each do |d|
        defn = komponenta_oblika(d, mats, definicije)
        x, y = %w[X Y].map { |k| Geom::Vector3d.new(*d[k].map(&:to_f)) }
        zakljucaj_god(defn, mats[d["mat"]])
        tr = Geom::Transformation.axes(Geom::Point3d.new(*d["o"].map { |v| v.to_f.cm }), x, y, x * y)
        inst = (gr[d["g"].to_s] ? gr[d["g"].to_s].entities : ents).add_instance(defn, tr)
        inst.material = mats[d["mat"]] if mats[d["mat"]]
      end
      m["ploce"].size
    end

    def komponenta_oblika(d, mats, definicije)
      naziv = d["naziv"].to_s.strip
      naziv = "ploča" if naziv.empty?
      kljuc = [naziv, d["mat"], d["a"], d["b"], d["t"], d["r"], d["k"], "p1"].to_s
      definicije[kljuc] ||= begin
        df = Sketchup.active_model.definitions.add(naziv)
        e = df.entities
        t = d["t"].to_f
        na = ->(l, v) { l.map { |x, y| Geom::Point3d.new(x.to_f.cm, y.to_f.cm, v.cm) } }
        a = d["a"]
        b = d["b"] || a
        rupe = d["r"] || []
        [[a, 0.0, -1], [b, t, 1]].each do |obris, v, smer|     # velika lica (otvori se izbace)
          f = e.add_face(na.(obris, v))
          f.reverse! if f.normal.z * smer < 0
          rupe.each { |r| u = e.add_face(na.(r, v)); u.erase! if u && u.valid? }
        end
        strane = lambda do |dole, gore, trake|
          p, q = na.(dole, 0.0), na.(gore, t)
          p.each_index do |i|
            j = (i + 1) % p.size
            vx, vy = dole[j][0].to_f - dole[i][0].to_f, dole[j][1].to_f - dole[i][1].to_f
            begin
              lica = [e.add_face([p[i], p[j], q[j], q[i]])]
            rescue ArgumentError                               # kosa ivica koja nije u jednoj ravni: dva trougla
              lica = [e.add_face([p[i], p[j], q[j]]), e.add_face([p[i], q[j], q[i]])]
            end
            lica.compact.each do |f|
              f.reverse! if f.normal.x * vy - f.normal.y * vx < 0   # lice gleda napolje
              mk = trake && trake[i] && mats[trake[i]]
              next unless mk
              f.material = mk
              next unless mk.texture
              begin                                            # god trake ide po dužini ivice
                f.position_material(mk, [p[i], [0, 0], p[i].offset(p[j] - p[i], mk.texture.width), [1, 0]], true)
              rescue StandardError
                nil
              end
            end
          end
        end
        strane.call(a, b, d["k"])
        rupe.each { |r| strane.call(r, r, nil) }
        df.set_attribute("mist", "oblik_ploce", 1)             # god je po X osi, pa se ne piše „mat“ (to je pravilo za ploče crtane iz elemenata)
        df.set_attribute("mist", "kljuc_def", kljuc)
        df.set_attribute("mist", "ocl", 1)
        df
      end
    end

    # kant: d1/d2 = ivice duž dužine ploče, s1/s2 = ivice duž širine (isto pravilo kao krojna lista u aplikaciji)
    def kant(g, d, dim, pr, no, mats, kosa = false)
      k = d["kant"] || {}
      return if k.empty?
      ose = [Geom::Vector3d.new(pr[0], pr[1], 0), Geom::Vector3d.new(no[0], no[1], 0), Z_AXIS]
      deb = dim.each_with_index.min_by { |v, _| v }[1]
      ostale = [0, 1, 2] - [deb]
      vert = d["naziv"].to_s =~ /front|vrata|maska|deko| obloge$/ && deb != 2
      duz = vert ? 2 : ostale.max_by { |i| dim[i] }
      sir = (ostale - [duz]).first || ostale.first
      g.entities.grep(Sketchup::Face).each do |f|
        n = f.normal
        if (d["useci"].is_a?(Array) && !d["useci"].empty?) || (d["izrezi"].is_a?(Array) && !d["izrezi"].empty?)       # unutrašnjost useka se ne kantuje: samo spoljne ivice ploče
          i = [0, 1, 2].max_by { |q| (n % ose[q]).abs }
          c = [f.vertices.first.position.x, f.vertices.first.position.y, f.vertices.first.position.z][i]
          next unless c.abs < 0.01.cm || (c - dim[i].cm).abs < 0.01.cm
        end
        if kosa                                                # kosa ivica pripada osi kojoj je najbliža
          i = [0, 1, 2].max_by { |q| (n % ose[q]).abs }
          next if i == deb
          v = ose[i].clone
          v.reverse! if (n % v) < 0
          n = v
        end
        if n.parallel?(ose[sir])
          ime = n.samedirection?(ose[sir]) ? k["d1"] : k["d2"]
          smer = ose[duz]
        elsif n.parallel?(ose[duz])
          ime = n.samedirection?(ose[duz]) ? k["s1"] : k["s2"]
          smer = ose[sir]
        else
          next
        end
        m = ime && mats[ime]
        next unless m
        f.material = m
        next unless m.texture
        begin                                                  # tekstura goda kant trake ide po dužini ivice
          p0 = f.vertices.first.position
          p1 = p0.offset(smer, m.texture.width)
          f.position_material(m, [p0, [0, 0], p1, [1, 0]], true)
        rescue StandardError
          nil
        end
      end
    end

    # Popravka starih modela: dezen sa površina ploče prebacuje na komponentu, da ga OpenCutList (i kanta za boju) može promeniti.
    # Dve najveće površine nose dezen ploče; površine u tom dezenu ostaju bez boje, kant ostaje na ivicama.
    def popravi_dezene_ocl
      model = Sketchup.active_model
      defs = model.definitions.select { |d| d.get_attribute("mist", "mat") && !d.image? }
      return MiSt::Kuhinja.poruka_su("U modelu nema ploča iz aplikacije Konfirmator.") if defs.empty?
      model.start_operation("Konfirmator: dezeni za OpenCutList", true)
      n = 0
      defs.each do |df|
        lica = df.entities.grep(Sketchup::Face)
        mat = lica.sort_by { |f| -f.area }.first(2).map(&:material).compact.first
        next unless mat
        lica.each { |f| f.material = nil if f.material == mat }
        df.instances.each { |i| i.material ||= mat }
        df.set_attribute("mist", "ocl", 1)
        n += 1
      end
      model.commit_operation
      MiSt::Kuhinja.poruka_su("Popravljeno ploča (vrsta): #{n}.\nSada OpenCutList menja dezen i teksturu se vidi u modelu.")
    rescue => e
      model.abort_operation if model
      MiSt::Kuhinja.poruka_su("Popravka nije uspela: #{e.message}")
    end

    # ---------- slanje na GitHub (projekat uvezen u ovaj model) ----------
    def posalji_na_github
      model = Sketchup.active_model
      koren = svi_koreni.find { |g| g.get_attribute("mist", "paket") }
      return MiSt::Kuhinja.poruka_su("U modelu nema kuhinje uvezene iz aplikacije Konfirmator.") unless koren
      paket = JSON.parse(koren.get_attribute("mist", "paket"))
      paket["sacuvano"] = Time.now.utc.iso8601
      (paket["projekat"] ||= {})["sketchupModel"] = model.title.to_s
      id = paket["projekat"]["id"].to_s
      put = "/contents/projekti/#{URI.encode_www_form_component(id)}.mist"
      staro = github(put)
      github(put, :put, { message: "MiSt SketchUp: #{paket['projekat']['naziv']}", content: Base64.strict_encode64(JSON.generate(paket)), sha: staro && staro["sha"] }.compact)
      MiSt::Kuhinja.poruka_su("Projekat je poslat na GitHub (projekti/#{id}.mist).")
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Slanje nije uspelo:\n#{e.message}")
    end

    # ---------- aplikacija Konfirmator u prozoru SketchUp-a (sve opcije kao na telefonu) ----------
    # SketchUp ima svoju kopiju aplikacije (folder skp/), telefon ostaje na adresi iznad nje; isti sajt, pa su projekti isti (2.8.0)
    APP_URL = "https://stamenovmilan.github.io/mist-kuhinja/skp/".freeze
    STARA_ADRESA = %r{\Ahttps?://stamenovmilan\.github\.io/mist-kuhinja/?(index\.html)?(#.*)?\z}i
    # prava adresa: https://nesto.domen/… ; ako je upisano bez https:// dodaje se, a ako nije adresa (npr. samo ime) koristi se objavljena aplikacija
    def adresa_aplikacije(u)
      u = u.to_s.strip
      u = "https://#{u}" unless u.empty? || u =~ %r{\Ahttps?://}i
      return APP_URL if u =~ STARA_ADRESA   # ranije upisana adresa prelazi na kopiju za SketchUp
      u =~ %r{\Ahttps?://(localhost|127\.0\.0\.1|[^/\s]+\.[^/\s]+)(:\d+)?(/|\z)}i ? u : APP_URL
    end

    def otvori_aplikaciju
      url = adresa_aplikacije(citaj("app_url"))
      pisi("app_url", url)
      if @dlg_prozor && @dlg_prozor.visible? then @dlg_prozor.bring_to_front; return end
      # običan Windows prozor (umanji / uvećaj / promena veličine); aplikacija se sama raspoređuje u širini (nacrt levo, kontrole desno)
      @dlg = @dlg_prozor = d = UI::HtmlDialog.new(dialog_title: "Konfirmator", preferences_key: "MiSt_Kuhinja_prozor", width: 1360, height: 860,
                                min_width: 400, min_height: 560, resizable: true, style: UI::HtmlDialog::STYLE_WINDOW)
      prijavi_komande(d)
      d.set_on_closed do
        @dlg_prozor = nil if @dlg_prozor.equal?(d)
        @dlg = MiSt::Most.prozor if @dlg.equal?(d)
        ukloni_posmatraca unless @dlg
      end
      d.set_url(url)
      d.show
      dodaj_posmatraca
    end

    # iste komande za prozor u SketchUp-u i za Windows program (most.rb); odgovor ide onome ko je poslednji nešto tražio
    def prijavi_komande(d)
      na = lambda { |ime, &b| d.add_action_callback(ime) { |c, x| @dlg = d; b.call(c, x) } }
      na.call("uvezi") { |_c, json| uvezi_paket(JSON.parse(json)) }
      na.call("izvezi_ploce") { |_c, json| uvezi_paket(JSON.parse(json)) }   # projekat uvezen iz SketchUp-a, u trenutnom stanju iz aplikacije (2.12.0)
      na.call("anker") { |_c, pid| premesti_na_anker(pid) }   # postojeća kuhinja na novu anker tačku
      na.call("posalji_skp") { |_c, id| t = UI.start_timer(0.2, false) { UI.stop_timer(t); posalji_skp(id) } }   # stop: poruka u tajmeru ga inače ponavlja
      na.call("uvezi_skp") { |_c, json| t = UI.start_timer(0.2, false) { UI.stop_timer(t); uvezi_skp(json) } }
      na.call("github_veza") { |_c, json| github_veza_iz_aplikacije(json) }
      na.call("izaberi_korpus") { |_c, kljuc| izaberi_korpus(kljuc) }
      na.call("mist_merenje") { |_c, pid| posalji_mist_merenje(pid) }
      na.call("mist_merenje_otvori") { |_c, json| otvori_mist_merenje(json) }
      na.call("mist_prostor") { |_c, json| t = UI.start_timer(0.05, false) { UI.stop_timer(t); nacrtaj_izmereno(json) } }   # merenje završeno u aplikaciji (2.2.0)
      na.call("mist_merenje_stanje") { |_c, _a| @dlg.execute_script("window.mistMerenjeStanje && window.mistMerenjeStanje(#{js_tekst(JSON.generate(MiSt::Merenje.stanje))})") }
      na.call("mist_laser") { |_c, _a| ukljuci_laser }
      na.call("analiziraj_prostor") { |_c, pid| prostor_za_projekat(pid) }
      na.call("nacrtaj_prostor") { |_c, json| t = UI.start_timer(0.2, false) { UI.stop_timer(t); nacrtaj_prostor(JSON.parse(json)) } }
      na.call("spreman") { |_c, _| javi_projekte_u_modelu; posalji_na_cekanju }
      na.call("prepoznaj_model") { |_c, _| prepoznaj_rucni_model }
      na.call("zameni_dezen") { |_c, json| zameni_dezen(JSON.parse(json)) }
      na.call("zameni_delove") { |_c, json| zameni_delove(JSON.parse(json)) }
      na.call("promeni_kant") { |_c, json| promeni_kant(JSON.parse(json)) }
      na.call("korpus_iz_aplikacije") { |_c, json| t = UI.start_timer(0.2, false) { UI.stop_timer(t); korpus_iz_aplikacije(JSON.parse(json)) } }   # uvučen projekat: mere, ukloni, dodaj, zameni korpus (1.45.0)
      na.call("osvezi_skicu") { |_c, x| t = UI.start_timer(0.2, false) { UI.stop_timer(t); osvezi_skicu(x) } }   # nova skica (sa položajem ploča) za otvoreni projekat
      na.call("ubaci_dezen") { |_c, json| ubaci_dezen(JSON.parse(json)) }
      na.call("materijali_modela") { |_c, _j| @dlg.execute_script("window.mistMaterijaliModela && window.mistMaterijaliModela(#{JSON.generate(materijali_modela)})") }
      na.call("ubaci_korpus") { |_c, json| t = UI.start_timer(0.05, false) { UI.stop_timer(t); ubaci_korpus(JSON.parse(json)) } }   # projekat „Jedan korpus“: Uvezi u SketchUp (2.10.0)
      povezi_laser
    end

    def most_spojen(p)
      MiSt::Elementi.prikazi_traku if MiSt::Elementi.respond_to?(:prikazi_traku)   # program je pokrenut: traka „Konfirmator“ se pojavi
      @dlg = p unless @dlg && @dlg.visible?
      dodaj_posmatraca
    end

    def most_raskinut(p)
      return unless @dlg.equal?(p)
      @dlg = @dlg_prozor && @dlg_prozor.visible? ? @dlg_prozor : nil
      ukloni_posmatraca unless @dlg
    end

    # Windows program je ispred SketchUp-a: pre klika u model ili poruke SketchUp dolazi napred
    def skp_napred
      @dlg.napred_sketchup if @dlg.respond_to?(:napred_sketchup) && @dlg.visible?
    rescue StandardError
      nil
    end

    def poruka_su(*a)
      skp_napred
      UI.messagebox(*a)
    end


    # ---------- Dezeni: dugme „Ubaci dezen“ na traci – prozor aplikacije (#/dezeni) sa pretragom i slikama ----------
    # Izabrani dezen ulazi u materijale modela sa SVIM svojim trakama (PVC 0,5×22, ABS 2×22, ABS 2×42…), sve sa OpenCutList podacima.
    def otvori_dezene
      url = adresa_aplikacije(citaj("app_url")).sub(/#.*\z/, "")
      if @dlg_dezeni && @dlg_dezeni.visible? then @dlg_dezeni.bring_to_front; return end
      @dlg_dezeni = UI::HtmlDialog.new(dialog_title: "Konfirmator – Dezeni", preferences_key: "MiSt_Dezeni", width: 1100, height: 780,
                                       min_width: 400, min_height: 500, resizable: true, style: UI::HtmlDialog::STYLE_WINDOW)
      @dlg_dezeni.add_action_callback("ubaci_dezen") { |_c, json| ubaci_dezen(JSON.parse(json)) }
      @dlg_dezeni.add_action_callback("materijali_modela") { |_c, _j| @dlg_dezeni.execute_script("window.mistMaterijaliModela && window.mistMaterijaliModela(#{JSON.generate(materijali_modela)})") }
      @dlg_dezeni.set_url(url + "#/dezeni")
      @dlg_dezeni.show
    end

    def ubaci_dezen(paket)
      model = Sketchup.active_model
      d = paket["materijal"] || {}
      model.start_operation("Konfirmator: dezen #{d['sifra']}", true)
      @bez_teksture = []
      mat = ploca_materijal(model, d)
      trake = (paket["kantovi"] || {}).map { |ime, k| kant_materijal(model, ime, k).name }
      model.commit_operation
      model.materials.current = mat
      MiSt::Kuhinja.poruka_su("Ubačen dezen:\n#{mat.name}\n\nTrake (#{trake.size}):\n#{trake.join("\n")}\n\nIzabran je u kantici za boju i u OpenCutList materijalima.")
      javi_bez_teksture
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      MiSt::Kuhinja.poruka_su("Ubacivanje dezena nije uspelo:\n#{e.message}")
    end

    # spisak materijala u modelu (za zamenu dezena u aplikaciji): ime, vrsta (ploca/kant), šifra
    def materijali_modela
      Sketchup.active_model.materials.reject { |m| sirova?(m) }.map do |m|
        { "ime" => m.name, "vrsta" => (m.get_attribute("mist", "vrsta") || (m.get_attribute(OCL, "type").to_i == OCL_KANT ? "kant" : "ploca")).to_s,
          "sifra" => m.get_attribute("mist", "sifra").to_s }
      end
    end

    # Zamena dezena u celom modelu: { zamene: [{ staro, novo: {dezen}, trake: { staroIme => novoIme } }], kantovi: { novoIme => {...} } }
    # Novi dezen i trake se naprave (OCL podaci), pa se na svim pločama, površinama i grupama stari materijal menja novim.

    # ---------- aplikacija (kuhinja iz SketchUp-a → 3. Dezeni): novi dezen i/ili zamena traka samo na navedenim delovima ----------
    # deo se prepoznaje isto kao pri izvozu: naziv, mere (cm) i materijal ploče
    # traka po ivici jednog dela (izmena iz aplikacije): ivice d1/d2/s1/s2 se određuju isto kao pri učitavanju (delovi_modela) –
    # prvo bočne strane koje već imaju traku (redom), pa one bez trake; prazno = bez trake (strana dobija materijal ploče)
    def promeni_kant(paket)
      model = Sketchup.active_model
      cm = ->(v) { (v.to_f * 2.54).round(2) }
      cilj = (paket["delovi"] || []).map { |x| [x["naziv"].to_s, x["materijal"].to_s, [x["duzina"], x["sirina"], x["debljina"]].map(&:to_f).sort.reverse] }
      return 0 if cilj.empty?
      novi_kant = paket["kant"] || {}
      kantovi = paket["kantovi"] || {}
      km = {}
      n = 0
      model.start_operation("Konfirmator: kant dela", true)
      obidji = lambda do |ents, mat_r, tr|
        ents.each do |e|
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          next if skriven?(e)
          defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
          t2 = tr * e.transformation
          lica = defn.entities.grep(Sketchup::Face)
          mat_e = e.material || mat_r
          if lica.size >= 6 && defn.entities.grep(Sketchup::Group).empty? && defn.entities.grep(Sketchup::ComponentInstance).empty?
            ime = (e.name.to_s.empty? ? defn.name.to_s : e.name.to_s).sub(/#\d+\z/, "")
            ose = ose_dela(defn, t2)
            mere = ose.map { |v, _| cm.(v) }
            velike = lica.sort_by { |x| -x.area }.first(2)
            mat = materijal_ploce(e, velike, mat_e)
            ime_mat = mat ? mat.display_name : ""
            next unless cilj.any? { |nz, mt, dm| nz == ime && mt == ime_mat && dm.zip(mere).all? { |a, b| (a - b).abs < 0.15 } }
            bocne = lica - velike
            ima = ->(x) { x.material && !sirova?(x.material) && x.material != mat && !velike.map(&:material).include?(x.material) }
            [["d", ose[1][1]], ["s", ose[0][1]]].each do |sl, osa|
              str = bocne.select { |x| x.normal.parallel?(osa) }
              str = str.select { |x| ima.(x) } + str.reject { |x| ima.(x) }
              [1, 2].each do |i|
                f = str[i - 1]
                next unless f
                ime_k = novi_kant["#{sl}#{i}"].to_s
                f.material = ime_k.empty? ? nil : (km[ime_k] ||= kant_materijal(model, ime_k, kantovi[ime_k] || { "vrsta" => ime_k =~ /PVC/ ? "PVC" : "ABS" }))
              end
            end
            n += 1
          else
            obidji.call(defn.entities, mat_e, t2)
          end
        end
      end
      obidji.call(model.entities, nil, Geom::Transformation.new)
      oznaci_ivice(model)
      model.commit_operation
      n
    end

    def zameni_delove(paket)
      model = Sketchup.active_model
      cm = ->(v) { (v.to_f * 2.54).round(2) }
      cilj = (paket["delovi"] || []).map { |x| [x["naziv"].to_s, x["materijal"].to_s, [x["duzina"], x["sirina"], x["debljina"]].map(&:to_f).sort.reverse] }
      return 0 if cilj.empty?
      kantovi = paket["kantovi"] || {}
      trake = (paket["trake"] || {}).map { |a, b| [a.to_s, b.to_s] }.to_h
      @bez_teksture = []
      model.start_operation("Konfirmator: dezen i kant delova", true)
      novi = paket["novo"] ? ploca_materijal(model, paket["novo"]) : nil
      km = {}
      n = 0
      obidji = lambda do |ents, mat_r, tr|
        ents.each do |e|
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          next if skriven?(e)
          defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
          t2 = tr * e.transformation
          lica = defn.entities.grep(Sketchup::Face)
          mat_e = e.material || mat_r
          if lica.size >= 6 && defn.entities.grep(Sketchup::Group).empty? && defn.entities.grep(Sketchup::ComponentInstance).empty?
            ime = (e.name.to_s.empty? ? defn.name.to_s : e.name.to_s).sub(/#\d+\z/, "")
            mere = ose_dela(defn, t2).map { |v, _| cm.(v) }
            velike = lica.sort_by { |x| -x.area }.first(2)
            mat = materijal_ploce(e, velike, mat_e)
            ime_mat = mat ? mat.display_name : ""
            next unless cilj.any? { |nz, mt, dm| nz == ime && mt == ime_mat && dm.zip(mere).all? { |a, b| (a - b).abs < 0.15 } }
            e.material = novi if novi && !mat                              # ploča bez materijala dobija dezen
            if novi && mat
              e.material = novi if e.material == mat
              lica.each { |f| f.material = novi if f.material == mat }
            end
            lica.each do |f|
              nv = f.material && trake[f.material.display_name]
              next unless nv
              f.material = (km[nv] ||= kant_materijal(model, nv, kantovi[nv] || { "vrsta" => nv =~ /PVC/ ? "PVC" : "ABS" }))
            end
            n += 1
          else
            obidji.call(defn.entities, mat_e, t2)
          end
        end
      end
      obidji.call(model.entities, nil, Geom::Transformation.new)
      oznaci_ivice(model)
      model.commit_operation
      javi_bez_teksture
      n
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      MiSt::Kuhinja.poruka_su("Izmena dezena u modelu nije uspela:\n#{e.message}")
    end
    def zameni_dezen(paket)
      model = Sketchup.active_model
      model.start_operation("Konfirmator: zamena dezena", true)
      @bez_teksture = []
      mapa = {}
      kantovi = paket["kantovi"] || {}
      (paket["zamene"] || []).each do |z|
        staro = model.materials[z["staro"].to_s]
        next unless staro
        mapa[staro] = ploca_materijal(model, z["novo"])
        (z["trake"] || {}).each do |st, nv|
          sm = model.materials[st.to_s]
          next unless sm && nv
          mapa[sm] = kant_materijal(model, nv, kantovi[nv] || { "vrsta" => nv =~ /PVC/ ? "PVC" : "ABS" })
        end
      end
      n = 0
      zameni = lambda do |e|
        if e.respond_to?(:material) && e.material && mapa[e.material] then e.material = mapa[e.material]; n += 1 end
        e.back_material = mapa[e.back_material] if e.is_a?(Sketchup::Face) && e.back_material && mapa[e.back_material]
      end
      model.entities.each { |e| zameni.call(e) }
      model.definitions.each { |df| df.entities.each { |e| zameni.call(e) } unless df.image? }
      oznaci_ivice(model)
      model.commit_operation
      MiSt::Kuhinja.poruka_su("Zamena dezena: promenjeno #{n} mesta u modelu.\n" + mapa.map { |a, b| "#{a.name} → #{b.name}" }.join("\n"))
      javi_bez_teksture
      n
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      MiSt::Kuhinja.poruka_su("Zamena dezena nije uspela:\n#{e.message}")
    end

    # ---------- Jedan korpus: prozor aplikacije (#/korpus) sa svim podešavanjima; korpus prati miš, klik ga spušta ----------
    def otvori_jedan_korpus
      url = adresa_aplikacije(citaj("app_url")).sub(/#.*\z/, "")
      if @dlg_korpus && @dlg_korpus.visible? then @dlg_korpus.bring_to_front; return end
      @dlg_korpus = UI::HtmlDialog.new(dialog_title: "Konfirmator – Jedan korpus", preferences_key: "MiSt_Jedan_korpus", width: 1150, height: 780,
                                       min_width: 400, min_height: 500, resizable: true, style: UI::HtmlDialog::STYLE_WINDOW)
      @dlg_korpus.add_action_callback("ubaci_korpus") { |_c, json| ubaci_korpus(JSON.parse(json)) }
      @dlg_korpus.set_url(url + "#/korpus")
      @dlg_korpus.show
    end

    # ---------- korpus iz aplikacije (uvučen projekat, korak Raspored, 1.45.0): mere, ukloni, dodaj levo/desno, zameni vrstu ----------
    # j: { radnja: "mere" | "ukloni" | "dodaj_levo" | "dodaj_desno" | "zameni", grupa: entityID korpusa, sirina/visina/dubina (mm), sidroS, model, naziv }
    def korpus_iz_aplikacije(j)
      model = Sketchup.active_model
      g = (model.find_entity_by_id(j["grupa"].to_i) rescue nil)
      raise "Korpus nije nađen u modelu. Kliknite „⬇ Osveži iz SketchUp-a“, pa pokušajte ponovo." unless g && g.valid? && (g.is_a?(Sketchup::Group) || g.is_a?(Sketchup::ComponentInstance))
      poruka = case j["radnja"].to_s
               when "mere" then primeni_mere(g, j) ? "Mere korpusa su promenjene." : "Mere su iste – ništa nije menjano."
               when "ukloni"
                 model.start_operation("Konfirmator: ukloni korpus", true)
                 g.erase!
                 model.commit_operation
                 "Korpus je uklonjen."
               when "dodaj_levo", "dodaj_desno", "zameni" then postavi_korpus_uz(g, j)
               else raise "Nepoznata radnja."
               end
      @dlg.execute_script("window.mistKorpusGotov && window.mistKorpusGotov(#{JSON.generate('poruka' => poruka)})") if @dlg
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      @dlg.execute_script("window.mistKorpusGotov && window.mistKorpusGotov(#{JSON.generate('greska' => e.message)})") if @dlg
    end

    # novi korpus iz aplikacije: okrene se kao postojeći (frontovi na istu stranu), poravna uz zid i pod; levo / desno od njega ili na njegovo mesto
    def postavi_korpus_uz(g, j)
      model = Sketchup.active_model
      model.start_operation("Konfirmator: korpus iz aplikacije", true)
      defn = definicija_korpusa(model, j)
      inst = g.parent.entities.add_instance(defn, Geom::Transformation.new)
      inst.name = defn.name.sub(/\AMiSt – /, "")
      front = lambda do |k|
        p = podaci_mera(k)
        v = [0, 0, 0]
        v[p[:osa_d]] = p[:napred] == :max ? 1 : -1
        Geom::Vector3d.new(*v).transform(k.transformation)
      end
      fg = front.(g)
      fn = front.(inst)
      ugao = Math.atan2(fn.x * fg.y - fn.y * fg.x, fn.x * fg.x + fn.y * fg.y)
      inst.transform!(Geom::Transformation.rotation(inst.bounds.min, Z_AXIS, ugao)) if ugao.abs > 1e-6
      gb = g.bounds
      ib = inst.bounds
      fa = fg.x.abs >= fg.y.abs ? 0 : 1                      # osa dubine (ka frontu)
      fs = (fa.zero? ? fg.x : fg.y) >= 0 ? 1 : -1
      wa = 1 - fa                                             # osa širine
      levo = [fg.y, -fg.x][wa] >= 0 ? 1 : -1                  # gledano spreda: smer leve strane po osi širine
      t = [0.0, 0.0, gb.min.z - ib.min.z]
      t[fa] = fs > 0 ? gb.min[fa] - ib.min[fa] : gb.max[fa] - ib.max[fa]   # leđa uz zid kao kod postojećeg
      smer = { "dodaj_levo" => levo, "dodaj_desno" => -levo }[j["radnja"].to_s]
      t[wa] = if smer then (smer > 0 ? gb.max[wa] - ib.min[wa] : gb.min[wa] - ib.max[wa])
              else (levo > 0 ? gb.max[wa] - ib.max[wa] : gb.min[wa] - ib.min[wa]) end   # zameni: ista leva ivica
      inst.transform!(Geom::Transformation.translation(Geom::Vector3d.new(*t)))
      g.erase! if j["radnja"].to_s == "zameni"
      oznaci_ivice(model)
      model.commit_operation
      javi_bez_teksture
      j["radnja"].to_s == "zameni" ? "Korpus je zamenjen." : "Korpus je dodat."
    end

    # definicija korpusa iz paketa aplikacije (isto kao „Jedan korpus“)
    def definicija_korpusa(model, paket)
      m = paket["model"]
      raise "Korpus nije napravljen." unless m && m["elementi"] && !m["elementi"].empty?
      @bez_teksture = []
      mats = materijali(model, m)
      definicije = postojece_definicije(model)
      zid = { "pocetak" => [0, 0], "pravac" => [1, 0], "normala" => [0, 1] }
      naziv = paket["naziv"].to_s.strip
      naziv = "Korpus" if naziv.empty?
      defn = model.definitions.add("MiSt – #{naziv}")
      defn.set_attribute("mist", "vrsta", "jedan_korpus")
      m["elementi"].each do |el|
        cilj0 = defn.entities.add_group
        cilj0.name = el["naziv"].to_s
        cilj0.set_attribute("mist", "vrsta", "korpus")
        fioke = {}
        el["delovi"].each do |d|
          cilj = cilj0
          if d["fioka"]
            cilj = fioke[d["fioka"]] ||= begin
              fg = cilj0.entities.add_group
              fg.name = d["fioka"] == "ispod rerne" ? "Fioka ispod rerne" : "Fioka #{d['fioka']}"
              fg.set_attribute("mist", "vrsta", "fioka")
              fg
            end
          end
          ploca(cilj.entities, d, 0, zid, mats, definicije)
        end
      end
      defn
    end

    def ubaci_korpus(paket)
      m = paket["model"]
      raise "Korpus nije napravljen." unless m && m["elementi"] && !m["elementi"].empty?
      model = Sketchup.active_model
      model.start_operation("Konfirmator: jedan korpus", true)
      @bez_teksture = []
      mats = materijali(model, m)
      definicije = postojece_definicije(model)
      zid = { "pocetak" => [0, 0], "pravac" => [1, 0], "normala" => [0, 1] }
      naziv = paket["naziv"].to_s.strip
      naziv = "Korpus" if naziv.empty?
      defn = model.definitions.add("MiSt – #{naziv}")
      defn.set_attribute("mist", "vrsta", "jedan_korpus")
      broj = 0
      m["elementi"].each do |el|
        g = defn.entities.add_group
        g.name = el["naziv"].to_s
        g.set_attribute("mist", "vrsta", "korpus")
        fioke = {}
        el["delovi"].each do |d|
          cilj = g
          if d["fioka"]
            cilj = fioke[d["fioka"]] ||= begin
              fg = g.entities.add_group
              fg.name = d["fioka"] == "ispod rerne" ? "Fioka ispod rerne" : "Fioka #{d['fioka']}"
              fg.set_attribute("mist", "vrsta", "fioka")
              fg
            end
          end
          ploca(cilj.entities, d, 0, zid, mats, definicije)
          broj += 1
        end
      end
      oznaci_ivice(model)
      model.commit_operation
      # korpus prati miš (tačka miša = zadnji levi donji ugao, kod zida i na podu); klik ga spušta; više komada – klik za svaki, Esc završava
      skp_napred
      model.place_component(defn, paket["kolicina"].to_i > 1)
      puts "Konfirmator: jedan korpus „#{naziv}“ – #{broj} ploča"
      javi_bez_teksture
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      MiSt::Kuhinja.poruka_su("Ubacivanje korpusa nije uspelo:\n#{e.message}")
    end
    # ---------- 📏 Promeni mere korpusa (dugme na traci) ----------
    # Izaberite korpus (grupu ili komponentu – i ručno nacrtanu) → nova širina, visina ili dubina.
    # Ploče se produže / skrate samo po dužini (debljine, kantovi, dezeni ostaju); front i leđa prate istu razliku;
    # unutrašnji delovi (srednja stranica, police, razmak između vrata) se pomere srazmerno; korpus ostaje na svom mestu.
    PROMENA_IVICA = 10.0   # cm: ivice delova ovoliko blizu ivice korpusa idu sa tom ivicom (stranice, fioke, police uz dno)
    PROMENA_SPOJ = 2.5     # cm: unutrašnje ivice ovoliko blizu jedna drugoj se pomeraju zajedno (debljina police, razmak između vrata)

    def listovi_mera(ents, tr, roditelj_t, out)
      ents.each do |e|
        next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
        next if skriven?(e)
        defn = e.definition
        t = tr * e.transformation
        if defn.entities.grep(Sketchup::Group).empty? && defn.entities.grep(Sketchup::ComponentInstance).empty?
          next if defn.entities.grep(Sketchup::Face).size < 4
          out << { e: e, defn: defn, t: t, rod: tr }
        else
          listovi_mera(defn.entities, t, tr, out)
        end
      end
      out
    end

    def okvir_u(defn, t)
      b = defn.bounds
      pts = (0..7).map { |i| b.corner(i).transform(t).to_a }
      [(0..2).map { |a| pts.map { |p| p[a] }.min }, (0..2).map { |a| pts.map { |p| p[a] }.max }]
    end

    def vrsta_lista(l)
      ime = "#{l[:e].name} #{l[:defn].name}".downcase
      dim = (0..2).map { |a| l[:max][a] - l[:min][a] }
      return :ostalo unless l[:defn].entities.grep(Sketchup::Face).size <= 12 && dim.min <= 6.cm   # ručica, nogica, uređaj: nije ploča – samo se pomera
      return :front if ime =~ /front|vrata|klapn|čelo|celo fioke/
      return :ledja if ime =~ /leđa|ledja|lesonit|hdf|zadnj/ || dim.min <= 0.65.cm
      :korpus
    end

    def podaci_mera(k)
      ls = listovi_mera(k.definition.entities, Geom::Transformation.new, Geom::Transformation.new, [])
      raise "Izaberite ceo korpus (klik na korpus – grupu ili komponentu sa pločama), pa ponovo 📏." if ls.size < 2
      ls.each { |l| l[:min], l[:max] = okvir_u(l[:defn], l[:t]); l[:vrsta] = vrsta_lista(l) }
      telo = ls.select { |l| l[:vrsta] == :korpus }
      telo = ls.reject { |l| l[:vrsta] == :ostalo } if telo.empty?
      telo = ls if telo.empty?
      mn = (0..2).map { |a| telo.map { |l| l[:min][a] }.min }
      mx = (0..2).map { |a| telo.map { |l| l[:max][a] }.max }
      fr = ls.select { |l| l[:vrsta] == :front }
      le = ls.select { |l| l[:vrsta] == :ledja }
      # prednja strana = strana sa frontovima (gledano spreda), bez obzira kako su ose komponente (izbor korisnika 21.12.):
      # dubina je vodoravna osa po kojoj su frontovi (ili leđa) najtanji, širina je druga vodoravna osa
      izvor = fr.empty? ? le : fr
      osa_d = 1
      unless izvor.empty?
        tanke = izvor.map { |l| [0, 1].min_by { |a| l[:max][a] - l[:min][a] } }
        osa_d = tanke.count(0) > tanke.count(1) ? 0 : 1
      end
      osa_s = 1 - osa_d
      sred = (mn[osa_d] + mx[osa_d]) / 2.0
      cy = ->(x) { x.sum { |l| l[:min][osa_d] + l[:max][osa_d] } / 2.0 / x.size }
      napred = if !fr.empty? then cy.(fr) >= sred ? :max : :min
               elsif !le.empty? then cy.(le) >= sred ? :min : :max
               else :max end
      { listovi: ls, min: mn, max: mx, napred: napred, frontovi: fr, ledja: le, osa_d: osa_d, osa_s: osa_s }
    end

    # mere za prozor: korpus (bez fronta i leđa), frontovi i leđa (širina × visina, isti zajedno), u mm
    def opis_mera(k)
      p = podaci_mera(k)
      mm = ->(v) { (v.to_mm * 10).round / 10.0 }
      spisak = lambda do |ls, debljina_osa|
        g = Hash.new(0)
        ls.each do |l|
          dim = (0..2).map { |a| l[:max][a] - l[:min][a] }
          g[[mm.(dim[p[:osa_s]]), mm.(dim[2]), mm.(dim[debljina_osa])]] += 1
        end
        g.map { |(s, v, d), n| { "s" => s, "v" => v, "d" => d, "kom" => n } }
      end
      ime = k.name.to_s.empty? ? k.definition.name.to_s : k.name.to_s
      os, od = p[:osa_s], p[:osa_d]
      { "naziv" => ime, "sirina" => mm.(p[:max][os] - p[:min][os]), "visina" => mm.(p[:max][2] - p[:min][2]), "dubina" => mm.(p[:max][od] - p[:min][od]),
        "frontovi" => spisak.(p[:frontovi], od), "ledja" => spisak.(p[:ledja], od), "delova" => p[:listovi].size }
    end

    # nova koordinata duž jedne ose: blizu ivice → ide sa ivicom; unutra → srazmerno (grupe bliskih ivica zajedno); sidro: koja strana ostaje
    def mapa_ose(ls, a, a0, a1, nova, sidro)
      stara = a1 - a0
      d = nova - stara
      ivica = [PROMENA_IVICA.cm, stara / 4.0, nova / 4.0].min
      unutra = ls.flat_map { |l| [l[:min][a], l[:max][a]] }.select { |c| c > a0 + ivica && c < a1 - ivica }.sort
      grupe = []
      unutra.each { |c| if grupe.last && c - grupe.last[1] <= PROMENA_SPOJ.cm then grupe.last[1] = c else grupe << [c, c] end }
      k = nova / stara
      pomak = sidro == :min ? 0.0 : (sidro == :max ? -d : -d / 2.0)
      lambda do |c|
        v = if c <= a0 + ivica then c
            elsif c >= a1 - ivica then c + d
            else
              g = grupe.find { |x| c >= x[0] - 0.001 && c <= x[1] + 0.001 } || [c, c]
              s = (g[0] + g[1]) / 2.0
              a0 + (s - a0) * k + (c - s)
            end
        v + pomak
      end
    end

    # jedan deo dobija nove mere: komponenta se skalira samo po dužinama (u svojim osama), pa se vrati na tačno mesto
    def promeni_list(l, nmin, nmax, kes)
      s = (0..2).map { |a| (old = l[:max][a] - l[:min][a]) > 1e-6 ? (nmax[a] - nmin[a]) / old : 1.0 }
      e = l[:e]
      unless s.all? { |v| (v - 1.0).abs < 1e-6 }
        ose = [l[:t].xaxis, l[:t].yaxis, l[:t].zaxis].map { |v| v.to_a.each_with_index.max_by { |c, _| c.abs }[1] }
        f = ose.map { |j| s[j] }
        sc = Geom::Transformation.scaling(ORIGIN, f[0], f[1], f[2])
        if e.is_a?(Sketchup::ComponentInstance)
          kljuc = [e.definition.entityID, f.map { |v| v.round(6) }]
          if kes[kljuc]
            e.definition = kes[kljuc]
          else
            stara = e.definition.entityID
            e.make_unique if e.definition.count_instances > 1
            nd = e.definition
            nd.entities.transform_entities(sc, nd.entities.to_a)
            nd.delete_attribute("mist", "kljuc_def")
            zakljucaj_god(nd, e.material) if nd.get_attribute("mist", "god_x")
            kes[[stara, kljuc[1]]] = nd
          end
        else
          e.make_unique
          e.entities.transform_entities(sc, e.entities.to_a)
        end
      end
      cmin, = okvir_u(e.definition, l[:t])
      v = Geom::Vector3d.new(nmin[0] - cmin[0], nmin[1] - cmin[1], nmin[2] - cmin[2])
      return if v.length < 1e-6
      e.transform!(Geom::Transformation.translation(v.transform(l[:rod].inverse)))
    end

    # grupe i komponente unutar korpusa postaju jedinstvene (izmena ne menja druge korpuse iste vrste)
    def jedinstveni_kontejneri(ents)
      ents.each do |e|
        next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
        d = e.definition
        next if d.entities.grep(Sketchup::Group).empty? && d.entities.grep(Sketchup::ComponentInstance).empty?
        e.make_unique if e.is_a?(Sketchup::Group) || d.count_instances > 1
        jedinstveni_kontejneri(e.definition.entities)
      end
    end

    def primeni_mere(k, j)
      model = Sketchup.active_model
      model.start_operation("Konfirmator: promena mera korpusa", true)
      k.make_unique if k.is_a?(Sketchup::Group) || k.definition.count_instances > 1
      jedinstveni_kontejneri(k.definition.entities)
      p = podaci_mera(k)
      ls = p[:listovi]
      os, od = p[:osa_s], p[:osa_d]                                 # širina i dubina po frontovima (ne po osama komponente)
      # gledano spreda (stojiš ispred frontova): leva strana korpusa
      levo = if od == 1 then (p[:napred] == :max ? :max : :min) else (p[:napred] == :max ? :min : :max) end
      sidra = Array.new(3)
      sidra[os] = { "levo" => levo, "desno" => (levo == :max ? :min : :max), "sredina" => :sredina }[j["sidroS"].to_s] || levo
      pozadi = p[:napred] == :max ? :min : :max                     # dubina: podrazumevano strana uz zid ostaje, front ide napred / nazad
      sidra[od] = { "pozadi" => pozadi, "napred" => p[:napred], "sredina" => :sredina }[j["sidroD"].to_s] || pozadi
      sidra[2] = { "gore" => :max, "sredina" => :sredina }[j["sidroV"].to_s] || :min
      nove = Array.new(3)
      nove[os], nove[od], nove[2] = [j["sirina"], j["dubina"], j["visina"]].map { |v| v.to_f > 0 ? v.to_f.mm : nil }
      nmin = ls.map { |l| l[:min].dup }
      nmax = ls.map { |l| l[:max].dup }
      promena = false
      (0..2).each do |a|
        nova = nove[a]
        stara = p[:max][a] - p[:min][a]
        next unless nova && (nova - stara).abs > 0.05.mm
        raise "Mera je premala (najmanje 50 mm)." if nova < 50.mm
        promena = true
        f = mapa_ose(ls.reject { |l| l[:vrsta] == :ostalo }, a, p[:min][a], p[:max][a], nova, sidra[a])
        ls.each_with_index do |l, i|
          dim = (0..2).map { |b| l[:max][b] - l[:min][b] }
          a0, a1 = f.(l[:min][a]), f.(l[:max][a])
          if l[:vrsta] == :ostalo || dim.each_with_index.min_by { |v, _| v }[1] == a || a1 - a0 < 1.mm   # debljina ploče (i ručica, nogica) se ne menja – pomeri se samo sredina
            c = (a0 + a1) / 2.0
            a0, a1 = c - dim[a] / 2.0, c + dim[a] / 2.0
          end
          nmin[i][a], nmax[i][a] = a0, a1
        end
      end
      unless promena
        model.abort_operation
        return false
      end
      kes = {}
      ls.each_with_index { |l, i| promeni_list(l, nmin[i], nmax[i], kes) }
      model.commit_operation
      true
    rescue StandardError
      begin model.abort_operation rescue nil end if model
      raise
    end

    def korpus_za_mere
      model = Sketchup.active_model
      sel = model.selection.to_a.select { |e| e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance) }
      k = sel.size == 1 ? sel.first : nil
      if k && listovi_mera(k.definition.entities, Geom::Transformation.new, Geom::Transformation.new, []).size < 2
        k = nil                                                       # izabrana je jedna ploča: korpus je grupa u kojoj se radi
      end
      k ||= model.active_path.last if model.active_path && !model.active_path.empty?
      k
    end

    def posalji_mere_dijalogu(poruka = nil)
      return unless @dlg_mere && @dlg_mere.visible?
      k = korpus_za_mere
      @mere_k = k
      d = k ? (opis_mera(k) rescue { "greska" => $!.message }) : { "greska" => "Izaberite korpus u modelu (jedan klik na korpus)." }
      d["poruka"] = poruka if poruka
      @dlg_mere.execute_script("window.mistMere && window.mistMere(#{JSON.generate(d)})")
    end

    # klik na drugi korpus dok je prozor otvoren (2.7.0): upisane mere se prvo primene na prethodni, pa prozor sam pređe na novi
    class PosmatracMera < Sketchup::SelectionObserver
      def onSelectionBulkChange(_sel) MiSt::Kuhinja.izbor_za_mere end
      def onSelectionAdded(_sel, _e) MiSt::Kuhinja.izbor_za_mere end
    end

    def drugi_korpus_za_mere
      k = korpus_za_mere
      return nil if k.nil? || k == @mere_k || !k.get_attribute("mist", "projekat_id").to_s.empty?   # prazan klik, isti korpus ili cela kuhinja: ostaje gde je
      opis_mera(k)
      k
    rescue StandardError
      nil                                                             # izabrano nije korpus (zid, uređaj…)
    end

    def izbor_za_mere
      return if @tiho || @mere_ceka || !@dlg_mere || !@dlg_mere.visible?
      @mere_ceka = true
      t = UI.start_timer(0.05, false) do
        UI.stop_timer(t)
        @mere_ceka = false
        @dlg_mere.execute_script("window.mistSledeci && window.mistSledeci()") if @dlg_mere && @dlg_mere.visible? && drugi_korpus_za_mere
      end
    end

    def primeni_pa_predji(json)
      poruka = nil
      begin
        k = @mere_k
        if k && k.valid?
          ime = k.name.to_s.empty? ? k.definition.name.to_s : k.name.to_s
          poruka = "✓ „#{ime}“ ima nove mere (Ctrl+Z vraća)." if primeni_mere(k, JSON.parse(json))
        end
      rescue StandardError => e
        poruka = "⚠ Prethodni korpus nije promenjen: #{e.message}"
      end
      posalji_mere_dijalogu(poruka)
    end

    def ukloni_posmatraca_mera
      Sketchup.active_model.selection.remove_observer(@posmatrac_mera) if @posmatrac_mera
      @posmatrac_mera = nil
    rescue StandardError
      nil
    end

    def otvori_promenu_mera
      if @dlg_mere && @dlg_mere.visible?
        @dlg_mere.bring_to_front
        posalji_mere_dijalogu
        return
      end
      @dlg_mere = UI::HtmlDialog.new(dialog_title: "Konfirmator – Promeni mere korpusa", preferences_key: "MiSt_Promena_mera_2", width: 860, height: 660,
                                     min_width: 360, min_height: 460, resizable: true, style: UI::HtmlDialog::STYLE_UTILITY)
      @dlg_mere.add_action_callback("spremno") { |_c, _a| posalji_mere_dijalogu }
      @dlg_mere.add_action_callback("ucitaj") { |_c, _a| posalji_mere_dijalogu }
      # ceo prozor bez klizača: strana javi koliko mesta joj treba (2.7.1)
      @dlg_mere.add_action_callback("mesto") do |_c, visina|
        begin
          h = visina.to_i.clamp(460, 2000)
          sirina = @dlg_mere.respond_to?(:get_size) ? @dlg_mere.get_size[0].to_i : 860
          @dlg_mere.set_size([sirina, 360].max, h)
          @dlg_mere.center
        rescue StandardError
          nil
        end
      end
      @dlg_mere.add_action_callback("primeni_pa_predji") { |_c, json| primeni_pa_predji(json) }
      @dlg_mere.add_action_callback("primeni") do |_c, json|
        begin
          k = @mere_k && @mere_k.valid? ? @mere_k : korpus_za_mere
          raise "Izaberite korpus u modelu." unless k
          ok = primeni_mere(k, JSON.parse(json))
          @tiho = true
          begin
            Sketchup.active_model.selection.clear
            Sketchup.active_model.selection.add(k) if k.valid? && Sketchup.active_model.active_entities.include?(k)
          ensure
            @tiho = false
          end
          posalji_mere_dijalogu(ok ? "✓ Mere su promenjene (Ctrl+Z vraća)." : "Mere su iste – ništa nije menjano.")
        rescue StandardError => e
          @dlg_mere.execute_script("window.mistMere && window.mistMere(#{JSON.generate('greskaPrimene' => e.message)})")
        end
      end
      @dlg_mere.set_on_closed { ukloni_posmatraca_mera }
      @dlg_mere.set_html(HTML_MERE)
      @dlg_mere.show
      ukloni_posmatraca_mera
      @posmatrac_mera = PosmatracMera.new
      Sketchup.active_model.selection.add_observer(@posmatrac_mera)
    end

    HTML_MERE = <<~'HTML'.freeze
      <!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{font-family:Onest,"Segoe UI",Arial,sans-serif;background:#0b1c45;color:#fff;margin:0;padding:12px;font-size:14px}
      h1{font-size:17px;margin:0 0 4px;color:#ffc629} .sitno{color:#b9ccf2;font-size:12px}
      .karta{background:#122a60;border:1px solid rgba(169,198,255,.26);border-radius:14px;padding:12px;margin:10px 0}
      label{display:block;margin:6px 0 2px;font-size:13px} input{width:100%;box-sizing:border-box;padding:9px;font-size:16px;border-radius:9px;border:1px solid rgba(169,198,255,.4);background:#0b1c45;color:#fff}
      input:focus,button:focus-visible{outline:2px solid #ffc629;outline-offset:1px} input.los{border-color:#ff9a90}
      .tri{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px} .cipovi{display:grid;gap:5px;margin-top:6px}
      button{background:#1b3a7d;color:#fff;border:1px solid rgba(169,198,255,.26);border-radius:10px;padding:8px 6px;font:inherit;font-size:13px;cursor:pointer}
      button.akt{background:#ffc629;border-color:#ffc629;color:#17202e;font-weight:600} button.glavno{background:#ffc629;color:#17202e;font-weight:700;width:100%;font-size:15px;padding:12px;margin-top:10px}
      table{width:100%;border-collapse:collapse;font-size:13px} td{padding:3px 4px;border-bottom:1px solid rgba(169,198,255,.18)} td.b{text-align:right;white-space:nowrap}
      .nova,.ok{color:#9fd6a8} .greska{color:#ff9a90} @media (min-width:700px){.dve{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;align-items:start} .dve #tabele table{margin-top:0!important}} #slika{display:grid;grid-template-columns:3fr 2fr;gap:8px;margin-top:8px} svg{width:100%;height:160px;background:#0b1c45;border-radius:10px} svg text{fill:#b9ccf2}
      </style></head><body>
      <h1>📏 Promeni mere korpusa</h1>
      <div class="sitno">Kliknite sledeći korpus u modelu: upisane mere se primene, a prozor sam pređe na njega.</div>
      <div id="sadrzaj" class="karta">Učitavam…</div>
      <script>
      let P = null;
      const ST = { S: "levo", V: "dole", D: "pozadi" };   // šta ostaje na mestu; važi i za sledeći korpus
      const MERE = [["s", "sirina", "S", "Širina", [["levo", "◧ levo"], ["sredina", "◫ sredina"], ["desno", "◨ desno"]]], ["v", "visina", "V", "Visina", [["dole", "⬓ dole"], ["sredina", "⊟ sredina"], ["gore", "⬒ gore"]]], ["d", "dubina", "D", "Dubina", [["pozadi", "uz zid"], ["sredina", "sredina"], ["napred", "napred"]]]];
      const $ = id => document.getElementById(id), f = v => String(Math.round(v * 10) / 10).replace(".", ","), esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
      // 200+18 = 218, 600-18 = 582; null = prazno ili nije broj
      const racun = t => { const s = String(t).replace(/\s|mm/g, "").replace(/[–−]/g, "-").replace(/,/g, "."); if (!/^\d+(\.\d+)?([+-]\d+(\.\d+)?)*$/.test(s)) return null; const v = s.match(/[+-]?\d+(\.\d+)?/g).reduce((a, b) => a + Number(b), 0); return v > 0 ? Math.round(v * 10) / 10 : null; };
      const broj = id => racun($(id).value);
      const nove = () => ({ sirina: broj("s"), visina: broj("v"), dubina: broj("d"), sidroS: ST.S, sidroV: ST.V, sidroD: ST.D });
      window.mistMere = d => {
        if (d.greskaPrimene) { $("por").innerHTML = '<span class="greska">⚠ ' + esc(d.greskaPrimene) + '</span>'; return; }
        P = d; crtaj();
      };
      window.mistSledeci = () => {                         // kliknut je drugi korpus
        const ima = P && !P.greska && $("s") && MERE.some(([id, k]) => { const v = broj(id); return v != null && Math.abs(v - P[k]) > 0.05; });
        if (ima) sketchup.primeni_pa_predji(JSON.stringify(nove())); else sketchup.ucitaj("");
      };
      // prozor se poveća koliko treba da se sve vidi bez klizača, najviše do visine ekrana
      const mesto = () => { const v = Math.ceil(document.documentElement.scrollHeight); if (v <= innerHeight + 1) return; const okvir = outerHeight - innerHeight; sketchup.mesto(String(Math.min(screen.availHeight || 2000, v + (okvir > 0 && okvir < 120 ? okvir : 45)))); };
      const biraj = (g, v) => { ST[g] = v; osvezi(); };
      function crtaj() {
        const el = $("sadrzaj"), por = P && P.poruka ? `<span class="${P.poruka[0] === "⚠" ? "greska" : "ok"}">${esc(P.poruka)}</span>` : "";
        if (!P || P.greska) { el.innerHTML = `<span class="greska">${P ? esc(P.greska) : ""}</span>${por ? `<div style="margin-top:6px">${por}</div>` : ""}`; return; }
        el.innerHTML = `<b>${esc(P.naziv || "Korpus")}</b> <span class="sitno">· ${P.delova} delova</span>
          <div class="dve"><div><div id="slika"></div>
          <div class="tri">${MERE.map(([id, k, , ime]) => `<div><label for="${id}">${ime} (mm)</label><input id="${id}" value="${f(P[k])}" inputmode="decimal" autocomplete="off" onfocus="this.select()" oninput="osvezi()" onchange="saberi(this)" onkeydown="if(event.key==='Enter'){saberi(this);primeni()}"></div>`).join("")}</div>
          <div class="sitno" style="margin-top:4px">Može i račun: 200+18 ili 600-18.</div>
          <label style="margin-top:10px"><b>Šta ostaje na mestu</b></label><div class="tri" style="margin-top:0">${MERE.map(q => `<div class="cipovi" id="c${q[2]}"></div>`).join("")}</div>
          <button class="glavno" onclick="primeni()">✓ Primeni nove mere</button><div id="por" class="sitno" style="margin-top:6px">${por}</div></div>
          <div id="tabele"></div></div>`;
        osvezi(); requestAnimationFrame(mesto);
      }
      function saberi(e) { const v = racun(e.value); if (v != null) e.value = f(v); osvezi(); }
      // pogled: stari obris isprekidano, nov korpus pun, zelena linija = strana koja ostaje; ax/ay: -1 početak, 0 sredina, 1 kraj
      function pogled(naslov, sA, nA, ax, sB, nB, ay) {
        const W = 200, H = 150, k = Math.min((W - 30) / Math.max(sA, nA), (H - 42) / Math.max(sB, nB)), osa = (st, no, a) => { const d = (no - st) * (a + 1) / 2, m = Math.min(0, -d), sir = Math.max(st, no - d) - m; return { s: -m, n: -d - m, fix: st * (a + 1) / 2 - m, sir }; };
        const X = osa(sA, nA, ax), Y = osa(sB, nB, ay), x0 = (W - X.sir * k) / 2, y0 = 22 + (H - 42 - Y.sir * k) / 2, x = v => x0 + v * k, y = v => y0 + v * k, crta = a => a ? "" : 'stroke-dasharray="5 3"';
        return `<svg viewBox="0 0 ${W} ${H}"><text x="${W / 2}" y="13" font-size="11" text-anchor="middle">${naslov}</text>
          <rect x="${x(X.n)}" y="${y(Y.n)}" width="${nA * k}" height="${nB * k}" fill="#ffc629" fill-opacity=".85" stroke="#fff"/>
          <rect x="${x(X.s)}" y="${y(Y.s)}" width="${sA * k}" height="${sB * k}" fill="none" stroke="#b9ccf2" stroke-dasharray="4 3"/>
          <line x1="${x(X.fix)}" x2="${x(X.fix)}" y1="${y(0) - 4}" y2="${y(Y.sir) + 4}" stroke="#2ecc71" stroke-width="3" ${crta(ax)}/><line y1="${y(Y.fix)}" y2="${y(Y.fix)}" x1="${x(0) - 4}" x2="${x(X.sir) + 4}" stroke="#2ecc71" stroke-width="3" ${crta(ay)}/>
          <text x="${W / 2}" y="${H - 4}" font-size="11" text-anchor="middle">${f(nA)} × ${f(nB)}</text></svg>`;
      }
      function osvezi() {
        if (!P || P.greska) return;
        for (const [id] of MERE) $(id).className = $(id).value.trim() && broj(id) == null ? "los" : "";
        const s = broj("s") || P.sirina, v = broj("v") || P.visina, d = broj("d") || P.dubina, ds = s - P.sirina, dv = v - P.visina, dd = d - P.dubina;
        for (const [, , g, , l] of MERE) {                 // dugmad se prave jednom, posle se menja samo boja (inače se klik izgubi dok je polje aktivno)
          const c = $("c" + g); if (!c.children.length) c.innerHTML = l.map(([q, t]) => `<button data-v="${q}" onclick="biraj('${g}','${q}')">${t}</button>`).join("");
          for (const e of c.children) { const a = ST[g] === e.dataset.v; e.className = a ? "akt" : ""; e.setAttribute("aria-pressed", a); }
        }
        const nm = (x, stara, nova, raz) => x > stara * 0.8 ? x + raz : x * nova / stara;   // deo preko celog korpusa: + razlika; manji (dvoja vrata): srazmerno
        const red = (o, ime) => { const ns = nm(o.s, P.sirina, s, ds), nv = nm(o.v, P.visina, v, dv), menja = Math.abs(ns - o.s) > .05 || Math.abs(nv - o.v) > .05;
          return `<tr><td>${ime}${o.kom > 1 ? " × " + o.kom : ""}</td><td class="b">${f(o.s)} × ${f(o.v)}${o.d ? ` <span class="sitno">(${f(o.d)})</span>` : ""}</td><td class="b nova">${menja ? "→ " + f(ns) + " × " + f(nv) : ""}</td></tr>`; };
        $("tabele").innerHTML = `<table style="margin-top:10px">
          <tr><td><b>Korpus</b></td><td class="b">${f(P.sirina)} × ${f(P.visina)} × ${f(P.dubina)}</td><td class="b nova">${ds || dv || dd ? "→ " + f(s) + " × " + f(v) + " × " + f(d) : ""}</td></tr>
          ${(P.frontovi || []).map(o => red(o, "Front")).join("")}${(P.ledja || []).map(o => red(o, "Leđa")).join("")}
          ${!(P.frontovi || []).length ? '<tr><td colspan="3" class="sitno">Front nije prepoznat (naziv bez „front / vrata / klapna“).</td></tr>' : ""}</table>
          <div class="sitno">širina × visina (debljina) u mm; nove mere frontova i leđa su približne – tačne posle „Primeni“. Debljine ploča, trake i dezeni ostaju.</div>`;
        const kraj = { levo: -1, gore: -1, pozadi: -1, sredina: 0, desno: 1, dole: 1, napred: 1 };
        $("slika").innerHTML = pogled("spreda", P.sirina, s, kraj[ST.S], P.visina, v, kraj[ST.V]) + pogled("odozgo (zid gore)", P.sirina, s, kraj[ST.S], P.dubina, d, kraj[ST.D]);
      }
      function primeni() {
        if (MERE.some(([id]) => $(id).className === "los")) { $("por").innerHTML = '<span class="greska">⚠ Upišite meru brojem, npr. 600 ili 200+18.</span>'; return; }
        $("por").textContent = "Menjam…";
        sketchup.primeni(JSON.stringify(nove()));
      }
      sketchup.spremno("");
      </script></body></html>
    HTML

    # ---------- izmena na mestu (bez ponovnog uvoza cele kuhinje) ----------
    # kuhinja (koren) i kad je korisnik stavi u drugu grupu ili komponentu
    def nadji_koren(pid = nil, ents = Sketchup.active_model.entities, dubina = 0)
      return nil if dubina > 5
      ents.each do |e|
        next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
        v = e.get_attribute("mist", "projekat_id").to_s
        return e if !v.empty? && (pid.nil? || v == pid.to_s)
        r = nadji_koren(pid, e.definition.entities, dubina + 1)
        return r if r
      end
      nil
    end

    def svi_koreni(ents = Sketchup.active_model.entities, dubina = 0, out = [])
      return out if dubina > 5
      ents.each do |e|
        next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
        if e.get_attribute("mist", "projekat_id").to_s.empty? then svi_koreni(e.definition.entities, dubina + 1, out) else out << e end
      end
      out
    end

    def entiteti_korena(koren) koren.is_a?(Sketchup::Group) ? koren.entities : koren.definition.entities end

    # put od modela do kuhinje (za otvaranje kuhinje kad je u drugoj grupi)
    def put_do_korena(koren)
      put = [koren]
      cur = koren
      while cur.parent.is_a?(Sketchup::ComponentDefinition)
        inst = cur.parent.instances.first
        break unless inst
        put.unshift(inst)
        cur = inst
      end
      put
    end

    # položaj jedinice (poz = [pocetak zida, pravac, normala, x duž zida]) → transformacija u okviru kuhinje
    def transformacija_poz(poz)
      niz = begin
        JSON.parse(poz.to_s)
      rescue StandardError
        []
      end
      po, pr, no, x = niz.is_a?(Array) ? niz : []
      po ||= [0, 0]; pr ||= [1, 0]; no ||= [0, 1]
      po, pr, no = ogledalo(po), ogledalo(pr), ogledalo(no)   # isto kao ploca
      x = x.to_f
      Geom::Transformation.axes(Geom::Point3d.new((po[0].to_f + pr[0].to_f * x).cm, (po[1].to_f + pr[1].to_f * x).cm, 0),
                                Geom::Vector3d.new(pr[0].to_f, pr[1].to_f, 0), Geom::Vector3d.new(no[0].to_f, no[1].to_f, 0), Z_AXIS)
    end

    # komponente ploča koje su već u modelu (isti naziv, mere, materijal i kant) – novi korpusi koriste iste
    def postojece_definicije(model)
      out = {}
      model.definitions.each do |d|
        next unless d.valid? && !d.group? && !d.image? && d.get_attribute("mist", "ocl")   # stare ploče (dezen na površinama) se ne koriste ponovo
        k = d.get_attribute("mist", "kljuc_def").to_s
        out[k] ||= d unless k.empty?
      end
      out
    end

    # skica prostora iz mera (nacrtaj_prostor) za ovaj projekat: osnova (prvi zid) sačuvana na grupi
    def osnova_skice(ents, pid)
      return nil if pid.empty?
      g = ents.grep(Sketchup::Group).reverse.find { |e| e.get_attribute("mist", "prostor_projekat").to_s == pid }
      g && (s = g.get_attribute("mist", "osnova")) ? JSON.parse(s) : nil
    rescue StandardError
      nil
    end
    # ---------- anker tačka ----------
    # Anker = levi donji ugao kuhinje na podu (sa nogicama), uz zid: kod L i П ugao levog i čeonog zida, kod ravne levi kraj zida.
    # U aplikaciji je to uvek tačka 0,0, pa izmene (širine, dužine, oblik) rastu od nje i kuhinja se ne pomera.
    # napred = pravac u koji gledaju frontovi čeonog zida (vodoravan); z tačke = pod
    def anker_transformacija(tacka, napred)
      n = Geom::Vector3d.new(napred[0].to_f, napred[1].to_f, 0)
      # kuhinja u svojim osama: napred +Y, udesno −X (vidi ogledalo)
      Geom::Transformation.axes(tacka, Geom::Vector3d.new(n.y, -n.x, 0).normalize, n.normalize, Z_AXIS)
    end

    # početni pravac: po nacrtanom prostoru, inače ka kameri (kuhinja se vidi spreda)
    def anker_napred(paket)
      pr = paket["projekat"] || {}
      osn = (pr["prostor"] || {})["osnova"] || osnova_skice(Sketchup.active_model.entities, pr["id"].to_s)
      zidovi = (paket["model"] || {})["zidovi"] || []
      zm = zidovi.find { |z| z["kljuc"] == (osn || {})["zid"] }
      if osn && zm && osn["normala"]
        ceoni = zidovi.find { |z| z["uloga"] == "nazad" } || zidovi[0]
        a, b, w = ogledalo(zm["normala"]), ogledalo(ceoni["normala"]), osn["normala"].map(&:to_f)
        c, s = a[0] * b[0] + a[1] * b[1], a[0] * b[1] - a[1] * b[0]        # ugao od tog zida do čeonog
        return [w[0] * c - w[1] * s, w[0] * s + w[1] * c]
      end
      k = Sketchup.active_model.active_view.camera
      v = [k.eye.x.to_f - k.target.x.to_f, k.eye.y.to_f - k.target.y.to_f]
      v = [-k.up.x.to_f, -k.up.y.to_f] if v[0].abs + v[1].abs < 0.001     # pogled odozgo
      v[0].abs > v[1].abs ? [v[0] <=> 0, 0] : [0, v[1] > 0 ? 1 : -1]
    rescue StandardError
      [0, -1]
    end

    # obris kuhinje za prikaz uz miš: okvir svakog elementa (u osama kuhinje), parovi tačaka za linije
    def anker_obris(paket)
      m = paket["model"] || {}
      zidovi = (m["zidovi"] || []).map { |z| [z["kljuc"], z] }.to_h
      (m["elementi"] || []).flat_map do |el|
        b = (el["delovi"] || []).map { |d| d["box"].map(&:to_f) }
        next [] if b.empty?
        z = zidovi[el["zid"]] || { "pocetak" => [0, 0], "pravac" => [1, 0], "normala" => [0, 1] }
        po, pr, no = ogledalo(z["pocetak"]), ogledalo(z["pravac"]), ogledalo(z["normala"])
        x = [b.map { |q| q[0] }.min, b.map { |q| q[1] }.max].map { |v| v + el["x"].to_f }
        y = [b.map { |q| q[2] }.min, b.map { |q| q[3] }.max]
        h = [b.map { |q| q[4] }.min, b.map { |q| q[5] }.max]
        t = ->(i, j, k) { Geom::Point3d.new((po[0] + pr[0] * x[i] + no[0] * y[j]).cm, (po[1] + pr[1] * x[i] + no[1] * y[j]).cm, h[k].cm) }
        [0, 1].flat_map { |i| [0, 1].flat_map { |j| [t.(0, i, j), t.(1, i, j), t.(i, 0, j), t.(i, 1, j), t.(i, j, 0), t.(i, j, 1)] } }
      end
    end

    def pokreni_anker(paket, koren = nil)
      model = Sketchup.active_model
      begin model.active_path = nil rescue nil end
      alat = AnkerAlat.new(paket, koren)
      @anker_alat = nil                              # prethodni nezavršen klik se tiho zamenjuje
      skp_napred
      model.select_tool(alat)
      @anker_alat = alat
      Sketchup.focus if Sketchup.respond_to?(:focus)
    end

    # klik na anker: nov uvoz se crta tu, a postojeća kuhinja se samo premesti
    def anker_kliknut(alat, tacka, napred)
      @anker_alat = nil
      tr = anker_transformacija(tacka, napred)
      Sketchup.active_model.select_tool(nil)
      javi_anker(alat.pid, "postavljeno")
      t = UI.start_timer(0.05, false) do
        UI.stop_timer(t)                              # poruka u tajmeru ga inače ponavlja
        if alat.koren then premesti_koren(alat.koren, tr) else uvezi_paket(alat.paket, tr) end
      end
    end

    def anker_prekinut(alat)
      return unless @anker_alat.equal?(alat)
      @anker_alat = nil
      javi_anker(alat.pid, "odustao")
      javi_projekte_u_modelu                          # neuvezena kuhinja nije u modelu: aplikacija ne šalje izmene
    end

    def javi_anker(pid, stanje)
      @dlg.execute_script("window.mistAnker && window.mistAnker(#{JSON.generate(pid.to_s)}, #{JSON.generate(stanje)})") if @dlg
    end

    # kuhinja koja je već u modelu → nova anker tačka (aplikacija i meni)
    def premesti_na_anker(pid = nil)
      koren = nadji_koren(pid.to_s.empty? ? nil : pid.to_s)
      paket = koren ? JSON.parse(koren.get_attribute("mist", "paket").to_s) : nil
      unless paket
        javi_anker(pid, "odustao")
        return MiSt::Kuhinja.poruka_su("U modelu nema kuhinje iz aplikacije Konfirmator.\nPrvo je uvezite (⬆ Izvezi).")
      end
      pokreni_anker(paket, koren)
    rescue StandardError => e
      MiSt::Kuhinja.poruka_su("Premeštanje nije uspelo:\n#{e.message}")
    end

    def premesti_koren(koren, tr)
      raise "Kuhinja više nije u modelu." unless koren.valid?
      model = Sketchup.active_model
      put = put_do_korena(koren)[0...-1]               # kuhinja u drugoj grupi: tačka sveta → ose te grupe
      van = put.inject(Geom::Transformation.new) { |a, g| a * g.transformation }
      model.start_operation("Konfirmator: anker tačka", true)
      koren.transformation = van.inverse * tr
      model.commit_operation
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      MiSt::Kuhinja.poruka_su("Premeštanje nije uspelo:\n#{e.message}")
    end

    # Alat: obris kuhinje prati miš, klik postavlja anker; ← → okreću za 90°, Esc odustaje
    class AnkerAlat
      attr_reader :paket, :koren, :pid
      def initialize(paket, koren = nil)
        @koren = koren
        @pid = (paket["projekat"] || {})["id"].to_s
        @napred = MiSt::Kuhinja.anker_napred(paket)
        novi_paket(paket)
      end

      def novi_paket(paket)
        @paket = paket.reject { |k, _| k == "zameni" }    # još nije u modelu: i posle izmene u aplikaciji ovo je nov uvoz
        @obris = MiSt::Kuhinja.anker_obris(paket)
      end

      def activate
        @ip = Sketchup::InputPoint.new
        uputstvo
        Sketchup.active_model.active_view.invalidate
      end

      def resume(view)
        uputstvo
        view.invalidate
      end

      def deactivate(view)
        view.invalidate
        MiSt::Kuhinja.anker_prekinut(self)
      end

      def onMouseMove(_flags, x, y, view)
        @ip.pick(view, x, y)
        view.tooltip = @ip.tooltip
        view.invalidate
      end

      def onLButtonDown(_flags, x, y, view)
        @ip.pick(view, x, y)
        MiSt::Kuhinja.anker_kliknut(self, @ip.position, @napred) if @ip.valid?
      end

      def onKeyDown(key, _repeat, _flags, view)
        if key == VK_LEFT then @napred = [-@napred[1], @napred[0]]
        elsif key == VK_RIGHT then @napred = [@napred[1], -@napred[0]]
        else return false
        end
        view.invalidate
        true
      end

      def onCancel(_reason, _view)
        Sketchup.active_model.select_tool(nil)
      end

      def getExtents
        bb = Geom::BoundingBox.new
        bb.add(tacke) if @ip && @ip.valid? && !@obris.empty?
        bb
      end

      def draw(view)
        return unless @ip && @ip.valid?
        @ip.draw(view)
        view.line_width = 2
        view.line_stipple = ""
        view.drawing_color = Sketchup::Color.new(210, 50, 45)
        view.draw(GL_LINES, tacke) unless @obris.empty?
        view.draw_points([@ip.position], 14, 2, Sketchup::Color.new(210, 50, 45))
      end

      private

      def tacke
        tr = MiSt::Kuhinja.anker_transformacija(@ip.position, @napred)
        @obris.map { |p| p.transform(tr) }
      end

      def uputstvo
        Sketchup.status_text = "MiSt: kliknite LEVI DONJI UGAO kuhinje na podu, uz zid (kod L i П ugao dva zida).  ← → okreću kuhinju,  Esc odustaje."
      end
    end
    # ---------- klik na ploču: dezen i trake ----------
    # Pravac goda ploče, isto pravilo kao krojna lista u aplikaciji: { "osa" => vektor u modelu, "duz" => god ide po dužini } ili nil (jednobojno / ne zna se).
    # Ploče iz aplikacije: frontovi i maske naviše, ležeći delovi od zida ka prostoru, radna ploča duž zida. Ostale ploče: po crvenoj osi, kao OpenCutList.
    def god_ploce(defn, tr, ose, mat, naziv)
      return nil if mat && mat.get_attribute(OCL, "grained") == false
      sve = [X_AXIS, Y_AXIS, Z_AXIS]
      tip = defn.get_attribute("mist", "mat").to_s
      po_osi = defn.get_attribute("mist", "god_x") || defn.get_attribute("mist", "oblik_ploce")   # X osa je god
      if tip.empty? || po_osi
        i = { "d" => 0, "s" => 1 }[osa_x(ose)]
        return nil unless i
        t = naziv.gsub(/\([^)]*\)/, "")                        # široki front koji stoji uspravno: god naviše
        if !po_osi && t =~ /front|klapn|vrata/i && t !~ /bočn|bocn|zadnj|dno|leđ|ledj|mask|lajsn|cokl|korpus/i && (ose[0][0] - ose[1][0]).to_f > 0.12
          v = ose[1][1].transform(tr)
          i = 1 if v.length > 0 && (v.z.to_f / v.length.to_f).abs > 0.99
        end
      else
        d = sve.map { |o| m = ose.find { |_, q| q.parallel?(o) }; m ? m[0].to_f : 0.0 }
        return nil if d.include?(0.0)
        osa = osa_goda(tip, naziv, defn.get_attribute("mist", "pravac"), d.map { |v| v * 2.54 }, mat)
        i = ose[0][1].parallel?(sve[osa]) ? 0 : 1
      end
      { "osa" => ose[i][1].transform(tr), "duz" => i.zero? }
    end

    # linije goda na jednoj velikoj strani: [[od, do], …] u modelu, samo unutar ploče (i oko otvora); srednja najduža nosi strelice
    def linije_goda(petlje, osa)
      t = petlje.first
      g = osa.clone.normalize
      n = nil
      t.each_index { |k| w = (t[(k + 1) % t.size] - t[k]) * g; n = w if w.length > 0 && (n.nil? || w.length > n.length) }
      return [[], []] unless n
      s = (n.normalize * g).normalize
      p0 = t[0]
      uv = petlje.map { |p| p.map { |q| w = q - p0; [(w % g).to_f, (w % s).to_f] } }
      vmin, vmax = uv[0].map(&:last).minmax
      br = [[((vmax - vmin) * 25.4 / 55).round, 3].max, 13].min
      br += 1 if br.even?
      tacka = ->(u, v) { Geom::Point3d.new(p0.x + g.x * u + s.x * v, p0.y + g.y * u + s.y * v, p0.z + g.z * u + s.z * v) }
      duzi = []
      br.times do |k|
        v = vmin + (vmax - vmin) * (k + 0.5) / br
        x = uv.flat_map { |p| p.each_index.map { |j| a, b = p[j], p[(j + 1) % p.size]; (a[1] > v) == (b[1] > v) ? nil : a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) } }.compact.sort
        x.each_slice(2) { |a, b| duzi << [a, b, v, k] if b && b - a > 0.4 }
      end
      return [[], []] if duzi.empty?
      sr = duzi.select { |q| q[3] == br / 2 }.max_by { |q| q[1] - q[0] } || duzi.max_by { |q| q[1] - q[0] }
      kraj = ->(a, b, d) { r = (b - a) * d; [a + r, b - r] }
      linije = duzi.map { |q| a, b = kraj.(q[0], q[1], q.equal?(sr) ? 0.03 : 0.08 + 0.05 * (q[3] % 2)); [tacka.(a, q[2]), tacka.(b, q[2])] }
      a, b = kraj.(sr[0], sr[1], 0.03)
      h = [(b - a) * 0.12, (vmax - vmin) * 0.16, 3.0].min
      strelice = [[a, 1], [b, -1]].flat_map { |u, z| [1, -1].map { |w| [tacka.(u, sr[2]), tacka.(u + z * h, sr[2] + w * h * 0.6)] } }
      [linije, strelice]
    end

    # put: [grupa/komponenta, …, ploča] od modela do ploče; tr: ploča → model. Ista pravila kao učitavanje u aplikaciju (ploce_3d), ništa se ne menja.
    def podaci_ploce(put, tr)
      e = put.last
      defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
      lica = defn.entities.grep(Sketchup::Face)
      ime = ->(x) { (x.name.to_s.empty? ? (x.respond_to?(:definition) ? x.definition.name.to_s : "") : x.name.to_s).sub(/#\d+\z/, "") }
      mat_e = put.reverse.map(&:material).compact.first
      osn = { "naziv" => ime.(e), "element" => put.size > 1 ? ime.(put[-2]) : "" }
      unless lica.size >= 6 && defn.entities.grep(Sketchup::Group).empty? && defn.entities.grep(Sketchup::ComponentInstance).empty?
        return osn.merge("ploca" => false, "dezen" => mat_e ? mat_e.display_name : "", "boja" => mat_e, "ivice" => [])
      end
      ose = ose_dela(defn, tr)
      velike = lica.sort_by { |x| -x.area }.first(2)
      mat = materijal_ploce(e, velike, mat_e)
      ogl = ([mat_e] + velike.flat_map { |x| [x.material, x.back_material] }).compact.find { |m| m.display_name =~ /mirror|ogledal/i }
      ima = ->(x) { x.material && !sirova?(x.material) && x.material != mat && !velike.map(&:material).include?(x.material) }
      poli = ->(f) { f.outer_loop.vertices.map { |v| v.position.transform(tr) } }
      mm = ose.map { |v, _| (v.to_f * 254).round / 10.0 }
      ivice = []
      [[ose[1][1], 0, "duža"], [ose[0][1], 1, "kraća"]].each do |osa, i, vrsta|
        str = (lica - velike).select { |x| x.normal.parallel?(osa) }
        str = str.select { |x| ima.(x) } + str.reject { |x| ima.(x) }
        str.first(2).each { |f| ivice << { "broj" => ivice.size + 1, "vrsta" => vrsta, "mera" => mm[i], "traka" => ima.(f) ? f.material.display_name : nil, "tacke" => poli.(f) } }
      end
      d2 = druga_strana(velike, mat_e, mat)
      osn.merge("ploca" => true, "mere" => mm, "dezen" => (ogl || mat) ? (ogl || mat).display_name : "", "boja" => ogl || mat, "druga" => ogl ? nil : d2, "ivice" => ivice, "strane" => velike.map { |f| poli.(f) },
                "god" => god_ploce(defn, tr, ose, ogl || mat, ime.(e)), "bez_goda" => ogl ? true : (mat && mat.get_attribute(OCL, "grained") == false),
                "petlje" => velike.map { |f| [f.outer_loop, *f.loops.reject(&:outer?)].map { |l| l.vertices.map { |v| v.position.transform(tr) } } })
    end

    def mera_tekst(v) v == v.round ? v.round.to_s : v.to_s.sub(".", ",") end

    # redovi natpisa: [[tekst, :naslov | :opis | :traka | :bez | :upozorenje], …]
    def redovi_ploce(d)
      r = [[d["naziv"].empty? ? "Ploča" : d["naziv"], :naslov]]
      pod = [d["element"], d["mere"] && d["mere"].map { |v| mera_tekst(v) }.join(" × ") + " mm"].compact.reject(&:empty?).join(" · ")
      r << [pod, :opis] unless pod.empty?
      r << ["Dezen: " + (d["dezen"].empty? ? "nema (ploča nije obojena)" : d["dezen"]), d["dezen"].empty? ? :upozorenje : :dezen]
      if d["god"] && !d["bez_goda"]
        r << ["God: po #{d['god']['duz'] ? 'dužoj' : 'kraćoj'} strani, #{mera_tekst(d['mere'][d['god']['duz'] ? 0 : 1])} mm (linije na ploči)", :god]
      elsif d["ploca"]
        r << [d["bez_goda"] ? "God: nema (jednobojno)" : "God: smer nije određen", :bez]
      end
      r << ["Druga strana: " + d["druga"], :upozorenje] if d["druga"]
      return r << ["Ovo nije obična ploča (poseban oblik ili više delova u istoj grupi).", :upozorenje] unless d["ploca"]
      if d["ivice"].none? { |i| i["traka"] }
        r << ["Trake: nema ni na jednoj ivici", :bez]
      else
        d["ivice"].each { |i| r << ["#{i['broj']}  #{i['vrsta']} ivica #{mera_tekst(i['mera'])} mm: #{i['traka'] || 'bez trake'}", i["traka"] ? :traka : :bez, i["broj"]] }
      end
      r
    end

    def pokazi_podatke_ploce
      model = Sketchup.active_model
      return unless model
      if @alat_podaci then model.select_tool(nil)
      else model.select_tool(PodaciAlat.new)
      end
    end

    def alat_podaci(v = :citaj) v == :citaj ? @alat_podaci : (@alat_podaci = v) end

    # Alat: klik na ploču pokazuje natpis (dezen, trake) i obeležava ivice sa trakom; model se ne menja
    class PodaciAlat
      BOJE = { naslov: [255, 255, 255], opis: [190, 182, 170], dezen: [240, 200, 120], traka: [130, 225, 160], god: [255, 214, 90], bez: [170, 165, 158], upozorenje: [255, 150, 130] }.freeze

      def activate
        MiSt::Kuhinja.alat_podaci(self)
        m = Sketchup.active_model
        m.close_active while m.active_path        # tačke i materijali se čitaju od modela naniže
        uputstvo
        m.active_view.invalidate
      end

      def deactivate(view)
        MiSt::Kuhinja.alat_podaci(nil)
        view.invalidate
      end

      def resume(view)
        uputstvo
        view.invalidate
      end

      def onCancel(_razlog, view)
        if @d
          @d = nil
          view.invalidate
        else
          Sketchup.active_model.select_tool(nil)
        end
      end

      def onLButtonDown(_flags, x, y, view)
        nadjena = nadji(view, x, y)
        @d = nadjena && MiSt::Kuhinja.podaci_ploce(*nadjena)
        @redovi = @d && MiSt::Kuhinja.redovi_ploce(@d)
        @mesto = [x, y]
        Sketchup.status_text = @redovi ? @redovi.map(&:first).join("  |  ") : "MiSt: ovde nema ploče – kliknite na ploču."
        view.invalidate
      rescue StandardError => e
        @d = nil
        Sketchup.status_text = "MiSt: ploča nije pročitana (#{e.message})"
        view.invalidate
      end

      # ploča ispod miša: [put grupa do ploče, transformacija]
      def nadji(view, x, y)
        ph = view.pick_helper
        ph.do_pick(x, y)
        lice = ph.picked_face
        i = (0...ph.count).find { |k| (p = ph.path_at(k)) && lice && p.last == lice } || (ph.count > 0 ? 0 : nil)
        return nil unless i
        put = ph.path_at(i).select { |q| q.is_a?(Sketchup::Group) || q.is_a?(Sketchup::ComponentInstance) }
        return nil if put.empty?
        [put, put.map(&:transformation).inject { |a, b| a * b }]
      end

      def draw(view)
        return unless @d
        na = ->(t) { t.map { |q| s = view.screen_coords(q); Geom::Point3d.new(s.x, s.y, 0) } }
        view.line_stipple = ""
        view.line_width = 2
        view.drawing_color = Sketchup::Color.new(31, 111, 181)
        (@d["strane"] || []).each { |t| view.draw2d(GL_LINE_LOOP, na.(t)) }
        god(view, na)
        imaju = @d["ivice"].any? { |i| i["traka"] }
        @d["ivice"].each do |i|
          t = na.(i["tacke"])
          if i["traka"]
            view.drawing_color = Sketchup::Color.new(46, 160, 90, 170)
            view.draw2d(GL_POLYGON, t)
            view.line_width = 4
            view.drawing_color = Sketchup::Color.new(30, 130, 70)
            view.draw2d(GL_LINE_LOOP, t)
          end
          krug(view, t, i) if imaju
        end
        natpis(view)
      end

      private

      def uputstvo
        Sketchup.status_text = "MiSt: kliknite na ploču – pokazuje dezen, trake (zeleni krug sa brojem) i smer goda. Esc sklanja natpis, još jednom Esc gasi alat."
      end

      # smer goda: linije na strani ploče koja gleda ka korisniku
      def god(view, na)
        return if !@d["god"] || @d["bez_goda"] || (@d["petlje"] || []).empty?
        oko = view.camera.eye
        petlje = @d["petlje"].min_by { |p| t = p[0]; Geom::Point3d.new(t.sum { |q| q.x.to_f } / t.size, t.sum { |q| q.y.to_f } / t.size, t.sum { |q| q.z.to_f } / t.size).distance(oko).to_f }
        linije, strelice = MiSt::Kuhinja.linije_goda(petlje, @d["god"]["osa"])
        return if linije.empty?
        [[5, [40, 28, 12, 150]], [2, [255, 198, 41]]].each do |w, b|      # tamna podloga: vidi se i na svetlom i na tamnom dezenu
          view.line_width = w
          view.drawing_color = Sketchup::Color.new(*b)
          view.draw2d(GL_LINES, na.((linije + strelice).flatten(1)))
        end
      end

      def krug(view, t, i, cx = nil, cy = nil)
        cx ||= t.sum(&:x) / t.size
        cy ||= t.sum(&:y) / t.size
        k = (0...20).map { |a| Geom::Point3d.new(cx + 10 * Math.cos(a * Math::PI / 10), cy + 10 * Math.sin(a * Math::PI / 10), 0) }
        view.drawing_color = i["traka"] ? Sketchup::Color.new(30, 130, 70) : Sketchup::Color.new(120, 115, 108)
        view.draw2d(GL_POLYGON, k)
        pisi(view, cx - 4, cy - 8, i["broj"].to_s, [255, 255, 255], true)
      end

      def pisi(view, x, y, tekst, boja, deblje = false)
        view.draw_text(Geom::Point3d.new(x, y, 0), tekst, size: 10, bold: deblje, color: Sketchup::Color.new(*boja))
      end

      def sirina(view, tekst, deblje)
        b = view.respond_to?(:text_bounds) ? view.text_bounds(Geom::Point3d.new(0, 0, 0), tekst, size: 10, bold: deblje) : nil
        b ? b.width.to_f : tekst.length * 7.5
      rescue StandardError
        tekst.length * 7.5
      end

      def natpis(view)
        red = 22
        w = @redovi.map { |t, v, _| sirina(view, t, v == :naslov) }.max + 24
        w += 22 if @d["boja"]
        h = @redovi.size * red + 16
        x = [[@mesto[0] + 26, view.vpwidth - w - 8].min, 8].max
        y = [[@mesto[1] + 16, view.vpheight - h - 8].min, 8].max
        p4 = ->(a, b, c, d) { [[a, b], [c, b], [c, d], [a, d]].map { |q| Geom::Point3d.new(q[0], q[1], 0) } }
        view.drawing_color = Sketchup::Color.new(28, 23, 18, 235)
        view.draw2d(GL_POLYGON, p4.(x, y, x + w, y + h))
        view.line_width = 2
        view.drawing_color = Sketchup::Color.new(210, 169, 100)
        view.draw2d(GL_LINE_LOOP, p4.(x, y, x + w, y + h))
        @redovi.each_with_index do |(t, v, broj), i|
          tx = x + 12
          ty = y + 8 + i * red
          if t.start_with?("Dezen:") && @d["boja"]
            c = @d["boja"].color
            view.drawing_color = Sketchup::Color.new(c.red, c.green, c.blue)
            view.draw2d(GL_POLYGON, p4.(tx, ty + 1, tx + 14, ty + 15))
            tx += 20
          end
          if broj                                              # isti zeleni krug sa brojem kao na ploči
            krug(view, nil, { "traka" => v == :traka, "broj" => broj }, tx + 9, ty + 8)
            t = t.sub(/\A\d+\s+/, "")
            tx += 26
          end
          pisi(view, tx, ty, t, BOJE[v], v == :naslov)
        end
      end
    end

    # ---------- izbor korpusa: SketchUp <-> aplikacija ----------
    def koren_kuhinje(pid = nil)
      nadji_koren(pid)
    end

    def javi_projekte_u_modelu
      return unless @dlg
      ids = svi_koreni.map { |g| g.get_attribute("mist", "projekat_id").to_s }.reject(&:empty?).uniq
      @dlg.execute_script("window.mistModelProjekti && window.mistModelProjekti(#{JSON.generate(ids)})")
    end

    # aplikacija -> SketchUp: izaberi grupu korpusa (kljuc „A:d:3“)
    def izaberi_korpus(kljuc)
      model = Sketchup.active_model
      koren = koren_kuhinje
      return unless koren && kljuc
      g = entiteti_korena(koren).grep(Sketchup::Group).find { |x| x.get_attribute("mist", "kljuc").to_s == kljuc.to_s }
      return unless g
      @tiho = true
      begin model.active_path = put_do_korena(koren) rescue nil end
      model.selection.clear
      model.selection.add(g)
      @zadnji_kljuc = kljuc.to_s
    ensure
      @tiho = false
    end

    # SketchUp -> aplikacija: klik na korpus (ili deo u njemu) javlja oznaku korpusa
    def kljuc_iz_izbora(model)
      kandidati = model.selection.to_a + (model.active_path || []).reverse
      deo = nil                                          # korpus u stubu (fiokar, niše, gornji): „A:d:1:gornji“
      kandidati.each do |e|
        next unless e.respond_to?(:get_attribute)
        v = e.get_attribute("mist", "vrsta").to_s
        deo ||= v.sub("stub_", "") if v.start_with?("stub_")
        k = e.get_attribute("mist", "kljuc").to_s
        return deo ? "#{k}:#{deo}" : k unless k.empty?
      end
      nil
    end

    class PosmatracIzbora < Sketchup::SelectionObserver
      def onSelectionBulkChange(sel) MiSt::Kuhinja.izbor_promenjen(sel.model) end
      def onSelectionAdded(sel, _e) MiSt::Kuhinja.izbor_promenjen(sel.model) end
    end

    def izbor_promenjen(model)
      return if @tiho || !@dlg || !@dlg.visible?
      k = kljuc_iz_izbora(model)
      return if k.nil? || k == @zadnji_kljuc
      @zadnji_kljuc = k
      koren = (model.active_path || []).find { |e| !e.get_attribute("mist", "projekat_id").to_s.empty? }   # kuhinja može biti i u drugoj grupi
      pid = koren ? koren.get_attribute("mist", "projekat_id").to_s : ""
      @dlg.execute_script("window.mistIzaberiKorpus && window.mistIzaberiKorpus(#{JSON.generate(k)}, #{JSON.generate(pid)})")
    rescue StandardError
      nil
    end

    def dodaj_posmatraca
      ukloni_posmatraca
      @posmatrac = PosmatracIzbora.new
      Sketchup.active_model.selection.add_observer(@posmatrac)
    end

    def ukloni_posmatraca
      Sketchup.active_model.selection.remove_observer(@posmatrac) if @posmatrac
      @posmatrac = nil
    rescue StandardError
      nil
    end

    unless file_loaded?(__FILE__)
      meni = UI.menu("Extensions").add_submenu("Konfirmator")
      meni.add_item("Otvori aplikaciju Konfirmator…") { MiSt::Kuhinja.otvori_aplikaciju }
      meni.add_item("Jedan korpus (podešavanja → ubaci u model)…") { MiSt::Kuhinja.otvori_jedan_korpus }
      meni.add_item("📏 Promeni mere izabranog korpusa…") { MiSt::Kuhinja.otvori_promenu_mera }
      meni.add_separator
      meni.add_item("Uvezi projekat iz fajla (.mist)…") { MiSt::Kuhinja.uvezi_iz_fajla }
      meni.add_item("Uvezi projekat sa GitHub-a…") { MiSt::Kuhinja.uvezi_sa_githuba }
      meni.add_item("📍 Premesti kuhinju na anker tačku (klik)…") { MiSt::Kuhinja.premesti_na_anker }
      meni.add_item("Preuzmi model sa GitHub-a i ubaci u SketchUp…") { MiSt::Kuhinja.preuzmi_model_sa_githuba }
      meni.add_item("Pošalji projekat iz modela na GitHub") { MiSt::Kuhinja.posalji_na_github }
      meni.add_separator
      meni.add_item("GitHub i adresa aplikacije…") { MiSt::Kuhinja.podesavanja_github }
      meni.add_item("🔗 Poveži sa postojećim uređajem (kod)…") { MiSt::Kuhinja.povezi_kodom }
      meni.add_item("🔗 Kod za drugi uređaj…") { MiSt::Kuhinja.prikazi_kod }
      meni.add_separator
      meni.add_item("Analiziraj prostor i predloži kuhinju…") { MiSt::Kuhinja.analiziraj_prostor }
      meni.add_item("Prepoznaj ručno nacrtanu kuhinju (ponuda)…") { MiSt::Kuhinja.prepoznaj_rucni_model }
      meni.add_item("Izvezi model za aplikaciju (.json – telefon, Windows)…") { MiSt::Kuhinja.izvezi_delove_json }
      meni.add_item("Izvezi materijale (OpenCutList)…") { MiSt::Kuhinja.izvezi_opencutlist }
      meni.add_item("Ispravi smer godova (kao u aplikaciji)") { MiSt::Kuhinja.popravi_godove }
      meni.add_item("Popravi dezene za OpenCutList (stari modeli)") { MiSt::Kuhinja.popravi_dezene_ocl }
      meni.add_item("Proveri ažuriranje dodatka") { MiSt::Kuhinja.proveri_azuriranje(true) }
      UI.start_timer(10, false) { MiSt::Kuhinja.proveri_u_pozadini }   # pri pokretanju SketchUp-a: nova verzija sa GitHub-a se instalira sama
      file_loaded(__FILE__)
    end
  end
end
MiSt::Kuhinja.pokreni_azuriranje
load File.join(File.dirname(__FILE__), "trake.rb")
load File.join(File.dirname(__FILE__), "most.rb")
MiSt::Most.pokreni
