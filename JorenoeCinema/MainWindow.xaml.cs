using System.Collections.ObjectModel;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using JorenoeCinema.Models;
using JorenoeCinema.Services;
using JorenoeCinema.Views;
using Microsoft.Win32;

namespace JorenoeCinema;

public partial class MainWindow : Window
{
    private readonly LocalMediaService _localService = new();
    private readonly OnlineMediaService _onlineService = new();
    private readonly StorageService _storage = new();
    private readonly ObservableCollection<MediaItem> _allItems = [];
    private string _currentCategory = "首页";
    private List<MediaItem> _history = [];
    private List<MediaItem> _favorites = [];

    public MainWindow()
    {
        InitializeComponent();
        MediaList.ItemsSource = _allItems;
        Loaded += async (_, _) => await LoadLocalDataAsync();
    }

    private async Task LoadLocalDataAsync()
    {
        _history = await _storage.LoadAsync("history.json", new List<MediaItem>());
        _favorites = await _storage.LoadAsync("favorites.json", new List<MediaItem>());
        var cached = await _storage.LoadAsync("library.json", new List<MediaItem>());
        ReplaceItems(cached);
        UpdateStatus($"已载入本地媒体：{cached.Count} 项");
    }

    private void ReplaceItems(IEnumerable<MediaItem> items)
    {
        _allItems.Clear();
        foreach (var item in items) _allItems.Add(item);
        ApplyFilter();
    }

    private void Navigation_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button button || button.Tag is not string category) return;
        _currentCategory = category;
        PageTitle.Text = category == "首页" ? "发现好内容" : category;
        SectionTitle.Text = category == "首页" ? "全部内容" : category;
        ApplyFilter();
    }

    private void ApplyFilter()
    {
        var query = SearchBox.Text.Trim();
        IEnumerable<MediaItem> items = _allItems;

        if (_currentCategory == "收藏")
            items = _favorites;
        else if (_currentCategory == "历史")
            items = _history;
        else if (_currentCategory != "首页")
            items = items.Where(x => x.Category == _currentCategory);

        if (!string.IsNullOrWhiteSpace(query))
            items = items.Where(x => x.Title.Contains(query, StringComparison.OrdinalIgnoreCase));

        var result = items.ToList();
        MediaList.ItemsSource = result;
        CountText.Text = $"{result.Count} 项";
    }

    private void SearchBox_TextChanged(object sender, TextChangedEventArgs e)
    {
        if (IsLoaded) ApplyFilter();
    }

    private void Search_Click(object sender, RoutedEventArgs e) => ApplyFilter();

    private async void ScanFolder_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new OpenFolderDialog
        {
            Title = "选择要扫描的视频文件夹",
            Multiselect = false
        };

        if (dialog.ShowDialog() != true) return;

        try
        {
            UpdateStatus("正在扫描视频文件……");
            var found = await _localService.ScanFolderAsync(dialog.FolderName);
            var existing = _allItems.Where(x => !x.IsLocal).ToList();
            var merged = existing.Concat(found)
                .GroupBy(x => x.Id, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First()).ToList();

            await _storage.SaveAsync("library.json", merged);
            ReplaceItems(merged);
            UpdateStatus($"扫描完成：找到 {found.Count} 个视频文件");
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, "扫描失败", MessageBoxButton.OK, MessageBoxImage.Warning);
            UpdateStatus("扫描失败");
        }
    }

    private async void PlayItem_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button { Tag: MediaItem item }) return;
        try
        {
            var player = new PlayerWindow(item) { Owner = this };
            player.Show();
            _history.RemoveAll(x => x.Id == item.Id);
            _history.Insert(0, item);
            if (_history.Count > 200) _history = _history.Take(200).ToList();
            await _storage.SaveAsync("history.json", _history);
            UpdateStatus($"正在播放：{item.Title}");
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, "无法播放", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private async void Settings_Click(object sender, RoutedEventArgs e)
    {
        var url = Microsoft.VisualBasic.Interaction.InputBox(
            "输入由你有权使用的在线影视目录 JSON 地址：",
            "在线影视目录",
            "");

        if (string.IsNullOrWhiteSpace(url)) return;

        try
        {
            UpdateStatus("正在获取在线目录……");
            var online = await _onlineService.LoadCatalogueAsync(url);
            foreach (var item in online)
            {
                item.SourceType = "Online";
                if (string.IsNullOrWhiteSpace(item.Id)) item.Id = Guid.NewGuid().ToString("N");
            }

            var merged = _allItems.Where(x => x.IsLocal).Concat(online)
                .GroupBy(x => x.Id, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First()).ToList();

            await _storage.SaveAsync("library.json", merged);
            ReplaceItems(merged);
            await _storage.SaveAsync("sources.json", new { CatalogueUrl = url });
            UpdateStatus($"在线目录载入完成：{online.Count} 项");
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, "在线目录载入失败", MessageBoxButton.OK, MessageBoxImage.Warning);
            UpdateStatus("在线目录载入失败");
        }
    }

    private void UpdateStatus(string message) => StatusText.Text = message;
}
