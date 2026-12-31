# Jorenoe Tools SEO 部署说明

## 本次已调整
- 优化首页 Title、Description、Keywords、Author、Robots。
- 增加 Canonical、hreflang、Open Graph、Twitter Card。
- 增加 WebSite、Person、CollectionPage JSON-LD。
- 增加 robots.txt、sitemap.xml。
- 为禁用 JavaScript 的访问场景增加基础可读内容。
- 将首页 H1 改为包含品牌和核心主题的语义标题。
- 保留原有深色 UI、JS 功能和页面结构。

## 部署
将压缩包内文件合并到 GitHub Pages 仓库根目录，覆盖同名文件并新增 robots.txt、sitemap.xml，然后提交推送。

## 重要限制
本次上传包只包含 index.html、scripts/ 和 styles/ 的部分文件，没有 assets/、data/、GitHub Actions 工作流或仓库完整目录。因此本次只对现有文件做基础 SEO 优化，没有伪造缺失资源，也没有生成每个软件独立详情页。

## 上线后检查
1. 打开 https://joranoe.github.io/JorenoeTools.io/robots.txt
2. 打开 https://joranoe.github.io/JorenoeTools.io/sitemap.xml
3. 在 Google Search Console 添加网址资源并提交 sitemap.xml。
4. 在 Bing Webmaster Tools 添加网站并提交 sitemap.xml。
5. 使用 Google Rich Results Test 检查 JSON-LD。
6. 使用 PageSpeed Insights 检查性能与 Core Web Vitals。

注意：SEO 不保证立即收录或排名。搜索引擎需要重新抓取页面，且动态生成的软件卡片仍建议后续改成可被爬虫直接读取的静态详情页。
