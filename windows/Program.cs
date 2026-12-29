// Konfirmator za Windows: ista aplikacija kao u SketchUp-u (skp/), u svom prozoru, povezana sa SketchUp-om preko dodatka (Most.cs).
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace MiSt
{
    static class Program
    {
        [STAThread]
        static int Main(string[] a)
        {
            AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
            {
                using (var r = typeof(Program).Assembly.GetManifestResourceStream(new AssemblyName(e.Name).Name + ".dll"))
                { if (r == null) return null; var b = new byte[r.Length]; int n = 0; while (n < b.Length) n += r.Read(b, n, b.Length - n); return Assembly.Load(b); }
            };
            if (a.Length > 0 && a[0] == "--proba") return Proba.Pokreni(a);
            if (a.Length > 0 && a[0] == "--instaliraj") return Instalacija.Kopiraj();
            bool prvi; using (var m = new Mutex(true, "MiSt-Namestaj-program", out prvi))
            {
                if (!prvi) { Prozori.PokaziPostojeci(); return 0; }
                Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
                if (!Instalacija.Ponudi()) { Pokreni(); return 0; }
            }
            Instalacija.Otvori();   // tek kad je ovaj program pušten, da se instalirani ne bi zatvorio kao drugi primerak
            return 0;
        }
        [MethodImpl(MethodImplOptions.NoInlining)] static void Pokreni() { Application.Run(new Prozor()); }
    }

    static class Prozori
    {
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int pid);
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int n);
        public static void Napred(int pid)
        {
            try
            {
                var h = Process.GetProcessById(pid).MainWindowHandle; if (h == IntPtr.Zero) return;
                AllowSetForegroundWindow(pid); if (IsIconic(h)) ShowWindow(h, 9); SetForegroundWindow(h);
            }
            catch (ArgumentException) { } catch (InvalidOperationException) { }
        }
        public static void PokaziPostojeci()
        {
            var ja = Process.GetCurrentProcess(); foreach (var p in Process.GetProcessesByName(ja.ProcessName).Where(x => x.Id != ja.Id)) Napred(p.Id);
        }
        public static void TamniNaslov(IntPtr h) { try { int v = 1; DwmSetWindowAttribute(h, 20, ref v, 4); } catch (DllNotFoundException) { } catch (EntryPointNotFoundException) { } }
    }

    sealed class Prozor : Form
    {
        const string ADRESA = "https://stamenovmilan.github.io/mist-kuhinja/skp/", NAZIV = "Konfirmator";
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(9, 24, 66) };
        readonly Label stanje = new Label { Dock = DockStyle.Bottom, Height = 26, TextAlign = ContentAlignment.MiddleLeft, Padding = new Padding(10, 0, 0, 0), BackColor = Color.FromArgb(9, 24, 66), ForeColor = Color.White, Font = new Font("Segoe UI", 9.5f) };
        Most most;

        public Prozor()
        {
            Text = NAZIV; BackColor = Color.FromArgb(9, 24, 66); StartPosition = FormStartPosition.CenterScreen; ClientSize = new Size(1360, 860); MinimumSize = new Size(900, 600); WindowState = FormWindowState.Maximized;
            using (var s = typeof(Prozor).Assembly.GetManifestResourceStream("mist.ico")) try { Icon = new Icon(s); } catch (ArgumentException) { }
            Controls.Add(web); Controls.Add(stanje);
            Load += async (s, e) =>
            {
                Prozori.TamniNaslov(Handle);
                ProveriDodatak();
                most = new Most();
                most.Promena += () => Ovde(Osvezi); most.Skripta += js => Ovde(() => Izvrsi(js));
                most.Napred += ko => Ovde(() => { if (ko == "sketchup") Prozori.Napred(most.Pid); else { TopMost = true; TopMost = false; Activate(); } });
                Osvezi();
                try { await Ucitaj(); }
                catch (WebView2RuntimeNotFoundException)
                {
                    if (MessageBox.Show(this, "Na ovom računaru nema „Microsoft Edge WebView2“, bez kog program ne može da prikaže aplikaciju.\n\nU redu = otvori Microsoft stranu za preuzimanje", NAZIV, MessageBoxButtons.OKCancel) == DialogResult.OK) Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
                    Close();
                }
                catch (Exception x) { MessageBox.Show(this, "Program ne može da otvori aplikaciju:\n" + x.Message, NAZIV); }
            };
            FormClosed += (s, e) => { if (most != null) most.Dispose(); };
        }

        void Ovde(Action a) { try { if (IsHandleCreated && !IsDisposed) BeginInvoke(a); } catch (InvalidOperationException) { } }

        void ProveriDodatak()
        {
            try
            {
                var l = Dodatak.KomeTreba(); if (l.Count == 0) return;
                if (MessageBox.Show(this, "Da bi program radio sa SketchUp-om, treba da se ubaci ili ažurira Konfirmator dodatak (" + Dodatak.UProgramu() + ") u:\n\n" + string.Join("\n", l.Keys) + "\n\nUbaciti sada?", NAZIV, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
                foreach (var p in l.Values) Dodatak.Ubaci(p);
                MessageBox.Show(this, "Konfirmator dodatak je ubačen." + (Process.GetProcessesByName("SketchUp").Length > 0 ? "\n\nSačuvajte rad, zatvorite SketchUp i ponovo ga otvorite. Tada se pojavi traka „Konfirmator“." : "\n\nOtvorite SketchUp i pojaviće se traka „Konfirmator“."), NAZIV);
            }
            catch (Exception x) when (x is IOException || x is UnauthorizedAccessException) { MessageBox.Show(this, "Dodatak nije ubačen:\n" + x.Message + "\n\nZatvorite SketchUp i pokrenite program ponovo.", NAZIV); }
        }

        async System.Threading.Tasks.Task Ucitaj()
        {
            var dll = Path.Combine(Most.Fascikla, "WebView2"); Directory.CreateDirectory(dll); var put = Path.Combine(dll, "WebView2Loader.dll");
            using (var r = typeof(Prozor).Assembly.GetManifestResourceStream("WebView2Loader.dll")) if (!File.Exists(put) || new FileInfo(put).Length != r.Length) using (var f = File.Create(put)) r.CopyTo(f);
            CoreWebView2Environment.SetLoaderDllFolderPath(dll);
            await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, Path.Combine(Most.Fascikla, "Podaci")));
            var c = web.CoreWebView2;
            c.Settings.AreHostObjectsAllowed = false; c.Settings.IsStatusBarEnabled = false; c.Settings.IsPasswordAutosaveEnabled = false;
            using (var r = new StreamReader(typeof(Prozor).Assembly.GetManifestResourceStream("most.js"))) await c.AddScriptToExecuteOnDocumentCreatedAsync(r.ReadToEnd());
            c.WebMessageReceived += (s, e) =>
            {
                if (!Nasa(e.Source)) return;
                var p = new JavaScriptSerializer { MaxJsonLength = int.MaxValue }.DeserializeObject(e.TryGetWebMessageAsString()) as Dictionary<string, object>; if (p == null) return;
                object k, v; if (p.ContainsKey("strana")) Osvezi(); else if (p.TryGetValue("poziv", out k)) { p.TryGetValue("arg", out v); most.Pozovi(k as string, v); }
            };
            c.NavigationStarting += (s, e) => { if (Nasa(e.Uri) || !e.IsUserInitiated) return; e.Cancel = true; Spolja(e.Uri); };
            c.NewWindowRequested += (s, e) => { if (Nasa(e.Uri) || e.Uri.StartsWith("blob:") || e.Uri.StartsWith("about:")) return; e.Handled = true; Spolja(e.Uri); };
            c.Navigate(ADRESA);
        }

        static bool Nasa(string u) { Uri x; return Uri.TryCreate(u, UriKind.Absolute, out x) && x.Scheme == "https" && x.Host == "stamenovmilan.github.io"; }
        static void Spolja(string u) { Uri x; if (Uri.TryCreate(u, UriKind.Absolute, out x) && new[] { "https", "http", "mailto", "tel", "viber" }.Contains(x.Scheme)) try { Process.Start(x.AbsoluteUri); } catch (System.ComponentModel.Win32Exception) { } }

        void Izvrsi(string js) { if (web.CoreWebView2 != null && Nasa(web.CoreWebView2.Source)) web.CoreWebView2.ExecuteScriptAsync(js); }

        void Osvezi()
        {
            bool da = most.Spojen;
            stanje.Text = da ? "●  Povezan sa SketchUp-om" : "○  SketchUp nije otvoren. Sve ostalo radi.";
            stanje.ForeColor = da ? Color.FromArgb(120, 230, 150) : Color.FromArgb(255, 200, 40);
            Text = NAZIV + (da ? " – povezan sa SketchUp-om" : "");
            Izvrsi("window.__mistProgram && window.__mistProgram.veza(" + (da ? "true" : "false") + ", " + new JavaScriptSerializer().Serialize(most.Komande) + ")");
        }
    }
}
