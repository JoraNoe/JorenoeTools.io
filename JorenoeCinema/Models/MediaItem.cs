namespace JorenoeCinema.Models;

public class MediaItem
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Title { get; set; } = "";
    public string Overview { get; set; } = "";
    public string Poster { get; set; } = "";
    public string Backdrop { get; set; } = "";
    public string Category { get; set; } = "电影";
    public string ReleaseDate { get; set; } = "";
    public string Region { get; set; } = "";
    public string Genre { get; set; } = "";
    public double Rating { get; set; }
    public string SourceType { get; set; } = "Local";
    public string StreamUrl { get; set; } = "";
    public bool IsFavorite { get; set; }
    public bool IsLocal => SourceType.Equals("Local", StringComparison.OrdinalIgnoreCase);
}
