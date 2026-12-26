# Jorenoe Tools 网站文档

在线地址：https://joranoe.github.io/JorenoeTools.io/
仓库：https://github.com/JoraNoe/JorenoeTools.io

## 功能简介
静态网站，展示软件发布、下载和最新动态。软件内容来自 GitHub Releases，动态来自 GitHub Issues，留言板使用 giscus。

## 目录结构
| 路径 | 作用 |
| --- | --- |
| `index.html` | 页面、样式和主要逻辑 |
| `styles/enhance.css` | 增强样式（含浅色主题） |
| `scripts/sync-github.js` | 把 Releases、Issues 同步为本地 JSON |
| `scripts/rss.mjs` | 生成 `feed.xml` |
| `scripts/enhance.js`、`features.js`、`extra.js`、`ideas.js` | 页面增强功能 |
| `scripts/busuanzi.js` | 访问统计 |
| `data/` | `releases.json`、`issues.json` |
| `assets/` | Logo、图标、插图 |

## 数据更新
页面读取 `data/` 里的 JSON，所以发布后需要先同步。如果仓库已配置自动任务，等它运行完成即可；手动同步时在仓库根目录执行（需要 Node.js 18 及以上）：

```bash
node scripts/sync-github.js
node scripts/rss.mjs
```

然后提交并推送生成的文件。频繁请求时可设置环境变量 `GITHUB_TOKEN`。草稿版本不会同步。

## 发布信息格式
写在 Release 说明开头，每行一项：

```text
<!-- JORENOE_META
product: 产品名
title: 显示标题
version: v1.0.0
category: utility
icon: 🧰
description: 一句话介绍
technology: .NET 10 / WPF
platform: Windows x64
website: https://example.com
image: https://example.com/cover.png
-->

这里写更新说明。
```

| 字段 | 说明 |
| --- | --- |
| `product` | 同一产品的多个版本会合并为一张卡片 |
| `category` | `utility`、`windows`、`developer`、`personal`、`other` |
| `type` | 可选：`software` 或 `resource` |
| `image` | 可选。不填时取说明里的第一张 `https://` 图片；都没有则不显示 |

图片建议使用 16:9（如 1280×720），显示在卡片日期上方。




# JorenoeTools.PublishManager 使用文档

用于发布 GitHub Release、管理 Issues 的 WPF 桌面工具。

## 环境与运行
- Windows x64
- .NET 10 SDK（或支持 .NET 10 的 Visual Studio）

打开 `JorenoeTools.PublishManager.sln`，或在项目目录执行：

```powershell
dotnet restore
dotnet run --project .\JorenoeTools.PublishManager.csproj -c Debug -p:Platform=x64
```

## 首次配置
| 项目 | 填写内容 |
| --- | --- |
| Owner | `JoraNoe` |
| Repository | `JorenoeTools.io` |
| Branch | 仓库默认分支 |
| Token | Fine-grained token |

Token 权限：Metadata 读取、Contents 读写、Issues 读写。Token 使用 Windows DPAPI 加密，保存在 `%LOCALAPPDATA%\JorenoeTools\PublishManager\settings.json`。

填写后先点“测试连接”。

## 发布 Release
1. 填写版本号、标题、分类、图标、说明等信息。
2. 需要卡片图片时，点“上传图片”，地址会自动填入 Image。
3. 填写更新说明，选择附件。
4. 点“预览 META”检查内容。
5. 点“发布 Release 并上传附件”。

- 版本号（Tag）已存在时会**更新原 Release**，同名附件会被替换。
- 更新时说明内容整体覆盖，请把原有信息（包括图片地址）填完整。
- 附件上传失败时 Release 可能已经创建，请先到 GitHub 检查再重试。

## 管理 Issues
- 支持创建、编辑、评论、关闭、重新打开和刷新列表。
- 点“插入图片”会在光标处插入图片 Markdown。
- 编辑会用正文框内容**覆盖原正文**，请先复制原文。

## 图片上传规则
| 用途 | 仓库文件夹 |
| --- | --- |
| Release 图片 | `ReleaseImageStores` |
| Issues 图片 | `IssuesImageStores` |

支持 png、jpg、jpeg、gif、webp，单张不超过 10 MB。上传后立即提交到仓库并按时间自动命名。仓库公开时图片也公开，请勿上传含隐私信息的截图。

## 发布后
网站需要同步 `data/` 数据后才会显示新内容。

