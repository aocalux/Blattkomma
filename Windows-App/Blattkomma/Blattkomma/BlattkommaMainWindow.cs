using Microsoft.Web.WebView2.Core;

namespace Blattkomma
{
    public partial class BlattkommaMain : Form
    {
        private readonly List<Form> _popupWindows = new();

        public BlattkommaMain()
        {
            InitializeComponent();
        }

        private async void Form1_Load(object sender, EventArgs e)
        {
            string userDataFolder = Path.Combine(
            Environment.GetFolderPath(
                    Environment.SpecialFolder.LocalApplicationData
                ),
                "Blattkomma",
                "WebView2"
            );

            Directory.CreateDirectory(userDataFolder);

            var environment = await CoreWebView2Environment.CreateAsync(
                userDataFolder: userDataFolder
            );

            await webView21.EnsureCoreWebView2Async(environment);

            webView21.CoreWebView2.NewWindowRequested += OnNewWindowRequested;

            string webRoot = Path.Combine(AppContext.BaseDirectory, "wwwroot");

            webView21.CoreWebView2.SetVirtualHostNameToFolderMapping(
                "blattkomma.local",
                webRoot,
                CoreWebView2HostResourceAccessKind.DenyCors
            );

            webView21.Source = new Uri("https://blattkomma.local/index.html");

            // ----

            webView21.CoreWebView2.DownloadStarting += OnDownloadStarting;
        }

        private async void OnNewWindowRequested(object? sender, CoreWebView2NewWindowRequestedEventArgs e)
        {
            var deferral = e.GetDeferral();

            try
            {
                var popup = new Form
                {
                    Text = "Blattkomma – Vorschau",
                    Width = 1000,
                    Height = 800,
                    StartPosition = FormStartPosition.CenterScreen
                };

                var browser = new Microsoft.Web.WebView2.WinForms.WebView2
                {
                    Dock = DockStyle.Fill
                };

                popup.Controls.Add(browser);

                await browser.EnsureCoreWebView2Async(
                    webView21.CoreWebView2.Environment
                );

                browser.CoreWebView2.SetVirtualHostNameToFolderMapping(
                    "blattkomma.local",
                    Path.Combine(AppContext.BaseDirectory, "wwwroot"),
                    CoreWebView2HostResourceAccessKind.DenyCors
                );

                e.NewWindow = browser.CoreWebView2;
                e.Handled = true;

                _popupWindows.Add(popup);

                popup.FormClosed += (_, _) =>
                    _popupWindows.Remove(popup);

                browser.CoreWebView2.WindowCloseRequested += (_, _) =>
                    popup.Close();

                popup.Show();
            }
            finally
            {
                deferral.Complete();
            }
        }

        private void OnDownloadStarting(object? sender, CoreWebView2DownloadStartingEventArgs e)
        {
            e.Handled = true;

            var deferral = e.GetDeferral();

            BeginInvoke(new Action(() =>
            {
                try
                {
                    using var dialog = new SaveFileDialog
                    {
                        Title = "Datei Speichern",
                        FileName = Path.GetFileName(e.ResultFilePath),
                        InitialDirectory = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),
                        Filter = "Alle Datein (*.*)|*.*",
                        OverwritePrompt = true,
                        AddExtension = false
                    };

                    if (dialog.ShowDialog() == DialogResult.OK) e.ResultFilePath = dialog.FileName;
                    else e.Cancel = true;
                }
                finally
                {
                    deferral.Complete();
                }
            }));
        }
    }
}
