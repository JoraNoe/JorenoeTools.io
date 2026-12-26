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
        // 大附件上传可能持续较长时间，避免 HttpClient 默认 100 秒超时。
        _http.Timeout = TimeSpan.FromMinutes(30);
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
        if (!res.IsSuccessStatusCode)
        {
            string detail = content;
            try
            {
                var error = JsonNode.Parse(content);
                var message = error?["message"]?.GetValue<string>();
                var errors = error?["errors"] is JsonArray items
                    ? string.Join("；", items.Select(x =>
                        $"{x?["resource"]?.ToString()} / {x?["field"]?.ToString()}: {x?["code"]?.ToString()}"))
                    : string.Empty;
                detail = string.IsNullOrWhiteSpace(errors) ? message ?? content : $"{message}（{errors}）";
            }
            catch { }

            throw new GitHubApiException((int)res.StatusCode, detail);
        }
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

    public async Task<JsonNode?> GetReleaseByTagAsync(string tag)
    {
        try
        {
            return await Send(HttpMethod.Get, Base + "/releases/tags/" + Uri.EscapeDataString(tag));
        }
        catch (GitHubApiException ex) when (ex.StatusCode == 404)
        {
            return null;
        }
    }

    public async Task<JsonNode?> CreateReleaseAsync(string tag, string title, string body, bool draft, bool prerelease, string target, bool makeLatest)
        => await Send(HttpMethod.Post, Base + "/releases", new {
            tag_name = tag, name = title, body, draft, prerelease, target_commitish = target,
            make_latest = makeLatest ? "true" : "false"
        });

    public async Task<JsonNode?> UpdateReleaseAsync(long releaseId, string tag, string title, string body, bool draft, bool prerelease, bool makeLatest)
        => await Send(HttpMethod.Patch, Base + "/releases/" + releaseId, new {
            tag_name = tag, name = title, body, draft, prerelease,
            make_latest = makeLatest ? "true" : "false"
        });

    public async Task DeleteAssetByNameAsync(JsonNode? release, string fileName)
    {
        if (release?["assets"] is not JsonArray assets) return;
        foreach (var asset in assets.Where(a => string.Equals(
                     a?["name"]?.GetValue<string>(), fileName, StringComparison.OrdinalIgnoreCase)).ToList())
        {
            if (long.TryParse(asset?["id"]?.ToString(), out var id))
            {
                try { await Send(HttpMethod.Delete, Base + "/releases/assets/" + id); }
                catch (GitHubApiException ex) when (ex.StatusCode == 404) { }
            }
        }
    }

    public async Task UploadAssetAsync(
        string uploadUrl,
        string file,
        IProgress<long>? progress = null,
        CancellationToken cancellationToken = default)
    {
        // GitHub 返回的 upload_url 通常包含 {?name,label} 模板参数。
        var cleanUrl = uploadUrl.Split('{')[0] +
                       "?name=" + Uri.EscapeDataString(Path.GetFileName(file));

        var fileInfo = new FileInfo(file);
        if (!fileInfo.Exists)
            throw new FileNotFoundException("找不到要上传的附件。", file);

        const int maxAttempts = 3;
        Exception? lastError = null;

        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            cancellationToken.ThrowIfCancellationRequested();

            try
            {
                // 每次重试重新打开文件流；不再将整个文件读入内存。
                await using var stream = new FileStream(
                    file, FileMode.Open, FileAccess.Read, FileShare.Read,
                    bufferSize: 1024 * 1024,
                    options: FileOptions.Asynchronous | FileOptions.SequentialScan);

                using var req = new HttpRequestMessage(HttpMethod.Post, cleanUrl);
                req.Headers.Authorization = _http.DefaultRequestHeaders.Authorization;
                req.Headers.UserAgent.ParseAdd("JorenoeTools.PublishManager/1.0");
                req.Headers.Accept.ParseAdd("application/vnd.github+json");

                req.Content = new ProgressStreamContent(stream, fileInfo.Length, progress);
                req.Content.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
                req.Content.Headers.ContentLength = fileInfo.Length;

                using var res = await _http.SendAsync(
                    req, HttpCompletionOption.ResponseHeadersRead, cancellationToken);

                if (res.IsSuccessStatusCode)
                {
                    progress?.Report(fileInfo.Length);
                    return;
                }

                var response = await res.Content.ReadAsStringAsync(cancellationToken);
                var error = $"GitHub 附件上传失败 {(int)res.StatusCode} ({res.ReasonPhrase})：{response}";

                // 认证、权限、文件大小等客户端错误不做无意义重试。
                if ((int)res.StatusCode >= 400 && (int)res.StatusCode < 500 &&
                    res.StatusCode != System.Net.HttpStatusCode.RequestTimeout &&
                    (int)res.StatusCode != 429)
                    throw new InvalidOperationException(error);

                lastError = new HttpRequestException(error);
            }
            catch (Exception ex) when (
                attempt < maxAttempts &&
                ex is HttpRequestException or IOException or TaskCanceledException)
            {
                lastError = ex;
            }

            if (attempt < maxAttempts)
                await Task.Delay(TimeSpan.FromSeconds(attempt * 2), cancellationToken);
        }

        throw new Exception($"附件上传连续失败（已尝试 {maxAttempts} 次）：{lastError?.Message}", lastError);
    }
    /// <summary>把图片提交到仓库指定文件夹，返回可直接访问的图片地址。</summary>
    public async Task<string> UploadImageAsync(string folder, string file, string branch)
    {
        var ext = Path.GetExtension(file).ToLowerInvariant();
        if (ext is not (".png" or ".jpg" or ".jpeg" or ".gif" or ".webp"))
            throw new InvalidOperationException("仅支持 png、jpg、jpeg、gif、webp 图片。");
        if (new FileInfo(file).Length > 10 * 1024 * 1024)
            throw new InvalidOperationException("图片不能超过 10 MB。");

        // 用时间戳命名，避免重名和中文路径问题。
        var name = $"{DateTime.Now:yyyyMMdd-HHmmss}-{Guid.NewGuid().ToString("N")[..6]}{ext}";
        var result = await Send(HttpMethod.Put, Base + $"/contents/{folder}/{name}", new {
            message = $"Upload image {name}",
            content = Convert.ToBase64String(await File.ReadAllBytesAsync(file)),
            branch
        });
        return result?["content"]?["download_url"]?.GetValue<string>()
            ?? throw new Exception("图片已提交，但没有返回图片地址。");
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


public sealed class GitHubApiException : Exception
{
    public int StatusCode { get; }
    public GitHubApiException(int statusCode, string message)
        : base($"GitHub API {statusCode}: {message}") => StatusCode = statusCode;
}

/// <summary>
/// 以固定缓冲区流式上传附件，并报告实际发送进度；不会将整个附件载入内存。
/// </summary>
internal sealed class ProgressStreamContent : HttpContent
{
    private readonly Stream _source;
    private readonly long _length;
    private readonly IProgress<long>? _progress;

    public ProgressStreamContent(Stream source, long length, IProgress<long>? progress)
    {
        _source = source;
        _length = length;
        _progress = progress;
        Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
        Headers.ContentLength = length;
    }

    protected override bool TryComputeLength(out long length)
    {
        length = _length;
        return true;
    }

    protected override Task SerializeToStreamAsync(Stream target, System.Net.TransportContext? context)
        => CopyAsync(target, CancellationToken.None);

    protected override Task SerializeToStreamAsync(
        Stream target,
        System.Net.TransportContext? context,
        CancellationToken cancellationToken)
        => CopyAsync(target, cancellationToken);

    private async Task CopyAsync(Stream target, CancellationToken cancellationToken)
    {
        var buffer = new byte[1024 * 1024];
        long sent = 0;
        int read;

        while ((read = await _source.ReadAsync(buffer.AsMemory(0, buffer.Length), cancellationToken)) > 0)
        {
            await target.WriteAsync(buffer.AsMemory(0, read), cancellationToken);
            sent += read;
            _progress?.Report(sent);
        }
    }
}
