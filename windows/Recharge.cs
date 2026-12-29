//         .-^-.
//     .-~'     '~-.
//   o'~-.._____..-~'
//  /|\  |_______|
//      ( (^)-(^) )
//       '._(o)_.' //
//     .----|||---//
//      \~~~'''~~~/
//       '--===--'
//
//       知食分子

using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class Recharge : Form
{
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr mode);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    static readonly Dictionary<string,string[]> Sites = new Dictionary<string,string[]> {
        { "deepseek-account", new[] {"DeepSeek","https://platform.deepseek.com/top_up","deepseek.com"} },
        { "moonshotai-cn", new[] {"Kimi","https://platform.kimi.com/console/recharge","kimi.com","kimi.cn","moonshot.cn","moonshot.ai"} },
        { "stepfun", new[] {"阶跃星辰","https://platform.stepfun.com/top-up","stepfun.com","stepfun.cn"} },
        { "minimax-cn", new[] {"MiniMax","https://platform.minimax.cn/console/recharge-records","minimax.cn","minimaxi.com","minimax.chat"} }
    };
    static readonly string[] Partners = {"alipay.com","alipay.com.cn","tenpay.com","weixin.qq.com","open.weixin.qq.com","accounts.google.com","appleid.apple.com","passport.feishu.cn","github.com","graph.qq.com","unionpay.com","unionpaysecure.com"};
    readonly WebView2 browser = new WebView2();
    readonly Label status = new Label();
    readonly string id;
    readonly string[] site;
    static int code = 1;
    static string home;
    static CoreWebView2Environment env;

    Recharge(string key)
    {
        id = key;
        site = Sites[key];
        Text = site[0] + " 充值 · DeepSeek Harness";
        var area = Screen.FromPoint(Cursor.Position).WorkingArea;
        StartPosition = FormStartPosition.Manual;
        Size = new Size(Math.Min(area.Width - 36,1240), Math.Min(area.Height - 36,906));
        Location = new Point(area.X + (area.Width - Width)/2,area.Y + (area.Height - Height)/2);
        MinimumSize = new Size(520,450);
        BackColor = Color.FromArgb(26,33,46);
        Font = new Font("Microsoft YaHei UI",10);
        var bar = new Panel { Dock = DockStyle.Top, Height = 46 };
        status.Dock = DockStyle.Fill;
        status.TextAlign = ContentAlignment.MiddleLeft;
        status.ForeColor = Color.White;
        status.Text = "正在打开 " + site[0] + " 官网…";
        var back = ActionButton("返回",DockStyle.Left);
        var reload = ActionButton("刷新",DockStyle.Right);
        var start = ActionButton("充值页",DockStyle.Right);
        back.Click += delegate { if (browser.CanGoBack) browser.GoBack(); };
        reload.Click += delegate { if (browser.CoreWebView2 != null) browser.Reload(); };
        start.Click += delegate { if (browser.CoreWebView2 != null) browser.CoreWebView2.Navigate(site[1]); };
        bar.Controls.AddRange(new Control[]{status,back,reload,start});
        browser.Dock = DockStyle.Fill;
        Controls.Add(browser);
        Controls.Add(bar);
    }

    static Button ActionButton(string name, DockStyle dock)
    {
        var btn = new Button { Text = name, Dock = dock, FlatStyle = FlatStyle.Flat, ForeColor = Color.LightBlue, Width = 84 };
        btn.FlatAppearance.BorderSize = 0;
        return btn;
    }

    bool Allowed(string target)
    {
        Uri uri;
        if (target == "about:blank") return true;
        if (!Uri.TryCreate(target,UriKind.Absolute,out uri) || uri.Scheme != "https" || !uri.IsDefaultPort || uri.UserInfo.Length > 0) return false;
        var host = uri.IdnHost.ToLowerInvariant();
        for (int i = 2; i < site.Length; i++)
            if (host == site[i] || host.EndsWith("." + site[i],StringComparison.Ordinal)) return true;
        foreach (var domain in Partners)
            if (host == domain || host.EndsWith("." + domain,StringComparison.Ordinal)) return true;
        return false;
    }

    async Task Setup()
    {
        await browser.EnsureCoreWebView2Async(env);
        if (IsDisposed) return;
        var core = browser.CoreWebView2;
        core.Settings.AreDevToolsEnabled = false;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.Settings.IsWebMessageEnabled = false;
        core.Settings.AreHostObjectsAllowed = false;
        core.Settings.IsPasswordAutosaveEnabled = false;
        core.Settings.IsGeneralAutofillEnabled = false;
        core.DownloadStarting += (sender,e) => { e.Cancel = true; };
        core.LaunchingExternalUriScheme += (sender,e) => { e.Cancel = true; status.Text = "已阻止外部应用跳转，请优先选择扫码支付"; };
        core.NavigationStarting += (sender,e) => {
            e.Cancel = !Allowed(e.Uri);
            if (e.Cancel) status.Text = "已拦截未授权的跳转，请返回充值页";
        };
        core.SourceChanged += delegate {
            Uri uri;
            if (Uri.TryCreate(core.Source,UriKind.Absolute,out uri) && uri.Scheme == "https")
                status.Text = uri.IdnHost + "    ·    付款前请核对登录账号和金额";
        };
        core.NavigationCompleted += (sender,e) => {
            if (!e.IsSuccess && e.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                status.Text = "网页加载失败，请刷新重试  " + e.WebErrorStatus;
        };
        core.WindowCloseRequested += delegate { Close(); };
        core.NewWindowRequested += async (sender,e) => {
            e.Handled = true;
            if (!Allowed(e.Uri)) { status.Text = "已拦截未授权的弹窗"; return; }
            var deferral = e.GetDeferral();
            Recharge pop = null;
            try
            {
                pop = new Recharge(id);
                pop.Show(this);
                await pop.Setup();
                if (!pop.IsDisposed) e.NewWindow = pop.browser.CoreWebView2;
            }
            catch
            {
                if (pop != null) pop.Close();
                status.Text = "子窗口未能打开，请返回重试";
            }
            finally { deferral.Complete(); }
        };
    }

    async Task Commands()
    {
        while (!IsDisposed)
        {
            string line = await Task.Run(() => Console.ReadLine());
            if (IsDisposed) return;
            if (line == null || line == "close") { Close(); return; }
            if (line == "focus")
            {
                if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
                Activate();
                SetForegroundWindow(Handle);
                Flash();
            }
        }
    }

    void Flash()
    {
        var last = OwnedForms;
        if (last.Length > 0) last[last.Length-1].Activate();
    }

    async void Launch(object sender, EventArgs args)
    {
        try
        {
            env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(home,"profiles",id));
            if (IsDisposed) return;
            await Setup();
            if (IsDisposed) return;
            browser.CoreWebView2.Navigate(site[1]);
            code = 0;
            Console.WriteLine("ready");
            Console.Out.Flush();
            await Commands();
        }
        catch (Exception ex)
        {
            if (IsDisposed) return;
            code = 2;
            Console.WriteLine("failed " + ex.GetType().Name + " " + ex.HResult);
            Console.Out.Flush();
            Close();
        }
    }

    [STAThread]
    static int Main(string[] args)
    {
        if (args.Length != 1 || !Sites.ContainsKey(args[0])) return 3;
        home = Environment.GetEnvironmentVariable("DSH_USAGE_HUB_DATA");
        if (String.IsNullOrWhiteSpace(home) || !Path.IsPathRooted(home)) return 4;
        SetProcessDpiAwarenessContext(new IntPtr(-4));
        Application.EnableVisualStyles();
        using (var form = new Recharge(args[0]))
        {
            form.Shown += form.Launch;
            Application.Run(form);
        }
        return code;
    }
}
