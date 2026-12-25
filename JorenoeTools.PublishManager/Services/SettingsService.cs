using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using JorenoeTools.PublishManager.Models;

namespace JorenoeTools.PublishManager.Services;
public sealed class SettingsService
{
    private readonly string _path = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "JorenoeTools", "PublishManager", "settings.json");

    public AppSettings Load()
    {
        try
        {
            if (!File.Exists(_path)) return new AppSettings();
            var s = JsonSerializer.Deserialize<AppSettings>(File.ReadAllText(_path)) ?? new();
            if (!string.IsNullOrWhiteSpace(s.ProtectedToken))
            {
                var bytes = Convert.FromBase64String(s.ProtectedToken);
                s.ProtectedToken = Encoding.UTF8.GetString(
                    ProtectedData.Unprotect(bytes, null, DataProtectionScope.CurrentUser));
            }
            return s;
        }
        catch { return new AppSettings(); }
    }

    public void Save(AppSettings settings)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        var copy = new AppSettings {
            Owner = settings.Owner, Repository = settings.Repository,
            DefaultBranch = settings.DefaultBranch,
            ProtectedToken = string.IsNullOrWhiteSpace(settings.ProtectedToken) ? "" :
                Convert.ToBase64String(ProtectedData.Protect(
                    Encoding.UTF8.GetBytes(settings.ProtectedToken), null, DataProtectionScope.CurrentUser))
        };
        File.WriteAllText(_path, JsonSerializer.Serialize(copy, new JsonSerializerOptions { WriteIndented = true }));
    }
}
