namespace JorenoeTools.PublishManager.Models;
public sealed class AppSettings
{
    public string Owner { get; set; } = "";
    public string Repository { get; set; } = "";
    public string DefaultBranch { get; set; } = "main";
    public string ProtectedToken { get; set; } = "";
}
