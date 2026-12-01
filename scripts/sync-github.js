
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ==================== 基础配置 ====================

// 修改为你自己的 GitHub 用户名和仓库名
const OWNER = "JoraNoe";
const REPO = "JorenoeTools.io";

// 可选：配置 GitHub Token，提高 API 请求额度
// GitHub Actions 中可以通过环境变量 GITHUB_TOKEN 自动读取
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";

// 输出文件
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_FILE = path.resolve(__dirname, "../data/releases.json");

// 是否展示预发布版本
const INCLUDE_PRERELEASE = true;

// 分类默认图标
const CATEGORY_ICONS = {
    windows: "monitor",
    developer: "code",
    development: "code-2",
    web: "globe",
    tools: "wrench",
    security: "shield-check",
    personal: "folder-code",
    other: "package"
};

// ==================== GitHub API ====================

async function getReleases() {
    const allReleases = [];
    let page = 1;

    while (true) {
        const url =
            `https://api.github.com/repos/${OWNER}/${REPO}/releases` +
            `?per_page=100&page=${page}`;

        const headers = {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "JorenoeTools-Sync"
        };

        if (GITHUB_TOKEN) {
            headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
        }

        const response = await fetch(url, { headers });

        if (!response.ok) {
            const message = await response.text();
            throw new Error(
                `GitHub API 请求失败：${response.status}\n${message}`
            );
        }

        const releases = await response.json();

        if (!Array.isArray(releases) || releases.length === 0) {
            break;
        }

        allReleases.push(...releases);
        page++;

        if (releases.length < 100) {
            break;
        }
    }

    return allReleases;
}


// ==================== GitHub Issues ====================

const ISSUES_OUTPUT_FILE = path.resolve(
    __dirname,
    "../data/issues.json"
);

// 是否包含已经关闭的 Issues
const INCLUDE_CLOSED_ISSUES = true;

async function getIssues() {
    const allIssues = [];
    let page = 1;

    while (true) {
        const state = INCLUDE_CLOSED_ISSUES ? "all" : "open";

        const url =
            `https://api.github.com/repos/${OWNER}/${REPO}/issues` +
            `?state=${state}&per_page=100&page=${page}`;

        const headers = {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "JorenoeTools-Sync"
        };

        if (GITHUB_TOKEN) {
            headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
        }

        const response = await fetch(url, { headers });

        if (!response.ok) {
            const message = await response.text();
            throw new Error(
                `GitHub Issues API 请求失败：${response.status}\n${message}`
            );
        }

        const issues = await response.json();

        if (!Array.isArray(issues) || issues.length === 0) {
            break;
        }

        // GitHub Issues API 也会返回 Pull Requests，这里排除它们
        const filteredIssues = issues.filter(
            issue => !issue.pull_request
        );

        allIssues.push(...filteredIssues);

        page++;

        if (issues.length < 100) {
            break;
        }
    }

    return allIssues;
}

// ==================== Issues 数据转换 ====================

function transformIssue(issue) {
    return {
        id: issue.id,
        number: issue.number,

        title: issue.title,
        body: issue.body || "",

        state: issue.state,
        stateReason: issue.state_reason || "",

        labels: (issue.labels || []).map(label => ({
            name: label.name,
            color: label.color,
            description: label.description || ""
        })),

        author: {
            login: issue.user?.login || "unknown",
            avatar: issue.user?.avatar_url || "",
            url: issue.user?.html_url || ""
        },

        comments: issue.comments,

        createdAt: issue.created_at,
        updatedAt: issue.updated_at,
        closedAt: issue.closed_at,

        url: issue.html_url
    };
}

// ==================== 同步 Issues ====================

async function syncIssues() {
    console.log("正在同步 GitHub Issues...");

    const issues = await getIssues();

    const result = issues
        .map(transformIssue)
        .sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        );

    await fs.mkdir(path.dirname(ISSUES_OUTPUT_FILE), {
        recursive: true
    });

    await fs.writeFile(
        ISSUES_OUTPUT_FILE,
        JSON.stringify(result, null, 4),
        "utf-8"
    );

    console.log(`Issues 同步完成：${result.length} 条`);
    console.log(`输出文件：${ISSUES_OUTPUT_FILE}`);

    return result;
}



// ==================== 解析 Release Metadata ====================

// 支持 Release 描述开头的 YAML 格式元数据
function parseMetadata(body = "") {
    const match = body.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);

    if (!match) {
        return {
            metadata: {},
            content: body.trim()
        };
    }

    const metadata = {};

    for (const line of match[1].split(/\r?\n/)) {
        const index = line.indexOf(":");

        if (index === -1) continue;

        const key = line.slice(0, index).trim();
        let value = line.slice(index + 1).trim();

        // 去掉简单的引号
        value = value.replace(/^["']|["']$/g, "");

        if (key) {
            metadata[key] = value;
        }
    }

    const content = body.slice(match[0].length).trim();

    return { metadata, content };
}

// ==================== 分类处理 ====================

function normalizeCategory(category = "other") {
    const value = category.toLowerCase().trim();

    return CATEGORY_ICONS[value] ? value : "other";
}

// ==================== 数据转换 ====================

function transformRelease(release) {
    const { metadata, content } = parseMetadata(release.body || "");

    const category = normalizeCategory(metadata.category);

    // 支持通过 hidden: true 隐藏某个 Release
    if (metadata.hidden === "true") {
        return null;
    }

    // 计算文件总大小
    const totalSize = (release.assets || []).reduce(
        (sum, asset) => sum + asset.size,
        0
    );

    return {
        id: release.id,

        // 基础信息
        product: metadata.product || release.name || release.tag_name,
        title: metadata.title || release.name || release.tag_name,
        description: metadata.description || content || "暂无软件介绍。",

        // 分类和图标
        category,
        icon: metadata.icon || CATEGORY_ICONS[category],

        // 技术信息
        technology: metadata.technology || "",
        platform: metadata.platform || "",

        // 项目地址
        website: metadata.website || "",
        github: release.html_url,

        // 版本信息
        version: metadata.version || release.tag_name,
        status: metadata.status || (
            release.prerelease ? "beta" : "stable"
        ),

        // 发布时间
        publishedAt: release.published_at,
        updatedAt: release.updated_at,

        // Release 信息
        prerelease: release.prerelease,
        draft: release.draft,
        tagName: release.tag_name,

        // 下载统计
        downloadCount: (release.assets || []).reduce(
            (sum, asset) => sum + asset.download_count,
            0
        ),

        totalSize,

        // 下载文件
        assets: (release.assets || []).map(asset => ({
            name: asset.name,
            size: asset.size,
            downloadCount: asset.download_count,
            downloadUrl: asset.browser_download_url,
            contentType: asset.content_type
        })),

        // 页面链接
        releaseUrl: release.html_url
    };
}

// ==================== 主程序 ====================


async function main() {
    console.log("==================================");
    console.log(" Jorenoe Tools GitHub Sync");
    console.log("==================================");

    console.log(`正在同步仓库：${OWNER}/${REPO}`);

    // 1. 同步 Releases
    console.log("\n[1/2] 正在同步 Releases...");

    const releases = await getReleases();

    const releaseResult = releases
        .filter(release => INCLUDE_PRERELEASE || !release.prerelease)
        .map(transformRelease)
        .filter(Boolean)
        .sort((a, b) =>
            new Date(b.publishedAt || 0) -
            new Date(a.publishedAt || 0)
        );

    await fs.mkdir(path.dirname(OUTPUT_FILE), {
        recursive: true
    });

    await fs.writeFile(
        OUTPUT_FILE,
        JSON.stringify(releaseResult, null, 4),
        "utf-8"
    );

    console.log(`Releases 同步完成：${releaseResult.length} 个`);

    // 2. 同步 Issues
    console.log("\n[2/2] 正在同步 Issues...");

    const issues = await syncIssues();

    console.log("\n==================================");
    console.log(" Jorenoe Tools 同步完成");
    console.log("==================================");
    console.log(`Releases：${releaseResult.length} 个`);
    console.log(`Issues：${issues.length} 条`);
    console.log("==================================");
}


main().catch(error => {
    console.error("同步失败：", error);
    process.exitCode = 1;
});
