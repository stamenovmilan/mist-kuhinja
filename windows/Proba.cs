// Provera bez prozora: „--proba most <fajl veze>“ i „--proba dodatak <Roaming fascikla>“.
using System;
using System.Threading;

namespace MiSt
{
    static class Proba
    {
        public static int Pokreni(string[] a)
        {
            if (a[1] == "dodatak") { foreach (var p in Dodatak.KomeTreba(a[2])) { Console.WriteLine("treba " + p.Key); Dodatak.Ubaci(p.Value); } Console.WriteLine("posle " + Dodatak.KomeTreba(a[2]).Count + " verzija " + Dodatak.UProgramu()); return 0; }
            using (var m = new Most(a[2]))
            {
                m.Promena += () => Console.WriteLine("VEZA " + m.Spojen + " " + string.Join(",", m.Komande)); m.Skripta += s => Console.WriteLine("JS " + s); m.Napred += s => Console.WriteLine("NAPRED " + s);
                Console.WriteLine("SPREMAN"); string r; while ((r = Console.ReadLine()) != null) { int i = r.IndexOf(' '); m.Pozovi(r.Substring(0, i), r.Substring(i + 1)); }
                Thread.Sleep(300);
            }
            return 0;
        }
    }
}
