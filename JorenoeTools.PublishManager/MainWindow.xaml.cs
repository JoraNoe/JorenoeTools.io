using Microsoft.Win32;
using System.Text;
using System.Text.Json.Nodes;
using System.Windows;
using System.Windows.Controls;
using JorenoeTools.PublishManager.Models;
using JorenoeTools.PublishManager.Services;
using System.IO;
using System.Runtime.InteropServices;
namespace JorenoeTools.PublishManager;

public partial class MainWindow : Window
{
    private readonly SettingsService _settingsService = new();
    private readonly GitHubService _github = new();
    private AppSettings _settings;
    private readonly List<string> _assets = new();
    private bool _updatingReleaseOptions;

    public MainWindow()
    {
        InitializeComponent();
        _settings = _settingsService.Load();
        OwnerBox.Text = _settings.Owner;
        RepoBox.Text = _settings.Repository;
        BranchBox.Text = _settings.DefaultBranch;
        TokenBox.Password = _settings.ProtectedToken;
        TargetBox.Text = string.IsNullOrWhiteSpace(_settings.DefaultBranch) ? "main" : _settings.DefaultBranch;
        if (!string.IsNullOrWhiteSpace(_settings.ProtectedToken)) Configure();
    }
    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(
    IntPtr hwnd,
    int dwAttribute,
    ref int pvAttribute,
    int cbAttribute);

    private void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        var hwnd = new System.Windows.Interop.WindowInteropHelper(this).Handle;

        // 启用深色标题栏
        int darkMode = 1;
        DwmSetWindowAttribute(hwnd, 20, ref darkMode, sizeof(int));

        // 标题栏背景颜色：#0E0E11
        int captionColor = 0x00110E0E;
        DwmSetWindowAttribute(hwnd, 35, ref captionColor, sizeof(int));

        // 标题文字颜色：白色
        int textColor = 0x00FFFFFF;
        DwmSetWindowAttribute(hwnd, 36, ref textColor, sizeof(int));

        // 标题栏边框颜色
        int borderColor = 0x00110E0E;
        DwmSetWindowAttribute(hwnd, 34, ref borderColor, sizeof(int));
    }
    private void Configure()
    {
        if (string.IsNullOrWhiteSpace(_settings.Owner) || string.IsNullOrWhiteSpace(_settings.Repository) ||
            string.IsNullOrWhiteSpace(_settings.ProtectedToken))
            throw new InvalidOperationException("请先填写 Owner、Repository 和 Token。");
        _github.Configure(_settings.Owner, _settings.Repository, _settings.ProtectedToken);
    }
    private void ReadSettings()
    {
        _settings.Owner = OwnerBox.Text.Trim();
        _settings.Repository = RepoBox.Text.Trim();
        _settings.DefaultBranch = string.IsNullOrWhiteSpace(BranchBox.Text) ? "main" : BranchBox.Text.Trim();
        _settings.ProtectedToken = TokenBox.Password.Trim();
        _settingsService.Save(_settings);
        Configure();
    }
    private async Task Run(Func<Task> action)
    {
        try { StatusText.Text = "正在执行…"; await action(); }
        catch (Exception ex) { StatusText.Text = "操作失败"; MessageBox.Show(ex.Message, "Publish Manager", MessageBoxButton.OK, MessageBoxImage.Error); }
    }
    private void SaveSettings_Click(object sender, RoutedEventArgs e) => Run(() => { ReadSettings(); StatusText.Text = "设置已保存（Token 使用当前 Windows 用户 DPAPI 加密）。"; return Task.CompletedTask; });
    private void TestConnection_Click(object sender, RoutedEventArgs e) => Run(async () => { ReadSettings(); StatusText.Text = await _github.TestAsync(); });
    private static string FormatBytes(long bytes)
    {
        string[] units = ["B", "KB", "MB", "GB", "TB"];
        double size = bytes;
        var unit = 0;
        while (size >= 1024 && unit < units.Length - 1)
        {
            size /= 1024;
            unit++;
        }
        return $"{size:0.##} {units[unit]}";
    }

    // 网站按“每行一个 key: value”解析，所以要去掉换行。
    private static string OneLine(string value) => value.ReplaceLineEndings(" ").Trim();

    private string BuildMeta()
    {
        // 下拉项是“🧰  工具箱”这种格式，只写入前面的图标。
        var icon = IconBox.Text.Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? "";
        var image = string.IsNullOrWhiteSpace(ImageBox.Text) ? "" : $"image: {OneLine(ImageBox.Text)}\n";

        return $@"<!-- JORENOE_META
product: {OneLine(ProductBox.Text)}
title: {OneLine(ReleaseTitleBox.Text)}
version: {OneLine(TagBox.Text)}
category: {OneLine(CategoryBox.Text)}
icon: {icon}
description: {OneLine(DescriptionBox.Text)}
technology: {OneLine(TechnologyBox.Text)}
platform: {OneLine(PlatformBox.Text)}
website: {OneLine(WebsiteBox.Text)}
{image}-->

{NotesBox.Text}";
    }

    private async Task<string?> PickAndUploadImage(string folder)
    {
        var dialog = new OpenFileDialog { Filter = "图片|*.png;*.jpg;*.jpeg;*.gif;*.webp" };
        if (dialog.ShowDialog() != true) return null;
        ReadSettings();
        StatusText.Text = "正在压缩图片…";
        var before = new FileInfo(dialog.FileName).Length;
        var (data, ext) = await Task.Run(() => ImageCompressor.Compress(dialog.FileName));
        var size = $"{FormatBytes(before)} → {FormatBytes(data.Length)}";
        StatusText.Text = $"正在上传图片（{size}）…";
        var url = await _github.UploadImageAsync(folder, data, ext, _settings.DefaultBranch);
        StatusText.Text = $"图片已上传到 {folder}（{size}）";
        return url;
    }

    private async void UploadReleaseImage_Click(object sender, RoutedEventArgs e) => await Run(async () =>
    {
        var url = await PickAndUploadImage("ReleaseImageStores");
        if (url == null) { StatusText.Text = "已取消"; return; }
        ImageBox.Text = url;
        MetaPreviewBox.Text = BuildMeta();
    });

    private async void UploadIssueImage_Click(object sender, RoutedEventArgs e) => await Run(async () =>
    {
        var url = await PickAndUploadImage("IssuesImageStores");
        if (url == null) { StatusText.Text = "已取消"; return; }
        // 插入到光标位置
        var markdown = $"{Environment.NewLine}![图片]({url}){Environment.NewLine}";
        var index = IssueBodyBox.CaretIndex;
        IssueBodyBox.Text = IssueBodyBox.Text.Insert(index, markdown);
        IssueBodyBox.CaretIndex = index + markdown.Length;
    });

    private void PreviewMeta_Click(object sender, RoutedEventArgs e) => MetaPreviewBox.Text = BuildMeta();
    private void ChooseAssets_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new OpenFileDialog { Multiselect = true, Filter = "Release assets|*.zip;*.exe;*.msi;*.7z;*.dll;*.pdf|All files|*.*" };
        if (dialog.ShowDialog() == true)
        {
            _assets.Clear();
            _assets.AddRange(dialog.FileNames);

            var totalBytes = _assets.Sum(path => new FileInfo(path).Length);
            AssetCountText.Text = $"{_assets.Count} 个文件";
            AssetSizeText.Text = $"共 {FormatBytes(totalBytes)}";
            UploadProgressBar.Value = 0;
            UploadProgressBar.Visibility = Visibility.Collapsed;
            UploadProgressText.Text = "附件已就绪，发布时将逐个上传。";
        }
    }
    private void ReleaseOption_Changed(object sender, RoutedEventArgs e)
    {
        if (_updatingReleaseOptions || LatestCheck == null) return;
        try
        {
            _updatingReleaseOptions = true;
            var isDraftOrPrerelease = DraftCheck.IsChecked == true || PrereleaseCheck.IsChecked == true;
            if (sender == LatestCheck && LatestCheck.IsChecked == true)
            {
                DraftCheck.IsChecked = false;
                PrereleaseCheck.IsChecked = false;
            }
            else if (sender == DraftCheck || sender == PrereleaseCheck)
            {
                if (isDraftOrPrerelease) LatestCheck.IsChecked = false;
            }
            LatestCheck.IsEnabled = !isDraftOrPrerelease;
            if (isDraftOrPrerelease) LatestCheck.IsChecked = false;
        }
        finally { _updatingReleaseOptions = false; }
    }

    private async void PublishRelease_Click(object sender, RoutedEventArgs e) => await Run(async () =>
    {
        ReadSettings();
        if (string.IsNullOrWhiteSpace(TagBox.Text)) throw new Exception("Version / Tag 不能为空。");
        var tag = TagBox.Text.Trim();
        var title = string.IsNullOrWhiteSpace(ReleaseTitleBox.Text) ? tag : ReleaseTitleBox.Text.Trim();
        var body = BuildMeta();
        var draft = DraftCheck.IsChecked == true;
        var prerelease = PrereleaseCheck.IsChecked == true;
        var makeLatest = LatestCheck.IsChecked == true && !draft && !prerelease;
        var target = string.IsNullOrWhiteSpace(TargetBox.Text) ? _settings.DefaultBranch : TargetBox.Text.Trim();

        // 相同 Tag 已存在时更新原 Release，避免 GitHub 返回 422 already_exists。
        StatusText.Text = "正在检查相同 Tag 的 Release…";
        var release = await _github.GetReleaseByTagAsync(tag);
        var isUpdate = release != null;
        if (isUpdate)
        {
            var releaseId = release?["id"]?.GetValue<long>()
                ?? throw new Exception("已找到同 Tag 的 Release，但无法读取 Release ID。");
            release = await _github.UpdateReleaseAsync(releaseId, tag, title, body, draft, prerelease, makeLatest);
        }
        else
        {
            try
            {
                release = await _github.CreateReleaseAsync(tag, title, body, draft, prerelease, target, makeLatest);
            }
            catch (GitHubApiException ex) when (ex.StatusCode == 422)
            {
                release = await _github.GetReleaseByTagAsync(tag);
                if (release == null) throw new Exception($"GitHub 拒绝创建 Release：{ex.Message}", ex);
                var releaseId = release["id"]?.GetValue<long>()
                    ?? throw new Exception("已找到同 Tag 的 Release，但无法读取 Release ID。");
                release = await _github.UpdateReleaseAsync(releaseId, tag, title, body, draft, prerelease, makeLatest);
                isUpdate = true;
            }
        }

        if (release?["upload_url"] is not JsonNode uploadNode) throw new Exception("Release 已保存，但没有返回附件上传地址。");
        var uploadUrl = uploadNode.GetValue<string>();
        var totalBytes = _assets.Sum(path => new FileInfo(path).Length);
        long completedBytes = 0;
        UploadProgressBar.Visibility = _assets.Count == 0 ? Visibility.Collapsed : Visibility.Visible;
        UploadProgressBar.Value = 0;

        for (var i = 0; i < _assets.Count; i++)
        {
            var file = _assets[i];
            var fileName = Path.GetFileName(file);
            var fileLength = new FileInfo(file).Length;
            UploadProgressText.Text = $"正在准备附件 {i + 1}/{_assets.Count}：{fileName}";
            // 同名附件不能重复存在；更新 Release 时先删除旧文件再上传新文件。
            if (isUpdate)
                await _github.DeleteAssetByNameAsync(release, fileName);
            StatusText.Text = $"正在上传附件 {i + 1}/{_assets.Count}…";

            var progress = new Progress<long>(sent =>
            {
                var current = Math.Min(sent, fileLength);
                var percent = totalBytes == 0 ? 100 : (completedBytes + current) * 100d / totalBytes;
                UploadProgressBar.Value = percent;
                UploadProgressText.Text = $"上传中：{Path.GetFileName(file)}  ·  {FormatBytes(current)} / {FormatBytes(fileLength)}  ·  {percent:F1}%";
            });

            await _github.UploadAssetAsync(uploadUrl, file, progress);
            completedBytes += fileLength;
            UploadProgressBar.Value = totalBytes == 0 ? 100 : completedBytes * 100d / totalBytes;
        }

        UploadProgressText.Text = $"上传完成：{_assets.Count} 个附件，共 {FormatBytes(totalBytes)}";
        StatusText.Text = isUpdate ? $"Release 更新完成：{release?["html_url"]}" : $"Release 发布完成：{release?["html_url"]}";
        var actionText = isUpdate ? "更新" : "创建";
        MessageBox.Show($"Release {actionText}成功，上传附件 {_assets.Count} 个。\n{release?["html_url"]}", "完成");
    });
    private async void CreateIssue_Click(object sender, RoutedEventArgs e) => await Run(async () =>
    {
        ReadSettings();
        var result = await _github.CreateIssueAsync(IssueTitleBox.Text.Trim(), IssueBodyBox.Text, LabelsBox.Text);
        StatusText.Text = $"Issue 创建成功：{result?["html_url"]}";
        await LoadIssues();
    });
    private int IssueNumber() => int.TryParse(IssueNumberBox.Text, out var n) && n > 0 ? n : throw new Exception("请输入有效的 Issue Number。");
    private async void EditIssue_Click(object sender, RoutedEventArgs e) => await Run(async () => { ReadSettings(); var r = await _github.UpdateIssueAsync(IssueNumber(), IssueTitleBox.Text.Trim(), IssueBodyBox.Text); StatusText.Text = $"Issue 已更新：{r?["html_url"]}"; await LoadIssues(); });
    private async void CommentIssue_Click(object sender, RoutedEventArgs e) => await Run(async () => { ReadSettings(); await _github.CommentIssueAsync(IssueNumber(), IssueBodyBox.Text); StatusText.Text = "评论已发送。"; });
    private async void CloseIssue_Click(object sender, RoutedEventArgs e) => await Run(async () => { ReadSettings(); await _github.SetIssueStateAsync(IssueNumber(), true); StatusText.Text = "Issue 已关闭。"; await LoadIssues(); });
    private async void ReopenIssue_Click(object sender, RoutedEventArgs e) => await Run(async () => { ReadSettings(); await _github.SetIssueStateAsync(IssueNumber(), false); StatusText.Text = "Issue 已重新打开。"; await LoadIssues(); });
    private async void RefreshIssues_Click(object sender, RoutedEventArgs e) => await Run(async () => { ReadSettings(); await LoadIssues(); });
    private async Task LoadIssues()
    {
        var issues = await _github.GetIssuesAsync("all");
        IssuesList.Items.Clear();
        foreach (var item in issues)
            if (item?["pull_request"] == null)
                IssuesList.Items.Add($"{item?["number"]}  [{item?["state"]}]  {item?["title"]}");
        StatusText.Text = $"已加载 {IssuesList.Items.Count} 条 Issues。";
    }
    private void IssuesList_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (IssuesList.SelectedItem is not string s) return;
        var first = s.Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
        if (int.TryParse(first, out var n)) IssueNumberBox.Text = n.ToString();
    }
    private async void RefreshReleases_Click(object sender, RoutedEventArgs e) => await Run(async () =>
    {
        ReadSettings();
        var releases = await _github.GetReleasesAsync();
        ReleasesList.Items.Clear();
        foreach (var r in releases) ReleasesList.Items.Add($"{r?["tag_name"]}  |  {r?["name"]}  |  {(r?["draft"]?.GetValue<bool>() == true ? "Draft" : "Published")}");
        StatusText.Text = $"已加载 {ReleasesList.Items.Count} 条 Releases。";
    });
}
