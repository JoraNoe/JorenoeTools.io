using System.IO;
using System.Text.Json;

namespace JorenoeCinema.Services;

public sealed class StorageService
{
    private readonly string _basePath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "JorenoeCinema");

    private readonly JsonSerializerOptions _options = new()
    {
        WriteIndented = true,
        PropertyNameCaseInsensitive = true
    };

    public StorageService() => Directory.CreateDirectory(_basePath);

    public string GetPath(string fileName) => Path.Combine(_basePath, fileName);

    public async Task SaveAsync<T>(string fileName, T data)
    {
        Directory.CreateDirectory(_basePath);
        var path = GetPath(fileName);
        var temp = path + ".tmp";
        var json = JsonSerializer.Serialize(data, _options);
        await File.WriteAllTextAsync(temp, json);
        File.Move(temp, path, true);
    }

    public async Task<T> LoadAsync<T>(string fileName, T defaultValue)
    {
        var path = GetPath(fileName);
        if (!File.Exists(path)) return defaultValue;
        try
        {
            var json = await File.ReadAllTextAsync(path);
            return JsonSerializer.Deserialize<T>(json, _options) ?? defaultValue;
        }
        catch
        {
            return defaultValue;
        }
    }
}
