using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.IO;

namespace JorenoeTools.PublishManager
{
    public class GithubClient
    {
        public record User(string Login);
        public record Label(string Name);
        public record Issue(int Number, string Title, string? Body, string State, List<Label> Labels,
            User? Assignee, DateTimeOffset UpdatedAt, DateTimeOffset? ClosedAt, JsonElement? PullRequest)
        {
            public string LabelText => string.Join(", ", Labels.Select(l => l.Name));
        }
        public record Release(long Id, string TagName, string? Name, bool Draft, string HtmlUrl, string UploadUrl);

        public sealed class GitHubClient
        {
            static readonly JsonSerializerOptions Json = new()
            {
                PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                PropertyNameCaseInsensitive = true
            };
            readonly HttpClient _http = new() { Timeout = TimeSpan.FromMinutes(30) };
            readonly string _repo;

            public GitHubClient(string token, string owner, string repo)
            {
                _repo = $"https://api.github.com/repos/{Uri.EscapeDataString(owner)}/{Uri.EscapeDataString(repo)}";
                _http.DefaultRequestHeaders.Authorization = new("Bearer", token);
                _http.DefaultRequestHeaders.UserAgent.ParseAdd("GitAutomationPro/1.0");
                _http.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
                _http.DefaultRequestHeaders.Add("X-GitHub-Api-Version", "2022-11-28");
            }

            async Task<T> Send<T>(HttpMethod method, string url, HttpContent? content = null)
            {
                using var request = new HttpRequestMessage(method, url) { Content = content };
                using var response = await _http.SendAsync(request);
                var text = await response.Content.ReadAsStringAsync();
                if (!response.IsSuccessStatusCode)
                    throw new HttpRequestException($"GitHub {(int)response.StatusCode}: {text}");
                return JsonSerializer.Deserialize<T>(text, Json)!;
            }

            Task<T> Write<T>(HttpMethod method, string path, object body) =>
                Send<T>(method, _repo + path, JsonContent.Create(body));

            async Task<List<T>> GetAll<T>(string path)
            {
                var all = new List<T>();
                for (var page = 1; ; page++)
                {
                    var items = await Send<List<T>>(HttpMethod.Get, $"{_repo}{path}per_page=100&page={page}");
                    all.AddRange(items);
                    if (items.Count < 100) return all;
                }
            }

            public async Task<List<Issue>> Issues() =>
                (await GetAll<Issue>("/issues?state=all&")).Where(i => i.PullRequest is null).ToList();
            public Task<List<Release>> Releases() => GetAll<Release>("/releases?");
            public Task CreateIssue(string title, string body, string[] labels) =>
                Write<JsonElement>(HttpMethod.Post, "/issues", new { title, body, labels });
            public Task UpdateIssue(int number, object changes) =>
                Write<JsonElement>(HttpMethod.Patch, $"/issues/{number}", changes);
            public Task Comment(int number, string body) =>
                Write<JsonElement>(HttpMethod.Post, $"/issues/{number}/comments", new { body });

            public Task<Release> CreateRelease(string tag, string target, string name, string body, bool prerelease) =>
                Write<Release>(HttpMethod.Post, "/releases",
                    new { tag_name = tag, target_commitish = target, name, body, draft = true, prerelease });
            public Task<Release> PublishRelease(long id) =>
                Write<Release>(HttpMethod.Patch, $"/releases/{id}", new { draft = false });

            public async Task Upload(Release release, string file)
            {
                var url = release.UploadUrl.Split('{')[0] + "?name=" + Uri.EscapeDataString(Path.GetFileName(file));
                using var content = new StreamContent(File.OpenRead(file));
                content.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
                await Send<JsonElement>(HttpMethod.Post, url, content);
            }

        }

    }
}
