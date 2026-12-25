# JorenoeTools.PublishManager

WPF 桌面端 GitHub Release / Issues 推送工具。

## 环境
- Visual Studio 2022（支持 .NET 10 的版本）或 .NET 10 SDK
- Windows x64

## 打开方式
请打开 **JorenoeTools.PublishManager.sln**（本包使用传统 `.sln`，已将解决方案与项目平台统一为 `Debug|x64` / `Release|x64`）。
不要打开旧目录中的 `.slnx`。

## 编译运行
在项目目录执行：

```powershell
dotnet restore
dotnet build .\JorenoeTools.PublishManager.csproj -c Debug -p:Platform=x64
dotnet run --project .\JorenoeTools.PublishManager.csproj -c Debug -p:Platform=x64
```

## GitHub Token
建议创建 Fine-grained personal access token，授予目标仓库：
- Metadata: Read
- Contents: Read and write（创建 Release / 上传附件）
- Issues: Read and write

Token 通过 Windows DPAPI CurrentUser 加密保存在 `%LOCALAPPDATA%\\JorenoeTools\\PublishManager\\settings.json`。同一 Windows 用户下可解密。

## 当前功能
- GitHub 仓库连接测试
- Release 创建、自动生成 JORENOE_META、Markdown 更新说明
- 多附件上传
- Draft / Pre-release
- Issue 创建、编辑、评论、关闭、重新打开、刷新列表
- Release 列表刷新

说明：创建 Release 时 GitHub 会按 Token 权限及仓库分支状态校验。附件上传在 Release 创建成功后逐个进行；如果某个附件上传失败，Release 本身可能已经创建，需要在 GitHub 上检查并重试附件。
