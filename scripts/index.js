/* =====================================================
          JORENOE TOOLS - GITHUB RELEASE AUTO SYNC
       ===================================================== */

const GITHUB_OWNER = "JoraNoe";
const GITHUB_REPO = "JorenoeTools.io";


// 本地静态数据源
const RELEASE_DATA_URL = "./data/releases.json";

const REPO_URL =
    `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;

const CACHE_KEY =
    `jorenoe_releases_${GITHUB_OWNER}_${GITHUB_REPO}`;

const CACHE_DURATION = 5 * 60 * 1000;

const CATEGORY_NAMES = {
    windows: "Windows",
    developer: "开发工具",
    utility: "实用工具",
    other: "其他",
    personal: "个人项目"
};

const CATEGORY_ICONS = {
    personal: "👤",
    windows: "🖥️",
    developer: "⚙️",
    utility: "🧰",
    other: "🚀"
};

const toolGrid = document.getElementById("toolGrid");
const toolPagination = document.getElementById("toolPagination");
const searchInput = document.getElementById("searchInput");
const refreshInfo = document.getElementById("refreshInfo");
const TOOL_PAGE_SIZE = 6;

let allReleases = [];
let currentCategory = "all";
let currentToolPage = 1;

/* GitHub 链接 */

document.getElementById("githubLink").href = REPO_URL;

/* =====================================================
   Lucide 图标刷新
===================================================== */

function refreshIcons() {
    if (window.lucide) {
        lucide.createIcons();
    }
}

/* =====================================================
   解析 Release 元数据
===================================================== */

function parseRelease(release) {

    const body = release.body || "";

    const metaMatch = body.match(
        /<!--\s*JORENOE_META([\s\S]*?)-->/i
    );

    const metadata = {};

    if (metaMatch) {

        metaMatch[1].split(/\r?\n/).forEach(line => {

            const index = line.indexOf(":");

            if (index === -1) return;

            const key = line.slice(0, index)
                .trim()
                .toLowerCase();

            const value = line.slice(index + 1)
                .trim()
                .replace(/^["']|["']$/g, "");

            if (key && value) {
                metadata[key] = value;
            }
        });
    }

    const notes = body.replace(
        /<!--\s*JORENOE_META[\s\S]*?-->/i,
        ""
    ).trim();

    const rawCategory = (metadata.category || "other")
        .toLowerCase();

    const category = CATEGORY_NAMES[rawCategory]
        ? rawCategory
        : "other";

    return {
        id: release.id,
        product: metadata.product || release.name || release.tag_name,
        title: metadata.title || release.name || release.tag_name,
        description: metadata.description || "暂无软件介绍。",
        category,
        type: (metadata.type || "").toLowerCase(),
        icon: metadata.icon || CATEGORY_ICONS[category],
        technology: metadata.technology || "",
        platform: metadata.platform || "",
        website: metadata.website || "",
        image: metadata.image ||
            (notes.match(/!\[[^\]]*\]\((https:\/\/[^\s)]+)/) || notes.match(/<img[^>]+src=["'](https:\/\/[^"']+)/i) || [])[1] || "",
        version: metadata.version || release.tag_name,
        date: release.published_at,
        prerelease: release.prerelease,
        url: release.html_url,
        notes,
        assets: release.assets || [],
        downloadCount: (release.assets || [])
            .reduce((sum, asset) =>
                sum + (asset.download_count || 0), 0)
    };
}

/* =====================================================
   获取所有历史 Release
===================================================== */

async function fetchAllReleases() {
    // 使用浏览器 HTTP 缓存与条件请求，避免每次访问都强制重新下载。
    const response = await fetch(RELEASE_DATA_URL);

    if (!response.ok) {
        throw new Error(`读取 data/releases.json 失败：HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error("data/releases.json 格式错误：根节点必须是 JSON 数组。");
    }

    return data;
}

/* =====================================================
   LocalStorage 缓存
===================================================== */

function getCache() {

    try {

        const raw = localStorage.getItem(CACHE_KEY);

        if (!raw) return null;

        const cache = JSON.parse(raw);

        if (!Array.isArray(cache.data)) return null;

        return cache;

    } catch {
        return null;
    }
}

function saveCache(data) {

    try {

        localStorage.setItem(CACHE_KEY, JSON.stringify({
            timestamp: Date.now(),
            data
        }));

    } catch (error) {
        console.warn("缓存写入失败：", error);
    }
}

/* =====================================================
   安全处理链接
===================================================== */

function safeUrl(value) {

    try {

        const url = new URL(value);

        if (
            url.protocol === "https:" ||
            url.protocol === "http:"
        ) {
            return url.href;
        }

    } catch { }

    return null;
}

/* =====================================================
   安全创建 DOM 元素
===================================================== */

function createElement(tag, className, content) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== undefined && content !== null) {
        element.textContent = String(content);
    }

    return element;
}

function createIcon(name) {

    const icon = document.createElement("i");

    icon.setAttribute("data-lucide", name);

    return icon;
}

/* =====================================================
   创建 Release 卡片
===================================================== */

function createReleaseCard(item) {

    const card = createElement("article", "tool-card");

    card.dataset.category = item.category;
    card.dataset.key = item.key;
    if (item.isResource) card.classList.add("resource-card");

    card.dataset.search = [
        item.product,
        item.title,
        item.description,
        item.version,
        item.technology,
        item.platform,
        item.category,
        item.notes
    ].join(" ").toLowerCase();

    /* 顶部 */

    const top = createElement("div", "tool-top");

    top.appendChild(
        createElement("div", "tool-icon", item.icon)
    );

    const status = createElement(
        "span",
        item.prerelease ? "status status-pre" : "status"
    );

    status.appendChild(
        createIcon(item.prerelease ? "flask-conical" : "check-circle")
    );

    status.appendChild(
        document.createTextNode(
            item.prerelease ? "预发布版本" : "已发布"
        )
    );

    // 7 天内有发布
    if (Date.now() - new Date(item.latestDate) < 7 * 24 * 60 * 60 * 1000) {
        top.appendChild(createElement("span", "new-badge", "新发布"));
    }

    top.appendChild(status);

    card.appendChild(top);

    /* 名称 */

    card.appendChild(
        createElement("h3", "", item.title)
    );

    const version = createElement("div", "version");

    version.appendChild(createIcon("tag"));
    version.appendChild(
        document.createTextNode(VersionConvert(item))
    );

    card.appendChild(version);

    /* 描述 */

    card.appendChild(
        createElement("p", "", item.description)
    );

    /* 标签 */

    const meta = createElement("div", "tool-meta");

    if (item.technology) {

        item.technology.split(",").forEach(value => {

            meta.appendChild(
                createElement("span", "", value.trim())
            );
        });
    }

    if (item.platform) {

        item.platform.split(",").forEach(value => {

            meta.appendChild(
                createElement("span", "", value.trim())
            );
        });
    }

    meta.appendChild(
        createElement("span", "", CATEGORY_NAMES[item.category])
    );

    card.appendChild(meta);

    /* 下载文件 */

    appendDownloads(card, item);

    /* 历史版本 */

    if (item.history && item.history.length) {
        const box = createElement("details", "release-notes");
        box.appendChild(createElement("summary", "", `历史版本（${item.history.length}）`));
        item.history.forEach(old => {
            const row = createElement("div", "history-item");
            const link = createElement("a", "", `${old.version} · ${new Date(old.date).toLocaleDateString("zh-CN")}${old.prerelease ? " · 预发布" : ""}`);
            link.href = safeUrl(old.url) || REPO_URL;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            row.appendChild(link);
            appendDownloads(row, old);
            box.appendChild(row);
        });
        card.appendChild(box);
    }

    /* 更新日志 */

    if (item.notes) {

        const details = createElement("details", "release-notes");

        const summary = createElement("summary");

        summary.appendChild(createIcon("file-text"));

        summary.appendChild(
            document.createTextNode("详细描述 不过一般我懒得写👇")
        );

        details.appendChild(summary);

        details.appendChild(
            createElement("pre", "", item.notes)
        );

        card.appendChild(details);
    }

    /* 底部 */

    /* 软件图片：没有图片或加载失败时显示默认图 */
    const DEFAULT_IMAGE = "./assets/no-image.svg";

    const cover = createElement("a", "tool-cover");
    const img = document.createElement("img");
    const hasImage = /^(https:\/\/|\.\/)/.test(item.image || "");

    img.src = hasImage ? item.image : DEFAULT_IMAGE;
    img.alt = hasImage ? `${item.title} 截图` : "作者比较懒，忘了加图了😁";
    img.loading = "lazy";
    img.onerror = () => {
        img.onerror = null;
        img.src = DEFAULT_IMAGE;
    };

    cover.appendChild(img);
    card.appendChild(cover);

    const bottom = createElement("div", "tool-bottom");

    const date = item.date
        ? new Date(item.date).toLocaleDateString("zh-CN")
        : "未知时间";

    const dateElement = createElement("span", "tool-date");

    dateElement.appendChild(createIcon("calendar-days"));

    dateElement.appendChild(
        document.createTextNode(date)
    );

    bottom.appendChild(dateElement);

    const links = createElement("div", "tool-links");

    const releaseLink = safeUrl(item.url);

    if (releaseLink) {

        const releaseA = createElement("a", "");

        releaseA.href = releaseLink;
        releaseA.target = "_blank";
        releaseA.rel = "noopener noreferrer";

        releaseA.appendChild(createIcon("github"));

        releaseA.appendChild(
            document.createTextNode("Release")
        );

        links.appendChild(releaseA);
    }

    const website = safeUrl(item.website);

    if (website) {

        const websiteA = createElement("a", "");

        websiteA.href = website;
        websiteA.target = "_blank";
        websiteA.rel = "noopener noreferrer";

        websiteA.appendChild(createIcon("globe"));

        websiteA.appendChild(
            document.createTextNode("项目主页")
        );

        links.appendChild(websiteA);
    }

    // const share = createElement("button", "share-btn", "复制链接");
    // share.type = "button";
    // share.addEventListener("click", async () => {
    //     const url = new URL(location.pathname, location.origin);
    //     url.searchParams.set("tool", item.key);
    //     url.hash = "tools";
    //     try {
    //         await navigator.clipboard.writeText(url.href);
    //         share.textContent = "已复制";
    //     } catch {
    //         share.textContent = "复制失败";
    //     }
    // });
    // links.appendChild(share);

    bottom.appendChild(links);

    card.appendChild(bottom);

    return card;
}

/* =====================================================
   下载区：主按钮、文件大小、SHA256
===================================================== */

function formatSize(bytes) {
    if (!bytes) return "";
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// 按访客系统挑一个最合适的附件
function scoreAsset(asset) {
    const name = asset.name.toLowerCase();
    const ua = navigator.userAgent;
    let score = 0;
    if (/\.(sha256|md5|txt|sig|asc|pdb)$/.test(name)) score -= 100;
    if (/Windows/.test(ua) && /\.(exe|msi)$/.test(name)) score += 10;
    if (/Android/.test(ua) && name.endsWith(".apk")) score += 10;
    if (/Macintosh/.test(ua) && /\.(dmg|pkg)$/.test(name)) score += 10;
    if (/x64|amd64|win64/.test(name)) score += 3;
    if (/arm64/.test(name)) score += /arm64|aarch64/i.test(ua) ? 5 : -3;
    return score;
}

function createAssetRow(asset, primary) {
    const row = createElement("div", "asset-row");
    const link = createElement("a", primary ? "asset-link asset-primary" : "asset-link");
    link.href = safeUrl(asset.browser_download_url);
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const name = createElement("span", "asset-name");
    name.appendChild(createIcon("download"));
    name.appendChild(createElement("span", "", primary ? `下载 ${asset.name}` : asset.name));
    link.appendChild(name);
    link.appendChild(createElement("span", "asset-count",
        [formatSize(asset.size), `${(asset.download_count || 0).toLocaleString()} 次`].filter(Boolean).join(" · ")));
    row.appendChild(link);

    // const hash = /^sha256:([0-9a-f]{64})$/i.exec(asset.digest || "")?.[1];
    // if (hash) {
    //     const copy = createElement("button", "hash-btn", `SHA256 ${hash.slice(0, 12)}… 复制`);
    //     copy.type = "button";
    //     copy.title = hash;
    //     copy.addEventListener("click", async () => {
    //         try {
    //             await navigator.clipboard.writeText(hash);
    //             copy.textContent = "已复制完整 SHA256";
    //         } catch {
    //             copy.textContent = hash; // 复制失败时直接显示，方便手动选择
    //         }
    //     });
    //     row.appendChild(copy);
    // }
    return row;
}

function appendDownloads(parent, item) {
    const assets = item.assets.filter(asset => safeUrl(asset.browser_download_url));
    if (!assets.length) return;

    const list = createElement("div", "asset-list");

    // 破解类条目不做主按钮和校验值推荐，只保留原来的普通链接
    if (/破解|crack|navicat/i.test(`${item.title} ${item.product}`)) {
        assets.forEach(asset => list.appendChild(createAssetRow({ ...asset, digest: "" }, false)));
        parent.appendChild(list);
        return;
    }

    const [main, ...rest] = [...assets].sort((a, b) => scoreAsset(b) - scoreAsset(a));
    list.appendChild(createAssetRow(main, true));
    if (rest.length) {
        const more = createElement("details", "more-assets");
        more.appendChild(createElement("summary", "", `其他文件（${rest.length}）`));
        rest.forEach(asset => more.appendChild(createAssetRow(asset, false)));
        list.appendChild(more);
    }
    parent.appendChild(list);
}

// 同一软件的多个版本合并；主卡片优先显示最新正式版
function groupReleases(items) {
    const groups = new Map();
    items.forEach(item => {
        const key = String(item.product)
            .replace(/[\s_-]*v-?\d+(\.\d+)*(版本)?$/i, "")
            .trim().toLowerCase() || String(item.id);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
    });
    return [...groups.entries()].map(([key, versions]) => {
        const main = versions.find(v => !v.prerelease) || versions[0];
        return {
            ...main, key,
            image: main.image || (versions.find(v => v.image) || {}).image || "",
            history: versions.filter(v => v !== main),
            // 可在 JORENOE_META 里用 type: software / resource 手动指定
            isResource: main.type === "resource" ||
                (main.type !== "software" && versions.every(v => !v.assets.length)),
            totalDownloads: versions.reduce((sum, v) => sum + v.downloadCount, 0),
            latestDate: versions[0].date
        };
    });
}

/* =====================================================
   搜索与分类
===================================================== */

function getFilteredTools() {
    const keyword = searchInput.value.trim().toLowerCase();
    return groupReleases(allReleases).filter(item => {
        const categoryMatch = currentCategory === "resource"
            ? item.isResource
            : currentCategory === "all"
                ? (keyword !== "" || !item.isResource) // 搜索时连资源一起找
                : !item.isResource && item.category === currentCategory;
        // 历史版本的内容也能搜到
        const searchMatch = [item, ...item.history].map(v => [
            v.product, v.title, v.description, v.version,
            v.technology, v.platform, v.notes
        ].join(" ")).join(" ").toLowerCase().includes(keyword);
        return categoryMatch && searchMatch;
    });
}

function renderToolPagination(totalPages, totalItems) {
    toolPagination.replaceChildren();
    if (totalItems === 0 || totalPages <= 1) return;

    const addButton = (label, page, disabled = false, active = false) => {
        const button = createElement("button", active ? "tool-page-btn active" : "tool-page-btn", label);
        button.type = "button";
        button.disabled = disabled;
        button.setAttribute("aria-label", label === "上一页" || label === "下一页" ? label : `第 ${page} 页`);
        if (active) button.setAttribute("aria-current", "page");
        button.addEventListener("click", () => {
            currentToolPage = page;
            renderCards(getFilteredTools());
            document.getElementById("tools").scrollIntoView({ behavior: "smooth", block: "start" });
        });
        toolPagination.appendChild(button);
    };

    addButton("上一页", currentToolPage - 1, currentToolPage === 1);
    const pages = new Set([1, totalPages, currentToolPage - 1, currentToolPage, currentToolPage + 1]);
    const ordered = [...pages].filter(page => page >= 1 && page <= totalPages).sort((a, b) => a - b);
    let previous = 0;
    ordered.forEach(page => {
        if (previous && page - previous > 1) toolPagination.appendChild(createElement("span", "tool-page-info", "…"));
        addButton(String(page), page, false, page === currentToolPage);
        previous = page;
    });
    addButton("下一页", currentToolPage + 1, currentToolPage === totalPages);
    toolPagination.appendChild(createElement("span", "tool-page-info", `${currentToolPage} / ${totalPages} 页 · 共 ${totalItems} 个工具`));
}

function clearToolParam() {
    const url = new URL(location.href);
    url.searchParams.delete("tool");
    history.replaceState(history.state, "", url);
}

// 把搜索词和分类写进网址，方便分享
function syncFilterUrl() {
    const url = new URL(location.href);
    const q = searchInput.value.trim();
    q ? url.searchParams.set("q", q) : url.searchParams.delete("q");
    currentCategory === "all" ? url.searchParams.delete("c") : url.searchParams.set("c", currentCategory);
    history.replaceState(history.state, "", url);
}

function filterTools() {
    currentToolPage = 1;
    syncFilterUrl();
    renderCards(getFilteredTools());
}

function renderCards(items) {
    toolGrid.replaceChildren();
    toolPagination.replaceChildren();

    if (items.length === 0) {
        const empty = createElement("div", "empty");
        empty.appendChild(createIcon("search-x"));
        empty.appendChild(document.createTextNode("没有找到相关工具，请尝试其他关键词。"));
        toolGrid.appendChild(empty);
        refreshIcons();
        return;
    }

    const totalPages = Math.max(1, Math.ceil(items.length / TOOL_PAGE_SIZE));
    if (currentToolPage > totalPages) currentToolPage = totalPages;
    const start = (currentToolPage - 1) * TOOL_PAGE_SIZE;
    const visibleItems = items.slice(start, start + TOOL_PAGE_SIZE);
    const fragment = document.createDocumentFragment();
    visibleItems.forEach(item => fragment.appendChild(createReleaseCard(item)));
    toolGrid.appendChild(fragment);
    renderToolPagination(totalPages, items.length);
    refreshIcons();
}

/* =====================================================
   定位单个工具 + 热门下载
===================================================== */

function showTool(key) {
    const target = groupReleases(allReleases).find(item => item.key === key);
    if (!target) return;
    currentCategory = target.isResource ? "resource" : "all";
    searchInput.value = "";
    searchClear.style.display = "none";
    document.querySelectorAll(".category").forEach(item =>
        item.classList.toggle("active", item.dataset.category === currentCategory));
    const index = getFilteredTools().findIndex(item => item.key === key);
    currentToolPage = Math.floor(index / TOOL_PAGE_SIZE) + 1;
    renderCards(getFilteredTools());
    const card = [...toolGrid.children].find(el => el.dataset.key === key);
    card.classList.add("highlight");
    card.scrollIntoView({ block: "center" });
}

function renderHotList() {
    const hot = groupReleases(allReleases)
        .filter(item => item.totalDownloads > 0 && !/破解|crack|navicat/i.test(`${item.title} ${item.product}`))
        .sort((a, b) => b.totalDownloads - a.totalDownloads)
        .slice(0, 5);
    const box = document.getElementById("hotList");
    box.hidden = !hot.length;
    box.replaceChildren(createElement("strong", "", "热门下载"));
    const list = createElement("ol");
    hot.forEach(item => {
        const li = createElement("li");
        const button = createElement("button", "", `${item.title}（${item.totalDownloads.toLocaleString()} 次）`);
        button.type = "button";
        button.addEventListener("click", () => showTool(item.key));
        li.appendChild(button);
        list.appendChild(li);
    });
    box.appendChild(list);
}

/* =====================================================
   更新统计
===================================================== */

function updateStats() {

    const products = new Set(
        allReleases.map(item => item.product)
    );

    const downloads = allReleases.reduce(
        (sum, item) => sum + item.downloadCount,
        0
    );

    document.getElementById("toolCount").textContent =
        allReleases.length.toLocaleString();

    document.getElementById("productCount").textContent =
        products.size.toLocaleString();

    document.getElementById("downloadCount").textContent =
        downloads.toLocaleString();

    // 首屏显示最近一次发布
    const latest = allReleases[0];
    const link = document.getElementById("latestRelease");
    const url = latest && safeUrl(latest.url);
    link.hidden = !url;
    if (url) {
        link.href = url;
        const when = latest.date ? new Date(latest.date).toLocaleDateString("zh-CN") : "";
        link.textContent = `最近发布：${latest.title} ${VersionConvert(latest)} ${when}`;
    }
}

function VersionConvert(d) {
    const label = d.draft ? "草稿" : d.prerelease ? "预发布" : "正式版";
    return `${SplitVersion(d)}（${label}）`;
}

function SplitVersion(d) {
    const version = String(d.version ?? "");
    const match = version.match(/v\d+(\.\d+)*|\d+(\.\d+)+/i);
    return match ? match[0] : version;
}

/* =====================================================
   更新页面数据
===================================================== */

function setReleases(rawData) {

    allReleases = rawData
        .filter(release => !release.draft)
        .map(parseRelease)
        .sort((a, b) =>
            new Date(b.date || 0) - new Date(a.date || 0)
        );

    updateStats();
    renderHotList();
    filterTools();

    const shared = new URLSearchParams(location.search).get("tool");
    if (shared) showTool(shared);

}

/* =====================================================
   主加载流程
===================================================== */

async function loadReleases(forceRefresh = false) {

    const cached = getCache();

    if (
        !forceRefresh &&
        cached &&
        Date.now() - cached.timestamp < CACHE_DURATION
    ) {

        setReleases(cached.data);

        refreshInfo.textContent =
            "已显示缓存数据 · " +
            new Date(cached.timestamp).toLocaleTimeString("zh-CN");

    } else if (!allReleases.length) {

        toolGrid.replaceChildren(
            createElement("div", "loading", "正在读取本地数据...")
        );
    }

    refreshInfo.replaceChildren();

    refreshInfo.appendChild(createIcon("loader-circle"));

    refreshInfo.appendChild(
        document.createTextNode(
            cached
                ? "正在检查数据更新..."
                : "正在读取 Release 数据..."
        )
    );

    refreshIcons();

    try {

        const data = await fetchAllReleases();

        saveCache(data);

        setReleases(data);

        refreshInfo.textContent =
            `数据加载成功 · 共获取 ${allReleases.length} 个版本 · ` +
            new Date().toLocaleTimeString("zh-CN");

    } catch (error) {

        console.error("Release 数据加载失败：", error);

        if (allReleases.length > 0) {

            refreshInfo.textContent =
                "数据读取失败，当前显示缓存数据。";

        } else {

            toolGrid.replaceChildren(
                createElement("div", "error", error.message)
            );

            refreshInfo.textContent = "数据同步失败。";
        }
    }
}

/* =====================================================
   事件绑定
===================================================== */

document.querySelectorAll(".category").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".category").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        currentCategory = button.dataset.category;
        clearToolParam();

        filterTools();
    });
});

//searchInput.addEventListener("input", filterTools);

const searchClear = document.getElementById("searchClear");

searchInput.addEventListener("input", () => {
    clearToolParam();
    searchClear.style.display =
        searchInput.value.trim() ? "flex" : "none";

    filterTools();
});

searchClear.addEventListener("click", () => {
    searchInput.value = "";
    searchClear.style.display = "none";
    filterTools();
    searchInput.focus();
});

document.getElementById("refreshBtn")
    .addEventListener("click", () => loadReleases(true));

// 从网址恢复筛选条件
const params = new URLSearchParams(location.search);
searchInput.value = params.get("q") || "";
searchClear.style.display = searchInput.value ? "flex" : "none";
if (CATEGORY_NAMES[params.get("c")] || params.get("c") === "resource") {
    currentCategory = params.get("c");
    document.querySelectorAll(".category").forEach(item =>
        item.classList.toggle("active", item.dataset.category === currentCategory));
}

// 手机菜单
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
function setMenu(open) {
    navLinks.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
}
menuBtn.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
navLinks.addEventListener("click", event => event.target.closest("a") && setMenu(false));
document.addEventListener("keydown", event => event.key === "Escape" && setMenu(false));

/* =====================================================
   启动
===================================================== */

// 图标与数据加载统一放到 DOMContentLoaded：确保 defer 脚本和扩展钩子已执行。

// /* ===============================
//     返回顶部功能
//     ================================ */

// const backToTop = document.getElementById("backToTop");

// // 监听滚动
// window.addEventListener("scroll", () => {

//     if (window.scrollY > 400) {
//         backToTop.classList.add("show");
//     } else {
//         backToTop.classList.remove("show");
//     }

// }, {passive: true});

// // 点击返回顶部
// backToTop.addEventListener("click", () => {

//     window.scrollTo({
//         top: 0,
//         behavior: "smooth"
//     });

// });


/* =====================================================
   最新动态 - GitHub Issues 内容中心
   支持 Markdown / HTML、安全过滤、搜索和分页
===================================================== */

const ISSUE_OWNER = "JoraNoe";
const ISSUE_REPO = "JorenoeTools.io";
// 本地静态数据源
const ISSUE_DATA_URL = "./data/issues.json";
const ISSUE_REPO_URL = `https://github.com/${ISSUE_OWNER}/${ISSUE_REPO}`;
const ISSUE_CACHE_KEY = `jorenoe_issues_${ISSUE_OWNER}_${ISSUE_REPO}`;
const ISSUE_CACHE_DURATION = 5 * 60 * 1000;
const ISSUE_PAGE_SIZE = 5;

const activityList = document.getElementById("activityList");
const activitySearch = document.getElementById("activitySearch");
const activitySearchClear = document.getElementById("activitySearchClear");
const activityPagination = document.getElementById("activityPagination");
const activityCount = document.getElementById("activityCount");
const activityRefresh = document.getElementById("activityRefresh");

let allIssues = [];
let currentIssuePage = 1;

function getIssueCache() {
    try {
        const value = JSON.parse(localStorage.getItem(ISSUE_CACHE_KEY) || "null");
        return value && Array.isArray(value.data) ? value : null;
    } catch {
        return null;
    }
}

function saveIssueCache(data) {
    try {
        localStorage.setItem(ISSUE_CACHE_KEY, JSON.stringify({
            timestamp: Date.now(),
            data
        }));
    } catch (error) {
        console.warn("GitHub Issues 缓存写入失败：", error);
    }
}

function formatIssueDate(value) {
    if (!value) return "未知时间";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "未知时间";
    return date.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function renderIssueBody(body) {
    const source = body || "这条动态暂时没有正文内容。";
    let rendered;

    if (window.marked && typeof window.marked.parse === "function") {
        rendered = window.marked.parse(source, {
            gfm: true,
            breaks: true
        });
    } else {
        const escaped = source.replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;", "'": "&#39;"
        }[char]));
        rendered = `<p>${escaped.replace(/\r?\n/g, "<br>")}</p>`;
    }

    if (window.DOMPurify) {
        return window.DOMPurify.sanitize(rendered, {
            USE_PROFILES: { html: true },
            ADD_ATTR: ["target", "rel"],
            FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form"],
            FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover"]
        });
    }

    // 没有安全过滤库时退回纯文本，绝不直接插入未经处理的 HTML。
    const fallback = document.createElement("div");
    fallback.textContent = source;
    return `<p>${fallback.innerHTML.replace(/\r?\n/g, "<br>")}</p>`;
}

async function fetchAllIssues() {
    // 使用浏览器 HTTP 缓存与条件请求，避免每次访问都强制重新下载。
    const response = await fetch(ISSUE_DATA_URL);

    if (!response.ok) {
        throw new Error(`读取 data/issues.json 失败：HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error("data/issues.json 格式错误：根节点必须是 JSON 数组。");
    }

    // 兼容 GitHub Issues 原始数据，排除 Pull Request 并按更新时间倒序。
    return data
        .filter(item => item && !item.pull_request)
        .sort((a, b) =>
            new Date(b.updated_at || b.created_at || 0) -
            new Date(a.updated_at || a.created_at || 0)
        );
}

/* =====================================================
   渲染 Issue 下的评论列表（只读展示，写评论跳转 GitHub）
===================================================== */

function sanitizeRenderedLinksAndImages(container) {
    container.querySelectorAll("a").forEach(link => {
        const safe = safeUrl(link.getAttribute("href"));
        if (!safe) {
            link.removeAttribute("href");
            return;
        }
        link.href = safe;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    });
    container.querySelectorAll("img").forEach(img => {
        const safe = safeUrl(img.getAttribute("src"));
        if (!safe) img.remove();
        else {
            img.src = safe;
            img.loading = "lazy";
            img.referrerPolicy = "no-referrer";
        }
    });
}

function createCommentItem(comment) {
    const item = createElement("div", "activity-comment");

    const header = createElement("div", "activity-comment-header");

    const avatarSrc = safeUrl(comment.user?.avatar_url);
    if (avatarSrc) {
        const avatar = document.createElement("img");
        avatar.className = "activity-comment-avatar";
        avatar.loading = "lazy";
        avatar.referrerPolicy = "no-referrer";
        avatar.alt = comment.user?.login || "GitHub";
        avatar.src = avatarSrc;
        header.appendChild(avatar);
    } else {
        const avatarFallback = createElement("div", "activity-comment-avatar activity-comment-avatar-fallback");
        avatarFallback.appendChild(createIcon("user-round"));
        header.appendChild(avatarFallback);
    }

    const who = createElement("div", "activity-comment-who");

    const authorHref = safeUrl(comment.user?.html_url);
    const author = authorHref ? document.createElement("a") : createElement("span");
    if (authorHref) {
        author.href = authorHref;
        author.target = "_blank";
        author.rel = "noopener noreferrer";
    }
    author.className = "activity-comment-author";
    author.textContent = comment.user?.login || "未知作者";
    who.appendChild(author);

    who.appendChild(createElement("span", "activity-comment-time", formatIssueDate(comment.created_at)));

    header.appendChild(who);
    item.appendChild(header);

    const body = createElement("div", "activity-comment-body activity-content-body");
    body.innerHTML = renderIssueBody(comment.body);
    sanitizeRenderedLinksAndImages(body);
    item.appendChild(body);

    return item;
}

function createCommentsBlock(commentsData) {
    const wrap = createElement("div", "activity-comments");

    const heading = createElement("div", "activity-comments-heading");
    heading.appendChild(createIcon("messages-square"));
    heading.appendChild(document.createTextNode(`${commentsData.length} 条评论`));
    wrap.appendChild(heading);

    const list = createElement("div", "activity-comments-list");
    commentsData.forEach(comment => list.appendChild(createCommentItem(comment)));
    wrap.appendChild(list);

    return wrap;
}

function createIssueCard(issue) {
    const entry = createElement("div", "activity-item");

    const date = createElement("div", "activity-date");
    date.textContent = formatIssueDate(issue.updated_at || issue.created_at);

    const track = createElement("div", "activity-track");
    track.appendChild(createElement("div", "activity-dot"));

    const content = createElement("article", "activity-content");

    const heading = createElement("div", "activity-issue-heading");
    const titleWrap = createElement("div", "activity-title-wrap");
    const title = createElement("div", "activity-title", issue.title || "未命名动态");
    title.appendChild(createElement("span", "activity-issue-number", `#${issue.number}`));
    titleWrap.appendChild(title);

    const state = createElement(
        "span",
        issue.state === "open" ? "activity-state" : "activity-state closed"
    );
    state.appendChild(createIcon(issue.state === "open" ? "circle-dot" : "check-circle-2"));
    state.appendChild(document.createTextNode(issue.state === "open" ? "进行中" : "已关闭"));

    heading.appendChild(titleWrap);
    heading.appendChild(state);
    content.appendChild(heading);

    const meta = createElement("div", "activity-issue-meta");

    const author = createElement("span");
    author.appendChild(createIcon("user-round"));
    author.appendChild(document.createTextNode(issue.user?.login || "未知作者"));
    meta.appendChild(author);

    const created = createElement("span");
    created.appendChild(createIcon("calendar-days"));
    created.appendChild(document.createTextNode(`发布于 ${formatIssueDate(issue.created_at)}`));
    meta.appendChild(created);

    if (issue.comments > 0) {
        const comments = createElement("span");
        comments.appendChild(createIcon("message-circle"));
        comments.appendChild(document.createTextNode(`${issue.comments} 条评论`));
        meta.appendChild(comments);
    }

    content.appendChild(meta);

    if (Array.isArray(issue.labels) && issue.labels.length) {
        const labels = createElement("div", "activity-labels");
        issue.labels.forEach(label => {
            const item = createElement("span", "activity-label", label.name);
            if (label.color) {
                item.style.borderColor = `#${label.color}88`;
            }
            labels.appendChild(item);
        });
        content.appendChild(labels);
    }

    const body = createElement("div", "activity-content-body");
    body.innerHTML = renderIssueBody(issue.body);
    body.querySelectorAll("a").forEach(link => {
        const safe = safeUrl(link.getAttribute("href"));
        if (!safe) {
            link.removeAttribute("href");
            return;
        }
        link.href = safe;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    });
    body.querySelectorAll("img").forEach(img => {
        const safe = safeUrl(img.getAttribute("src"));
        if (!safe) img.remove();
        else {
            img.src = safe;
            img.loading = "lazy";
            img.referrerPolicy = "no-referrer";
        }
    });
    content.appendChild(body);

    if (Array.isArray(issue.comments_data) && issue.comments_data.length) {
        content.appendChild(createCommentsBlock(issue.comments_data));
    }

    const footer = createElement("div", "activity-issue-footer");
    const link = createElement("a");
    link.href = safeUrl(issue.html_url) || `${ISSUE_REPO_URL}/issues/${issue.number}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.appendChild(createIcon("github"));
    link.appendChild(document.createTextNode("查看 / 参与讨论"));
    footer.appendChild(link);
    content.appendChild(footer);

    entry.appendChild(date);
    entry.appendChild(track);
    entry.appendChild(content);
    return entry;
}

function getFilteredIssues() {
    const keyword = (activitySearch?.value || "").trim().toLowerCase();
    if (!keyword) return allIssues;

    return allIssues.filter(issue => {
        const labels = (issue.labels || []).map(label => label.name).join(" ");
        return [
            issue.title,
            issue.body,
            issue.user?.login,
            labels,
            issue.state,
            issue.number
        ].join(" ").toLowerCase().includes(keyword);
    });
}

function renderIssuePagination(totalPages) {
    activityPagination.replaceChildren();
    if (totalPages <= 1) return;

    const addButton = (label, page, disabled = false, active = false) => {
        const button = createElement("button", active ? "activity-page-btn active" : "activity-page-btn", label);
        button.type = "button";
        button.disabled = disabled;
        button.addEventListener("click", () => {
            currentIssuePage = page;
            renderIssues();
            document.getElementById("activity").scrollIntoView({ behavior: "smooth", block: "start" });
        });
        activityPagination.appendChild(button);
    };

    addButton("上一页", currentIssuePage - 1, currentIssuePage === 1);

    const pages = new Set([1, totalPages, currentIssuePage - 1, currentIssuePage, currentIssuePage + 1]);
    const ordered = [...pages].filter(page => page >= 1 && page <= totalPages).sort((a, b) => a - b);
    let previous = 0;

    ordered.forEach(page => {
        if (previous && page - previous > 1) {
            activityPagination.appendChild(createElement("span", "activity-page-info", "…"));
        }
        addButton(String(page), page, false, page === currentIssuePage);
        previous = page;
    });

    addButton("下一页", currentIssuePage + 1, currentIssuePage === totalPages);

    activityPagination.appendChild(
        createElement("span", "activity-page-info", `${currentIssuePage} / ${totalPages} 页`)
    );
}

function renderIssues() {
    const filtered = getFilteredIssues();
    const totalPages = Math.max(1, Math.ceil(filtered.length / ISSUE_PAGE_SIZE));

    if (currentIssuePage > totalPages) currentIssuePage = totalPages;

    activityCount.textContent = `共 ${filtered.length} 条动态`;
    activityList.replaceChildren();

    if (!filtered.length) {
        const empty = createElement("div", "activity-empty");
        empty.appendChild(createIcon("search-x"));
        empty.appendChild(document.createTextNode(
            allIssues.length ? "没有找到匹配的动态，换个关键词试试。" : "暂时还没有发布动态。"
        ));
        activityList.appendChild(empty);
        activityPagination.replaceChildren();
        refreshIcons();
        return;
    }

    const start = (currentIssuePage - 1) * ISSUE_PAGE_SIZE;
    const fragment = document.createDocumentFragment();
    filtered.slice(start, start + ISSUE_PAGE_SIZE).forEach(issue => {
        fragment.appendChild(createIssueCard(issue));
    });
    activityList.appendChild(fragment);
    renderIssuePagination(totalPages);
    refreshIcons();
}

async function loadIssues(forceRefresh = false) {
    const cached = getIssueCache();

    if (!forceRefresh && cached && Date.now() - cached.timestamp < ISSUE_CACHE_DURATION) {
        allIssues = cached.data;
        renderIssues();
        activityCount.textContent = `共 ${allIssues.length} 条动态 · 缓存`;
    }

    activityRefresh.disabled = true;
    activityRefresh.replaceChildren(createIcon("loader-circle"));
    activityRefresh.appendChild(document.createTextNode("正在同步"));

    if (!allIssues.length) {
        activityList.replaceChildren(
            createElement("div", "activity-loading", "正在读取本地动态数据...")
        );
    }

    try {
        const data = await fetchAllIssues();
        allIssues = data;
        currentIssuePage = 1;
        saveIssueCache(data);
        renderIssues();
        activityCount.textContent = `共 ${allIssues.length} 条动态 · 已同步`;
    } catch (error) {
        console.error("Issues 数据加载失败：", error);
        if (!allIssues.length) {
            activityList.replaceChildren(
                createElement("div", "activity-empty", error.message)
            );
        } else {
            activityCount.textContent = `同步失败 · 当前显示 ${allIssues.length} 条缓存`;
        }
    } finally {
        activityRefresh.disabled = false;
        activityRefresh.replaceChildren(createIcon("refresh-cw"));
        activityRefresh.appendChild(document.createTextNode("刷新动态"));
        refreshIcons();
    }
}

if (activitySearch) {
    activitySearch.addEventListener("input", () => {
        currentIssuePage = 1;
        activitySearchClear.style.display = activitySearch.value.trim() ? "block" : "none";
        renderIssues();
    });
}

if (activitySearchClear) {
    activitySearchClear.addEventListener("click", () => {
        activitySearch.value = "";
        activitySearchClear.style.display = "none";
        currentIssuePage = 1;
        renderIssues();
        activitySearch.focus();
    });
}

if (activityRefresh) {
    activityRefresh.addEventListener("click", () => loadIssues(true));
}


const navbar = document.getElementById("navbar");

// ==========================================
// 4. 回到顶部 + 滚动进度
// ==========================================

const backTop = document.getElementById("backTop");
const progressCircle = document.getElementById("progressCircle");
const circumference = 2 * Math.PI * 26;

progressCircle.style.strokeDasharray = circumference;
progressCircle.style.strokeDashoffset = circumference;

function handleScroll() {
    const scrollTop = window.scrollY;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollHeight > 0 ? scrollTop / scrollHeight : 0;

    navbar.classList.toggle("scrolled", scrollTop > 30);
    backTop.classList.toggle("show", scrollTop > 350);

    progressCircle.style.strokeDashoffset =
        circumference * (1 - progress);
}

window.addEventListener("scroll", handleScroll, { passive: true });

backTop.addEventListener("click", () => {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

// ==========================================
// 5. 滚动渐入动画
// ==========================================

const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.12
});

document.querySelectorAll(".reveal").forEach(element => {
    revealObserver.observe(element);
});

handleScroll();

// 首屏先完成 HTML/CSS 绘制，再初始化图标并并行加载数据。
document.addEventListener("DOMContentLoaded", () => {
    if (typeof refreshIcons === "function") refreshIcons();
    if (typeof loadReleases === "function") loadReleases();
    if (typeof loadIssues === "function") loadIssues();
}, { once: true });