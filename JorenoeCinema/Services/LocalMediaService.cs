using JorenoeCinema.Models;
using System.IO;

namespace JorenoeCinema.Services;

public sealed class LocalMediaService
{
    private static readonly HashSet<string> Extensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".mp4", ".mkv", ".avi", ".mov", ".wmv", ".flv", ".m4v", ".ts", ".webm", ".mpg", ".mpeg"
    };

    public async Task<List<MediaItem>> ScanFolderAsync(string folder, CancellationToken cancellationToken = default)
    {
        return await Task.Run(() =>
        {
            var result = new List<MediaItem>();
            if (!Directory.Exists(folder)) return result;

            foreach (var file in Directory.EnumerateFiles(folder, "*.*", SearchOption.AllDirectories))
            {
                cancellationToken.ThrowIfCancellationRequested();
                if (!Extensions.Contains(Path.GetExtension(file))) continue;

                result.Add(new MediaItem
                {
                    Id = file,
                    Title = Path.GetFileNameWithoutExtension(file),
                    Category = GuessCategory(file),
                    SourceType = "Local",
                    StreamUrl = file,
                    Overview = file
                });
            }
            return result.OrderBy(x => x.Title).ToList();
        }, cancellationToken);
    }

    private static string GuessCategory(string path)
    {
        var p = path.ToLowerInvariant();
        if (p.Contains("anime") || p.Contains("动漫")) return "动漫";
        if (p.Contains("documentary") || p.Contains("纪录")) return "纪录片";
        if (p.Contains("series") || p.Contains("tv") || p.Contains("电视剧")) return "电视剧";
        return "电影";
    }
}
