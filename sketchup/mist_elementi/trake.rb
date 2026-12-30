# encoding: UTF-8
# Natpisi na kant trakama („ABS 2 mm“, „PVC 0,5 mm“) i sirova iverica na ivicama bez trake (2.11.0).
# Natpis je deo teksture trake: nema novih ploha, pa OpenCutList, krojna lista i mere ostaju iste. Slike se prave ovde (PNG), bez drugih programa.
require 'json'
require 'zlib'
require 'base64'
require 'tmpdir'
require 'digest/md5'

module MiSt
  module Kuhinja
    PLOCICA_MM = [250, 100].freeze     # veličina slike trake u modelu; natpis je u sredini, a na ivici se vidi samo srednji pojas
    PLOCICA_PX = 4                     # tačaka po milimetru (1000 × 400)
    SIROVA = "Iverica bez trake".freeze
    BEZ_IVERICE = /staklo|ogledal|mirror|\bmdf\b|medijapan|\bhdf\b|kompakt|masiv|\balu|\bpvc\b|kamen|granit/i   # ploče kojima je sredina druga
    module_function

    # ---------- PNG (8 bita po boji) ----------
    # vraća { w:, h:, k: kanala, redovi: [bajtovi] }; najvise: koliko redova odozgo treba
    def png_citaj(b, najvise = nil)
      raise "nije PNG" unless b.byteslice(0, 8) == "\x89PNG\r\n\x1a\n".b
      i, idat, plte, w, h, tip = 8, String.new.b, nil, 0, 0, 0
      while i < b.bytesize
        n = b.byteslice(i, 4).unpack1("N"); vrsta = b.byteslice(i + 4, 4); d = b.byteslice(i + 8, n)
        case vrsta
        when "IHDR" then w, h, bit, tip, _, _, ispr = d.unpack("NNCCCCC"); raise "PNG vrsta" unless bit == 8 && ispr == 0
        when "PLTE" then plte = d.bytes.each_slice(3).to_a
        when "IDAT" then idat << d
        when "IEND" then break
        end
        i += 12 + n
      end
      k = { 0 => 1, 2 => 3, 3 => 1, 4 => 2, 6 => 4 }.fetch(tip)
      sirovo, duz = Zlib::Inflate.inflate(idat), w * k
      pre = Array.new(duz, 0)
      redovi = Array.new([h, najvise || h].min) do |y|
        f, *r = sirovo.byteslice(y * (duz + 1), duz + 1).bytes
        case f
        when 1 then (k...duz).each { |x| r[x] = (r[x] + r[x - k]) & 255 }
        when 2 then duz.times { |x| r[x] = (r[x] + pre[x]) & 255 }
        when 3 then duz.times { |x| r[x] = (r[x] + (((x < k ? 0 : r[x - k]) + pre[x]) >> 1)) & 255 }
        when 4
          duz.times do |x|
            a, c, g = x < k ? 0 : r[x - k], x < k ? 0 : pre[x - k], pre[x]
            p = a + g - c; pa, pb, pc = (p - a).abs, (p - g).abs, (p - c).abs
            r[x] = (r[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? g : c)) & 255
          end
        end
        pre = r
      end
      case tip
      when 3 then redovi.map! { |r| r.flat_map { |v| plte[v] } }; k = 3
      when 0, 4 then redovi.map! { |r| r.each_slice(k).flat_map { |v, _| [v, v, v] } }; k = 3
      end
      { w: w, h: h, k: k, redovi: redovi }
    end

    def png_napravi(w, redovi)
      deo = ->(vrsta, d) { [d.bytesize].pack("N") + vrsta.b + d + [Zlib.crc32(vrsta.b + d)].pack("N") }
      "\x89PNG\r\n\x1a\n".b + deo.("IHDR", [w, redovi.size, 8, 2, 0, 0, 0].pack("NNCCCCC")) +
        deo.("IDAT", Zlib::Deflate.deflate(redovi.map { |r| "\0".b + r.pack("C*") }.join, 6)) + deo.("IEND", "".b)
    end

    # ---------- slika trake ----------
    # Dezen trake: komad 125 × 100 mm iz slike dezena (mala PNG slika) – čuva se u materijalu, pa dugme radi i bez interneta i na drugom računaru.
    def isecak_dezena(put, sirina_mm)
      png = File.join(Dir.tmpdir, "mist_isecak_#{Digest::MD5.hexdigest(put.to_s + File.mtime(put).to_f.to_s)}.png")
      File.exist?(png) || Sketchup::ImageRep.new(put).save_file(png)
      w = File.binread(png, 24).unpack("x16N")[0]
      po_mm = w / sirina_mm.to_f
      s = png_citaj(File.binread(png), [(PLOCICA_MM[1] * po_mm).ceil, 1].max)
      sir = [[(PLOCICA_MM[0] / 2 * po_mm).ceil, 1].max, s[:w], 500].min
      png_napravi(sir, s[:redovi].first(400).map { |r| s[:k] == 3 ? r.first(sir * 3) : r.first(sir * 4).each_slice(4).flat_map { |a| a.first(3) } })
    ensure
      begin File.delete(png) if png && File.exist?(png) rescue nil end
    end

    def slova_natpisa
      @slova ||= begin
        f = File.join(File.dirname(__FILE__), "teksture", "slova")
        { mesta: JSON.parse(File.read("#{f}.json", encoding: "UTF-8")), slika: png_citaj(File.binread("#{f}.png")) }
      end
    end

    # osnova razvučena na 500 × 400, zatim ogledalo (1000 × 400, nastavlja se bez šava), pa natpis u sredini
    def slika_trake(osnova, tekst)
      s = png_citaj(osnova)
      pw, ph = PLOCICA_MM[0] / 2 * PLOCICA_PX, PLOCICA_MM[1] * PLOCICA_PX
      tacke = Array.new(pw) { |x| q = [x * s[:w] / pw.to_f, s[:w] - 1].min; a = q.floor; [a * 3, [a + 1, s[:w] - 1].min * 3, ((q - a) * 256).to_i] }
      siroko = s[:redovi].map { |r| tacke.flat_map { |a, b, t| [0, 1, 2].map { |c| (r[a + c] * (256 - t) + r[b + c] * t) >> 8 } } }
      visina = siroko.size
      redovi = Array.new(ph) do |y|
        q = [y * visina / ph.to_f, visina - 1].min; a = q.floor; t = ((q - a) * 256).to_i
        r1, r2 = siroko[a], siroko[[a + 1, visina - 1].min]
        r = t.zero? || r1.equal?(r2) ? r1 : r1.zip(r2).map { |m, n| (m * (256 - t) + n * t) >> 8 }
        r + r.each_slice(3).to_a.reverse.flatten
      end
      napisi(redovi, pw * 2, tekst) unless tekst.to_s.empty?
      png_napravi(pw * 2, redovi)
    end

    def napisi(redovi, w, tekst)
      sl = slova_natpisa
      mesta = tekst.upcase.sub(/ MM\z/, " mm").chars.map { |c| sl[:mesta][c] }.compact
      x = (w - mesta.map { |m| m[2] }.sum) / 2
      y = (redovi.size - sl[:slika][:h]) / 2
      mesta.each do |od, sir, korak|
        sl[:slika][:redovi].each_with_index do |r, j|
          cilj = redovi[y + j]
          sir.times do |i|
            a = r[(od + i) * 4 + 3]
            next if a.zero?
            3.times { |c| p = (x + i - 3) * 3 + c; cilj[p] = (cilj[p] * (255 - a) + r[(od + i) * 4 + c] * a) / 255 }
          end
        end
        x += korak
      end
    end

    # „ABS 2 mm“ iz podataka aplikacije, a za stare i ručne materijale iz imena („H1334 ABS 2/22“) ili OpenCutList debljine
    def natpis_trake(mat, k = {})
      ime = "#{mat.name} #{mat.get_attribute(OCL, 'description')}"
      vrsta = k["vrsta"].to_s[/\b(ABS|PVC)\b/i] || ime[/\b(ABS|PVC)\b/i] || "TRAKA"
      deb = k["debljina"] || mat.name[%r{\b(?:ABS|PVC)\s*([\d.,]+)\s*[/x×]}i, 1] || (k.empty? ? mat.get_attribute(OCL, "thickness").to_s[/[\d.,]+/] : nil) || (vrsta =~ /PVC/i ? 0.5 : nil)
      deb = deb.to_s.tr(",", ".").to_f
      deb > 0 ? "#{vrsta.upcase} #{broj_mm(deb).tr('.', ',')} mm" : vrsta.upcase
    end

    def natpisi_ukljuceni?() citaj("natpisi_traka", "1") != "0" end

    def kant_materijal?(m) m.get_attribute("mist", "vrsta") == "kant" || m.get_attribute(OCL, "type").to_i == OCL_KANT end

    # Materijal trake dobija svoj dezen i natpis. k = podaci iz aplikacije (slika dezena, vrsta, debljina); bez njih se uzima tekstura koju već ima.
    def obelezi_traku(mat, k = {})
      url = k["slika"].to_s
      osnova = mat.get_attribute("mist", "osnova").to_s
      if url =~ %r{\Ahttps?://} && (osnova.empty? || mat.get_attribute("mist", "osnova_url") != url)
        if (put = skini_sliku(mat, url))
          osnova = Base64.strict_encode64(isecak_dezena(put, 1000))
          mat.set_attribute("mist", "osnova_url", url)
        end
      end
      if osnova.empty? && mat.texture                       # stariji uvoz ili ručno napravljena traka
        put = File.join(Dir.tmpdir, "mist_stara_#{Process.pid}_#{rand(10**9)}#{File.extname(mat.texture.filename.to_s)[/\A\.(png|jpe?g|bmp|tif)\z/i] || '.png'}")
        if mat.texture.write(put)
          osnova = Base64.strict_encode64(isecak_dezena(put, mat.texture.width * 25.4))
          File.delete(put) rescue nil
        end
      end
      if osnova.empty?                                      # traka bez slike: jedna boja
        b = mat.color
        boja = b ? [b.red, b.green, b.blue] : [235, 235, 235]
        osnova = Base64.strict_encode64(png_napravi(2, [boja * 2, boja * 2]))
      end
      natpis = natpis_trake(mat, k)
      tekst = natpisi_ukljuceni? ? natpis : ""
      otisak = Digest::MD5.hexdigest("1|#{osnova}|#{tekst}")
      return if mat.get_attribute("mist", "traka_slika") == otisak && mat.texture
      put = File.join(Dir.tmpdir, "mist_traka_#{otisak}.png")
      File.binwrite(put, slika_trake(Base64.decode64(osnova), tekst)) unless File.exist?(put) && File.size(put) > 200
      mat.texture = put
      mat.texture.size = PLOCICA_MM.map { |v| (v / 10.0).cm }
      mat.set_attribute("mist", "osnova", osnova)
      mat.set_attribute("mist", "traka_slika", otisak)
    rescue StandardError => e
      puts "MiSt natpis na traci (#{mat.name}): #{e.message}"
      tekstura(mat, url) if mat.texture.nil? && !url.to_s.empty?      # bez natpisa, ali sa dezenom kao ranije
    end

    # ---------- sirova iverica ----------
    def sirova?(m) !m.nil? && m.get_attribute("mist", "vrsta") == "sirova" end

    def sirova_iverica(model)
      mat = model.materials[SIROVA] || model.materials.add(SIROVA)
      return mat if sirova?(mat) && mat.texture
      mat.color = Sketchup::Color.new(201, 168, 115)
      mat.set_attribute("mist", "vrsta", "sirova")
      put = File.join(Dir.tmpdir, "mist_iverica_1.png")
      unless File.exist?(put) && File.size(put) > 200
        r = Random.new(7)
        n = 240
        redovi = Array.new(n) { Array.new(n) { z = r.rand(12); [196 + z, 163 + z, 110 + z] } }
        1500.times do
          cx, cy, a, b, u = r.rand(n), r.rand(n), 3 + r.rand * 7, 1.5 + r.rand * 2.5, (r.rand - 0.5) * 1.4
          boja = [[163, 127, 76], [226, 201, 152], [141, 106, 60], [216, 185, 131]][r.rand(4)]
          (-10..10).each { |y| (-10..10).each { |x| p, q = x * Math.cos(u) + y * Math.sin(u), y * Math.cos(u) - x * Math.sin(u); redovi[(cy + y) % n][(cx + x) % n] = boja if (p / a)**2 + (q / b)**2 <= 1 } }
        end
        File.binwrite(put, png_napravi(n, redovi.map(&:flatten)))
      end
      mat.texture = put
      mat.texture.size = 6.cm
      mat
    end

    # ploča od iverice (ne HDF leđa, staklo, ogledalo, alu, MDF…)
    def iverica?(df, mat)
      return false unless mat && mat.get_attribute(OCL, "type").to_i == OCL_PLOCA
      b = df.bounds
      deb = [b.width, b.height, b.depth].min.to_f * 25.4
      deb >= 8 && df.get_attribute("mist", "mat").to_s !~ BEZ_IVERICE && "#{mat.name} #{mat.get_attribute(OCL, 'description')}" !~ BEZ_IVERICE
    end

    # Natpis stoji u sredini ivice i čita se uspravno, gledano spolja; tekstura ide po dužini ivice.
    def namesti_natpis(f, gore = Z_AXIS, desno = X_AXIS)      # gore, desno: ose zida u komponenti (X osa komponente je god)
      m = f.material
      return unless m && m.texture
      n = f.normal
      e = f.outer_loop.edges.max_by(&:length)
      u = e.line[1].normalize
      v = n * u
      u = u.reverse if (v % gore).abs > 0.3 ? (v % gore) < 0 : ((u % gore).abs > 0.3 ? (u % gore) < 0 : (u % desno) < 0)
      v = n * u
      tacke = f.outer_loop.vertices.map(&:position)
      p0 = tacke[0]
      sred = lambda { |o| q = tacke.map { |t| (t - p0) % o }; (q.min + q.max) / 2.0 }
      a, b = sred.(u), sred.(v)
      c = Geom::Point3d.new(p0.x + u.x * a + v.x * b, p0.y + u.y * a + v.y * b, p0.z + u.z * a + v.z * b)
      f.position_material(m, [c, [0.5, 0.5], c.offset(u, m.texture.width / 2.0), [1, 0.5], c.offset(v, m.texture.height / 2.0), [0.5, 1]], true)
    rescue StandardError => e
      puts "MiSt položaj natpisa: #{e.message}"
    end

    # Sve ivice u modelu: natpisi na sredinu trake, a na pločama iz aplikacije Konfirmator ivica bez trake dobija sirovu ivericu. Poziva se u okviru započete izmene.
    def oznaci_ivice(model)
      sirova = nil
      model.definitions.each do |df|
        next if df.image?
        lica = df.entities.grep(Sketchup::Face)
        next if lica.empty?
        ok = okret_goda(df)
        gore, desno = ok ? [Z_AXIS.transform(ok), X_AXIS.transform(ok)] : [Z_AXIS, X_AXIS]
        lica.each { |f| namesti_natpis(f, gore, desno) if f.material && f.material.get_attribute("mist", "traka_slika") }
        next unless lica.size >= 6 && (df.get_attribute("mist", "mat") || df.get_attribute("mist", "oblik_ploce"))
        primer = df.instances.find(&:material)
        next unless primer && iverica?(df, primer.material)
        b = df.bounds
        mere = [b.width, b.height, b.depth].map(&:to_f)
        osa = [X_AXIS, Y_AXIS, Z_AXIS][mere.each_with_index.min_by { |x, _| x }[1]]
        lica.each { |f| f.material = (sirova ||= sirova_iverica(model)) if f.material.nil? && !f.normal.parallel?(osa) }
      end
    rescue StandardError => e
      puts "MiSt oznake ivica: #{e.message}"               # oznake su pomoć: uvoz zbog njih ne sme da stane
    end

    # dugme „Natpisi na trakama“: sakrij / prikaži. Model uvezen ranije (još bez natpisa) ih prvim klikom dobije.
    def promeni_natpise
      model = Sketchup.active_model
      trake = model.materials.select { |m| kant_materijal?(m) }
      return MiSt::Kuhinja.poruka_su("U modelu nema kant traka.") if trake.empty?
      novi_model = trake.any? { |m| m.get_attribute("mist", "traka_slika").to_s.empty? }
      pisi("natpisi_traka", natpisi_ukljuceni? && !novi_model ? "0" : "1")
      model.start_operation(natpisi_ukljuceni? ? "Konfirmator: prikaži natpise na trakama" : "Konfirmator: sakrij natpise na trakama", true)
      trake.each { |m| obelezi_traku(m) }
      oznaci_ivice(model)
      model.commit_operation
      Sketchup.status_text = natpisi_ukljuceni? ? "Natpisi na trakama su prikazani." : "Natpisi na trakama su sakriveni."
    rescue StandardError => e
      begin model.abort_operation rescue nil end if model
      MiSt::Kuhinja.poruka_su("Natpisi nisu promenjeni:\n#{e.message}")
    end
  end
end
