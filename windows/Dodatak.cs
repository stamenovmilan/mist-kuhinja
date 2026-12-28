// Dodatak za SketchUp je u samom programu: ako ga u SketchUp-u nema ili je stariji, program ga ubaci (uz pitanje).
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text.RegularExpressions;

namespace MiSt
{
    public static class Dodatak
    {
        static Stream Paket() { return typeof(Dodatak).Assembly.GetManifestResourceStream("dodatak.zip"); }
        static Version Procitaj(string tekst) { var m = Regex.Match(tekst, "VERZIJA = \"([0-9.]+)\""); Version v; return m.Success && Version.TryParse(m.Groups[1].Value, out v) ? v : new Version(0, 0); }
        public static Version UProgramu()
        {
            using (var z = new ZipArchive(Paket())) using (var r = new StreamReader(z.GetEntry("mist_elementi/main.rb").Open())) return Procitaj(r.ReadToEnd());
        }
        // svi SketchUp-ovi ovog korisnika kojima treba dodatak: naziv → fascikla Plugins
        public static Dictionary<string, string> KomeTreba(string roaming = null)
        {
            var koren = Path.Combine(roaming ?? Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "SketchUp");
            var l = new Dictionary<string, string>(); if (!Directory.Exists(koren)) return l;
            var nova = UProgramu();
            foreach (var d in Directory.GetDirectories(koren, "SketchUp 20*").OrderBy(x => x))
            {
                var plugins = Path.Combine(d, "SketchUp", "Plugins"); if (!Directory.Exists(Path.Combine(d, "SketchUp"))) continue;
                var main = Path.Combine(plugins, "mist_elementi", "main.rb");
                if (!File.Exists(main) || Procitaj(File.ReadAllText(main)) < nova) l[Path.GetFileName(d)] = plugins;
            }
            return l;
        }
        public static void Ubaci(string plugins)
        {
            using (var z = new ZipArchive(Paket())) foreach (var e in z.Entries.Where(x => !x.FullName.EndsWith("/")))
            {
                var cilj = Path.Combine(plugins, e.FullName.Replace('/', Path.DirectorySeparatorChar)); Directory.CreateDirectory(Path.GetDirectoryName(cilj));
                using (var a = e.Open()) using (var b = File.Create(cilj)) a.CopyTo(b);
            }
        }
    }
}
