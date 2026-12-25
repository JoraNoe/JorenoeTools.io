using System.Windows;
using System.Windows.Input;
using LibVLCSharp.Shared;
using JorenoeCinema.Models;

namespace JorenoeCinema.Views;

public partial class PlayerWindow : Window
{
    private readonly LibVLC _libVlc;
    private readonly MediaPlayer _mediaPlayer;

    public PlayerWindow(MediaItem item)
    {
        InitializeComponent();
        _libVlc = new LibVLC();
        _mediaPlayer = new MediaPlayer(_libVlc);
        VideoView.MediaPlayer = _mediaPlayer;
        Loaded += (_, _) => StartPlayback(item);
        Closed += (_, _) =>
        {
            _mediaPlayer.Stop();
            VideoView.MediaPlayer = null;
            _mediaPlayer.Dispose();
            _libVlc.Dispose();
        };
    }

    private void StartPlayback(MediaItem item)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(item.StreamUrl))
                throw new InvalidOperationException("该条目没有可播放地址。");

            using var media = new Media(_libVlc, item.StreamUrl, item.IsLocal ? FromType.FromPath : FromType.FromLocation);
            _mediaPlayer.Play(media);
            StatusText.Text = item.Title;
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, "播放失败", MessageBoxButton.OK, MessageBoxImage.Warning);
        }
    }

    private void PlayPause_Click(object sender, RoutedEventArgs e)
    {
        if (_mediaPlayer.IsPlaying) _mediaPlayer.Pause();
        else _mediaPlayer.Play();
    }

    private void Stop_Click(object sender, RoutedEventArgs e) => _mediaPlayer.Stop();

    private void Window_KeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.Escape && WindowStyle != WindowStyle.None)
            Close();
        else if (e.Key == Key.Space)
            PlayPause_Click(this, new RoutedEventArgs());
        else if (e.Key == Key.F11)
        {
            if (WindowStyle == WindowStyle.None)
            {
                WindowStyle = WindowStyle.SingleBorderWindow;
                WindowState = WindowState.Normal;
            }
            else
            {
                WindowStyle = WindowStyle.None;
                WindowState = WindowState.Maximized;
            }
        }
    }
}
