// Program sam sebe stavlja u Program Files i pravi ikonicu na radnoj površini i u Start meniju (korisnik 29.12.). Podaci ostaju u AppData\Local\MiSt.
using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;
using System.Windows.Forms;

namespace MiSt
{
    static class Instalacija
    {
        const string NAZIV = "Konfirmator";
        static string Ja { get { return Assembly.GetExecutingAssembly().Location; } }
        static string Fascikla { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), NAZIV); } }
        static string Cilj { get { return Path.Combine(Fascikla, NAZIV + ".exe"); } }
        static Version VerzijaFajla(string f) { Version v; return File.Exists(f) && Version.TryParse(FileVersionInfo.GetVersionInfo(f).FileVersion, out v) ? v : null; }

        // „--instaliraj“ radi sa dozvolom administratora: samo kopira program
        public static int Kopiraj()
        {
            try { Directory.CreateDirectory(Fascikla); File.WriteAllBytes(Cilj, File.ReadAllBytes(Ja)); return 0; }
            catch (Exception x) when (x is IOException || x is UnauthorizedAccessException) { MessageBox.Show("Program nije instaliran:\n" + x.Message + "\n\nZatvorite Konfirmator ako je otvoren, pa pokušajte ponovo.", NAZIV); return 1; }
        }

        // true = instalirano je, ovaj se zatvara i otvara se instalirani
        public static bool Ponudi()
        {
            if (string.Equals(Path.GetFullPath(Ja), Path.GetFullPath(Cilj), StringComparison.OrdinalIgnoreCase)) return false;
            Version ima = VerzijaFajla(Cilj), nova = VerzijaFajla(Ja);
            if (ima == null || nova > ima)
            {
                var pitanje = ima == null ? "Instalirati Konfirmator na ovaj računar?\n\nProgram ide u:\n" + Fascikla + "\ni dobija ikonicu na radnoj površini i u Start meniju.\n\nWindows će tražiti dozvolu, kliknite „Da“ (Yes)."
                    : "Ažurirati instalirani Konfirmator sa " + ima.ToString(3) + " na " + nova.ToString(3) + "?\n\nWindows će tražiti dozvolu, kliknite „Da“ (Yes).";
                if (MessageBox.Show(pitanje, NAZIV, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return false;
                try { using (var p = Process.Start(new ProcessStartInfo(Ja, "--instaliraj") { UseShellExecute = true, Verb = "runas" })) { p.WaitForExit(); if (p.ExitCode != 0) return false; } }
                catch (Win32Exception) { MessageBox.Show("Bez dozvole program ne može da se instalira. Sada se otvara bez instalacije.", NAZIV); return false; }
            }
            var greska = Precice();
            if (greska != null) MessageBox.Show("Program je instaliran, ali ikonica nije napravljena:\n" + greska + "\n\nNapravite je iz fascikle " + Fascikla + ": desni klik na Konfirmator → Send to → Desktop.", NAZIV);
            else if (ima == null || nova > ima) MessageBox.Show("✓ Konfirmator " + nova.ToString(3) + " je instaliran.\n\nUbuduće ga otvarajte ikonicom na radnoj površini. Preuzeti fajl možete da obrišete.", NAZIV);
            return true;
        }

        public static void Otvori() { Process.Start(new ProcessStartInfo(Cilj) { UseShellExecute = true, WorkingDirectory = Fascikla }); }

        static string Precice()
        {
            try
            {
                foreach (var gde in new[] { Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolder.Programs })
                {
                    var put = Path.Combine(Environment.GetFolderPath(gde), NAZIV + ".lnk");
                    var l = (IShellLinkW)new ShellLink();
                    l.SetPath(Cilj); l.SetWorkingDirectory(Fascikla); l.SetIconLocation(Cilj, 0); l.SetDescription("Konfirmator – nameštaj po meri");
                    ((IPersistFile)l).Save(put, true);
                    if (!File.Exists(put)) return "Windows nije sačuvao " + put;
                }
                return null;
            }
            catch (Exception x) { return (x.InnerException ?? x).Message; }
        }

        [ComImport, Guid("00021401-0000-0000-C000-000000000046")] class ShellLink { }
        [ComImport, Guid("000214F9-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IShellLinkW
        {
            void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder f, int n, IntPtr d, uint z); void GetIDList(out IntPtr p); void SetIDList(IntPtr p);
            void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int n); void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string s);
            void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int n); void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string s);
            void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int n); void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string s);
            void GetHotkey(out short k); void SetHotkey(short k); void GetShowCmd(out int c); void SetShowCmd(int c);
            void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int n, out int i); void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string s, int i);
            void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string s, uint r); void Resolve(IntPtr h, uint z); void SetPath([MarshalAs(UnmanagedType.LPWStr)] string s);
        }
    }
}
