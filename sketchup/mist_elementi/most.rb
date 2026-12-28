# encoding: UTF-8
# Most ka programu „MiSt Nameštaj“ za Windows: program radi sa SketchUp-om isto kao prozor aplikacije u samom SketchUp-u.
# Program sluša samo na ovom računaru (127.0.0.1) i upisuje port i jednokratni ključ u fajl u profilu korisnika; dodatak ga nađe i poveže se.
# Poruke su JSON, po jedna u redu. Dodatak šalje { js: … } (isto što i execute_script), program šalje { poziv: ime komande, arg: … }.
require 'json'
require 'socket'

module MiSt
  module Most
    # isto što i UI::HtmlDialog, onoliko koliko koristi MiSt::Kuhinja
    class Prozor
      NAJVISE = 200 * 1024 * 1024

      def initialize(port, kljuc)
        @komande = {}
        @ulaz = String.new.b
        @izlaz = String.new.b
        @red = []
        @kljuc = kljuc
        @s = TCPSocket.new("127.0.0.1", port)
        @s.setsockopt(Socket::IPPROTO_TCP, Socket::TCP_NODELAY, 1)
      end

      def add_action_callback(ime, &b) @komande[ime.to_s] = b end

      def javi_se(verzija) posalji("zdravo" => @kljuc, "pid" => Process.pid, "dodatak" => verzija.to_s, "komande" => @komande.keys) end

      def execute_script(js) posalji("js" => js.to_s) end

      # SketchUp dolazi ispred programa (klik u model, poruka)
      def napred_sketchup
        posalji("napred" => "sketchup")
        20.times { break if @izlaz.empty?; sleep 0.01; isprazni }
        sleep 0.12
      end

      def bring_to_front() posalji("napred" => "program") end

      def visible?() !@s.nil? end

      def most?() true end

      def zatvori
        s = @s
        @s = nil
        s.close if s && !s.closed?
      rescue StandardError
        nil
      end

      # čita sve što je stiglo i vraća jednu komandu; nil = nema je
      def sledeca
        isprazni
        while @s
          deo = @s.read_nonblock(262_144, exception: false)
          break if deo == :wait_readable
          if deo.nil? then zatvori; break end
          @ulaz << deo
          raise "prevelika poruka" if @ulaz.bytesize > NAJVISE
        end
        while (i = @ulaz.index("\n".b))
          red = @ulaz.slice!(0..i).force_encoding("UTF-8")
          @red << JSON.parse(red) unless red.strip.empty?
        end
        @red.shift
      rescue SystemCallError, IOError
        zatvori
        nil
      end

      def pozovi(p)
        b = @komande[p["poziv"].to_s]
        b.call(nil, p["arg"]) if b
      end

      private

      def posalji(h)
        return unless @s
        @izlaz << JSON.generate(h).b << "\n".b
        isprazni
      end

      # program možda sporije čita: ostatak se šalje sledeći put, SketchUp ne čeka
      def isprazni
        until @izlaz.empty? || @s.nil?
          n = @s.write_nonblock(@izlaz, exception: false)
          break if n == :wait_writable
          @izlaz = @izlaz.byteslice(n..-1) || String.new.b
        end
      rescue SystemCallError, IOError
        zatvori
      end
    end

    module_function

    def fajl() File.join((ENV["LOCALAPPDATA"] || File.join(Dir.home, ".local")).dup.force_encoding("UTF-8"), "MiSt", "sketchup-veza.json") end

    def prozor() @prozor && @prozor.visible? ? @prozor : nil end

    def pokreni
      UI.stop_timer(@sat) if @sat
      @prozor.zatvori if @prozor
      @prozor = nil
      @radi = false
      @otkucaj = 0
      @sat = UI.start_timer(0.2, true) { otkucaj }
    end

    def otkucaj
      return if @radi                                   # poruka ili upis u toku: sledeća komanda čeka
      @radi = true
      if prozor
        while (p = @prozor.sledeca) do @prozor.pozovi(p) end
        raskini unless prozor
      else
        raskini if @prozor
        @otkucaj += 1
        povezi if (@otkucaj % 10).zero?                 # na 2 sekunde
      end
    rescue StandardError, ScriptError => e
      puts "MiSt most: #{e.message}\n#{e.backtrace.to_a.first(4).join("\n")}"
    ensure
      @radi = false
    end

    def povezi
      f = fajl
      return unless File.file?(f) && Time.now - File.mtime(f) < 12   # program osvežava fajl dok radi
      j = JSON.parse(File.read(f, encoding: "UTF-8"))
      p = Prozor.new(j["port"].to_i, j["kljuc"].to_s)
      MiSt::Kuhinja.prijavi_komande(p)
      p.javi_se(MiSt::Elementi::VERZIJA)
      @prozor = p
      MiSt::Kuhinja.most_spojen(p)
    rescue SystemCallError, IOError, JSON::ParserError
      nil
    end

    def raskini
      p = @prozor
      @prozor = nil
      MiSt::Kuhinja.most_raskinut(p) if p
    end
  end
end
