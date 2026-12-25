using System.Net.Http;
using System.Text.Json;
using JorenoeCinema.Models;

namespace JorenoeCinema.Services;

/// <summary>
/// Loads a JSON catalogue from a public/licensed provider endpoint.
/// This client does not scrape sites or provide unlicensed streams.
/// </summary>
public sealed class OnlineMediaService
{
    private static readonly HttpClient Http = new()
    {
        Timeout = TimeSpan.FromSeconds(15)
    };

    public async Task<List<MediaItem>> LoadCatalogueAsync(string catalogueUrl, CancellationToken cancellationToken = default)
    {
        if (!Uri.TryCreate(catalogueUrl, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
            throw new InvalidOperationException("请填写有效的 HTTP/HTTPS 目录地址。");

        using var response = await Http.GetAsync(uri, cancellationToken);
        response.EnsureSuccessStatusCode();

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        var items = await JsonSerializer.DeserializeAsync<List<MediaItem>>(
            stream,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true },
            cancellationToken);

        return items ?? [];
    }
}
