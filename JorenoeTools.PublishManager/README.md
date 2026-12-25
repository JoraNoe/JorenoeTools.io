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


## 本次优化
- 调整窗口尺寸、按钮、列表和控件样式，统一暗色主题与圆角交互。
- 附件选择后显示文件数量和总大小。
- 上传时显示当前文件、已发送大小和整体进度。
- 附件使用 `FileStream + StreamContent` 风格的流式传输，不再通过 `File.ReadAllBytesAsync` 将整个大文件载入内存，降低大附件上传时的内存峰值。
- 上传请求超时调整为 30 分钟。
- 网络瞬时错误和服务端错误最多自动重试 3 次；权限、认证等明确的客户端错误直接提示。
- 上传失败时，GitHub Release 可能已经创建成功；请检查 Release 页面后再重试附件，避免重复创建版本。
