using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace JorenoeTools.PublishManager.Services;

public sealed class GitHubService
{
    private readonly HttpClient _http = new();
    private string _owner = "", _repo = "";
    public GitHubService()
    {
        _http.DefaultRequestHeaders.UserAgent.ParseAdd("JorenoeTools.PublishManager/1.0");
        _http.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
        _http.DefaultRequestHeaders.Add("X-GitHub-Api-Version", "2022-11-28");
    }
    public void Configure(string owner, string repo, string token)
    {
        _owner = owner.Trim(); _repo = repo.Trim();
        _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token.Trim());
    }
    private string Base => $"https://api.github.com/repos/{_owner}/{_repo}";
    private async Task<JsonNode?> Send(HttpMethod method, string url, object? body = null)
    {
        using var req = new HttpRequestMessage(method, url);
        if (body != null) req.Content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
        using var res = await _http.SendAsync(req);
        var content = await res.Content.ReadAsStringAsync();
        if (!res.IsSuccessStatusCode) throw new Exception($"GitHub API {(int)res.StatusCode}: {content}");
        return string.IsNullOrWhiteSpace(content) ? null : JsonNode.Parse(content);
    }
    public async Task<string> TestAsync()
    {
        var n = await Send(HttpMethod.Get, Base);
        return $"连接成功：{n?["full_name"]}";
    }
    public async Task<JsonArray> GetReleasesAsync() =>
        (await Send(HttpMethod.Get, Base + "/releases?per_page=100")) as JsonArray ?? new();
    public async Task<JsonArray> GetIssuesAsync(string state = "open") =>
        (await Send(HttpMethod.Get, Base + $"/issues?state={state}&per_page=100")) as JsonArray ?? new();

    public async Task<JsonNode?> CreateReleaseAsync(string tag, string title, string body, bool draft, bool prerelease, string target)
        => await Send(HttpMethod.Post, Base + "/releases", new {
            tag_name = tag, name = title, body, draft, prerelease, target_commitish = target
        });

    public async Task UploadAssetAsync(string uploadUrl, string file)
    {
        var cleanUrl = uploadUrl.Split('{')[0] + "?name=" + Uri.EscapeDataString(Path.GetFileName(file));
        using var req = new HttpRequestMessage(HttpMethod.Post, cleanUrl);
        req.Headers.Authorization = _http.DefaultRequestHeaders.Authorization;
        req.Headers.UserAgent.ParseAdd("JorenoeTools.PublishManager/1.0");
        req.Headers.Accept.ParseAdd("application/vnd.github+json");
        req.Content = new ByteArrayContent(await File.ReadAllBytesAsync(file));
        req.Content.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
        using var res = await _http.SendAsync(req);
        if (!res.IsSuccessStatusCode) throw new Exception($"附件上传失败 {(int)res.StatusCode}: {await res.Content.ReadAsStringAsync()}");
    }
    public async Task<JsonNode?> CreateIssueAsync(string title, string body, string labels)
    {
        var arr = labels.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return await Send(HttpMethod.Post, Base + "/issues", new { title, body, labels = arr });
    }
    public async Task<JsonNode?> UpdateIssueAsync(int number, string title, string body) =>
        await Send(HttpMethod.Patch, Base + $"/issues/{number}", new { title, body });
    public async Task CommentIssueAsync(int number, string body) =>
        await Send(HttpMethod.Post, Base + $"/issues/{number}/comments", new { body });
    public async Task SetIssueStateAsync(int number, bool closed) =>
        await Send(HttpMethod.Patch, Base + $"/issues/{number}", new { state = closed ? "closed" : "open" });
}
