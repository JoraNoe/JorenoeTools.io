
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ==================== 基础配置 ====================

const OWNER = "JoraNoe";
const REPO = "JorenoeTools.io";

// GitHub Token
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";

// 当前脚本目录
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// JSON 输出目录
const DATA_DIR = path.resolve(__dirname, "../data");

// 输出文件
const OUTPUT_FILE = path.join(DATA_DIR, "releases.json");
const ISSUES_OUTPUT_FILE = path.join(DATA_DIR, "issues.json");

// 是否展示预发布版本
const INCLUDE_PRERELEASE = true;

// 是否包含已经关闭的 Issues
const INCLUDE_CLOSED_ISSUES = true;

// ==================== GitHub API 配置 ====================

const API_BASE_URL =
    `https://api.github.com/repos/${OWNER}/${REPO}`;

function getHeaders() {
    const headers = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "JorenoeTools-Sync"
    };

    if (GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
    }

    return headers;
}

// ==================== 通用 API 请求 ====================

async function requestGitHub(url) {
    const response = await fetch(url, {
        headers: getHeaders()
    });

    if (!response.ok) {
        const message = await response.text();

        throw new Error(
            `GitHub API 请求失败：${response.status}\n${message}`
        );
    }

    return response.json();
}

// ==================== 获取所有 Releases ====================

async function getReleases() {
    const allReleases = [];
    let page = 1;

    while (true) {
        const url =
            `${API_BASE_URL}/releases` +
            `?per_page=100&page=${page}`;

        console.log(`正在获取 Releases，第 ${page} 页...`);

        const releases = await requestGitHub(url);

        if (!Array.isArray(releases) || releases.length === 0) {
            break;
        }

        // 保留 GitHub 原始字段结构
        allReleases.push(...releases);

        page++;

        if (releases.length < 100) {
            break;
        }
    }

    return allReleases;
}

// ==================== 获取所有 Issues ====================

async function getIssues() {
    const allIssues = [];
    let page = 1;

    const state = INCLUDE_CLOSED_ISSUES ? "all" : "open";

    while (true) {
        const url =
            `${API_BASE_URL}/issues` +
            `?state=${state}&per_page=100&page=${page}`;

        console.log(`正在获取 Issues，第 ${page} 页...`);

        const issues = await requestGitHub(url);

        if (!Array.isArray(issues) || issues.length === 0) {
            break;
        }

        // GitHub Issues API 也会返回 Pull Requests
        // 前端同样会过滤，这里提前过滤一次
        const filteredIssues = issues.filter(
            issue => !issue.pull_request
        );

        // 保留 GitHub 原始字段结构
        allIssues.push(...filteredIssues);

        page++;

        if (issues.length < 100) {
            break;
        }
    }

    return allIssues;
}

// ==================== 获取单个 Issue 的评论（只读展示） ====================

async function getIssueComments(issueNumber) {
    const allComments = [];
    let page = 1;

    while (true) {
        const url =
            `${API_BASE_URL}/issues/${issueNumber}/comments` +
            `?per_page=100&page=${page}`;

        const comments = await requestGitHub(url);

        if (!Array.isArray(comments) || comments.length === 0) {
            break;
        }

        // 只保留前端展示需要的字段，避免 JSON 体积膨胀
        allComments.push(...comments.map(comment => ({
            id: comment.id,
            body: comment.body,
            created_at: comment.created_at,
            updated_at: comment.updated_at,
            html_url: comment.html_url,
            user: comment.user ? {
                login: comment.user.login,
                avatar_url: comment.user.avatar_url,
                html_url: comment.user.html_url
            } : null
        })));

        page++;

        if (comments.length < 100) {
            break;
        }
    }

    return allComments;
}

// ==================== 保存 JSON 文件 ====================

async function saveJson(filePath, data) {
    await fs.mkdir(path.dirname(filePath), {
        recursive: true
    });

    await fs.writeFile(
        filePath,
        JSON.stringify(data, null, 4),
        "utf-8"
    );

    console.log(`文件已生成：${filePath}`);
}

// ==================== 同步 Releases ====================

async function syncReleases() {
    console.log("\n[1/2] 正在同步 GitHub Releases...");

    const releases = await getReleases();

    // 过滤预发布版本
    const result = releases
        .filter(release => !release.draft)
        .filter(release =>
            INCLUDE_PRERELEASE || !release.prerelease
        )
        .sort((a, b) =>
            new Date(b.published_at || 0) -
            new Date(a.published_at || 0)
        );

    // 直接保存 GitHub 原始 Release 数据
    await saveJson(OUTPUT_FILE, result);

    console.log(`Releases 同步完成：${result.length} 个`);

    return result;
}

// ==================== 同步 Issues ====================

async function syncIssues() {
    console.log("\n[2/2] 正在同步 GitHub Issues...");

    const issues = await getIssues();

    // 按更新时间倒序排列
    const result = issues.sort((a, b) =>
        new Date(b.updated_at || b.created_at || 0) -
        new Date(a.updated_at || a.created_at || 0)
    );

    // 为每条动态附加评论内容：前台只读展示，写评论仍跳转 GitHub 原始 Issue
    console.log(`正在同步 ${result.length} 条 Issue 的评论...`);

    for (const issue of result) {
        if (!issue.comments) {
            issue.comments_data = [];
            continue;
        }

        try {
            issue.comments_data = await getIssueComments(issue.number);
        } catch (error) {
            console.warn(`Issue #${issue.number} 评论获取失败：${error.message}`);
            issue.comments_data = [];
        }
    }

    // 保存 GitHub 原始 Issues 数据（附带 comments_data 评论列表）
    await saveJson(ISSUES_OUTPUT_FILE, result);

    console.log(`Issues 同步完成：${result.length} 条`);

    return result;
}

// ==================== 主程序 ====================

async function main() {
    console.log("==================================");
    console.log(" Jorenoe Tools GitHub Sync");
    console.log("==================================");

    console.log(`仓库：${OWNER}/${REPO}`);
    console.log(`Token：${GITHUB_TOKEN ? "已配置" : "未配置"}`);

    // 创建数据目录
    await fs.mkdir(DATA_DIR, {
        recursive: true
    });

    // 同步 Releases
    const releases = await syncReleases();

    // 同步 Issues
    const issues = await syncIssues();

    console.log("\n==================================");
    console.log(" Jorenoe Tools 同步完成");
    console.log("==================================");
    console.log(`Releases：${releases.length} 个`);
    console.log(`Issues：${issues.length} 条`);
    console.log(`数据目录：${DATA_DIR}`);
    console.log("==================================");
}

// ==================== 执行 ====================

main().catch(error => {
    console.error("\n同步失败：", error);
    process.exitCode = 1;
});
