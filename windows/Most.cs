// Most ka dodatku u SketchUp-u: sluša samo na 127.0.0.1; dodatak se javlja jednokratnim ključem iz fajla u profilu korisnika.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace MiSt
{
    public sealed class Most : IDisposable
    {
        public event Action<string> Skripta;                 // dodatak → aplikacija
        public event Action<string> Napred;                  // "sketchup" | "program"
        public event Action Promena;                         // povezan / nije
        public string[] Komande { get; private set; }
        public int Pid { get; private set; }
        public string VerzijaDodatka { get; private set; }
        public bool Spojen { get { return klijent != null; } }
        public int Port { get; private set; }
        public string Kljuc { get; private set; }

        readonly TcpListener slusa = new TcpListener(IPAddress.Loopback, 0);
        readonly object brava = new object();
        readonly string fajl;
        readonly Timer otkucaj;
        volatile TcpClient klijent;
        volatile bool kraj;

        public static string Fascikla { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MiSt"); } }
        static JavaScriptSerializer Json { get { return new JavaScriptSerializer { MaxJsonLength = int.MaxValue }; } }

        public Most(string putFajla = null)
        {
            Komande = new string[0];
            fajl = putFajla ?? Path.Combine(Fascikla, "sketchup-veza.json");
            var b = new byte[32]; using (var r = RandomNumberGenerator.Create()) r.GetBytes(b);
            Kljuc = BitConverter.ToString(b).Replace("-", "").ToLowerInvariant();
            slusa.Start();
            Port = ((IPEndPoint)slusa.LocalEndpoint).Port;
            new Thread(Prima) { IsBackground = true }.Start();
            otkucaj = new Timer(_ => Upisi(), null, 0, 3000);
        }

        void Upisi()
        {
            if (kraj) return;
            try { Directory.CreateDirectory(Path.GetDirectoryName(fajl)); File.WriteAllText(fajl, Json.Serialize(new Dictionary<string, object> { { "port", Port }, { "kljuc", Kljuc } }), new UTF8Encoding(false)); }
            catch (IOException) { } catch (UnauthorizedAccessException) { }
        }

        void Prima()
        {
            while (!kraj)
            {
                TcpClient c;
                try { c = slusa.AcceptTcpClient(); } catch (SocketException) { return; } catch (ObjectDisposedException) { return; }
                new Thread(() => Slusaj(c)) { IsBackground = true }.Start();
            }
        }

        void Slusaj(TcpClient c)
        {
            bool moj = false;
            try
            {
                c.NoDelay = true;
                c.ReceiveTimeout = 5000;                      // ko se ne javi ključem, prekida se
                var ulaz = new StreamReader(c.GetStream(), new UTF8Encoding(false));
                string red = PrviRed(ulaz);
                var z = red == null ? null : Json.DeserializeObject(red) as Dictionary<string, object>;
                if (z == null || !z.ContainsKey("zdravo") || !Isti(z["zdravo"] as string, Kljuc)) return;
                lock (brava)
                {
                    if (klijent != null) return;              // već je povezan jedan SketchUp
                    Komande = ((object[])z["komande"]).Select(x => x.ToString()).ToArray();
                    Pid = Convert.ToInt32(z["pid"]); VerzijaDodatka = z["dodatak"] as string;
                    klijent = c; moj = true;
                }
                c.ReceiveTimeout = 0;
                Javi();
                while ((red = ulaz.ReadLine()) != null)
                {
                    var p = Json.DeserializeObject(red) as Dictionary<string, object>; if (p == null) continue;
                    object v;
                    if (p.TryGetValue("js", out v)) { var f = Skripta; if (f != null) f((string)v); }
                    else if (p.TryGetValue("napred", out v)) { var f = Napred; if (f != null) f((string)v); }
                }
            }
            catch (IOException) { } catch (ObjectDisposedException) { } catch (ArgumentException) { } catch (InvalidOperationException) { }
            finally
            {
                c.Close();
                if (moj) { lock (brava) { klijent = null; Komande = new string[0]; } Javi(); }
            }
        }

        // prvi red je kratak: nepoznat pošiljalac ne može da puni memoriju
        static string PrviRed(StreamReader u)
        {
            var s = new StringBuilder(); int x;
            while ((x = u.Read()) >= 0) { if (x == '\n') return s.ToString(); s.Append((char)x); if (s.Length > 20000) return null; }
            return null;
        }

        static bool Isti(string a, string b)
        {
            if (a == null || a.Length != b.Length) return false;
            int r = 0; for (int i = 0; i < a.Length; i++) r |= a[i] ^ b[i]; return r == 0;
        }

        void Javi() { var f = Promena; if (f != null && !kraj) f(); }

        readonly object pisanje = new object();
        public void Pozovi(string ime, object arg)
        {
            var c = klijent; if (c == null || !Komande.Contains(ime)) return;
            var b = Encoding.UTF8.GetBytes(Json.Serialize(new Dictionary<string, object> { { "poziv", ime }, { "arg", arg } }) + "\n");
            ThreadPool.QueueUserWorkItem(_ => { lock (pisanje) { try { c.GetStream().Write(b, 0, b.Length); } catch (IOException) { } catch (ObjectDisposedException) { } catch (InvalidOperationException) { } } });
        }

        public void Dispose()
        {
            kraj = true; otkucaj.Dispose(); slusa.Stop();
            var c = klijent; if (c != null) c.Close();
            try { File.Delete(fajl); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
    }
}
