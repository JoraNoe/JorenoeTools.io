/* Jorenoe Tools — enhance.js : 亮/暗模式 · 中英文切换 · 动效增强 */
(() => {
  const R = document.documentElement;
  const get = k => { try { return localStorage.getItem(k) } catch { return null } };
  const put = (k, v) => { try { localStorage.setItem(k, v) } catch { } };
  let theme = get('jt-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  let lang = get('jt-lang') || ((navigator.language || '').startsWith('zh') ? 'zh' : 'en');
  R.dataset.theme = theme; R.classList.add('js'); R.lang = lang === 'zh' ? 'zh-CN' : 'en';

  /* ---------- 词典（中文 → English） ---------- */
  const NAV = [['最新动态', 'Updates'], ['留言反馈', 'Guestbook'], ['关于作者', 'About'], ['注意事项', 'Notice']];
  const P = [
    ['工具集合', 'Tools'], ['首页', 'Home'],
    ['欢迎来到 Jorenoe Tools。', 'Welcome to Jorenoe Tools.'],
    ['这里汇集了个人开发的实用软件、技术工具和有趣的项目。', 'A collection of handy software, dev tools and fun projects I built.'],
    ['持续探索，持续创造，让技术真正服务于生活。', 'Keep exploring, keep creating — tech that truly serves life.'],
    ['探索我的工具', 'Explore My Tools'], ['访问docs文档', 'Docs'], ['访问 GitHub', 'Visit GitHub'], ['个人 NuGet 包', 'NuGet Packages'], ['联系我', 'Contact'], ['个人网站', 'Website'],
    ['发布版本', 'Releases'], ['软件项目', 'Projects'], ['累计下载', 'Downloads'], ['累计访问', 'Total Views'], ['累计访客', 'Visitors'], ['加载中...', 'Loading...'], ['暂不可用', 'N/A'],
    ['我的工具集合', 'My Toolkit'], ['实用工具与个人作品', 'Utilities & personal works'], ['刷新数据', 'Refresh'],
    ['全部工具', 'All'], ['个人项目', 'Personal'], ['开发工具', 'Dev Tools'], ['实用工具', 'Utilities'], ['其他', 'Other'],
    ['搜索工具名称、版本、技术...', 'Search tools, versions, tech...'], ['搜索标题、正文、标签...', 'Search title, body, labels...'], ['清空搜索', 'Clear'],
    ['正在连接 GitHub...', 'Connecting to GitHub...'], ['正在获取 GitHub Release 数据...', 'Fetching release data...'], ['正在读取本地数据...', 'Reading local data...'],
    ['正在检查数据更新...', 'Checking for updates...'], ['正在读取 Release 数据...', 'Reading release data...'], ['数据读取失败，当前显示缓存数据。', 'Load failed — showing cached data.'], ['数据同步失败。', 'Sync failed.'],
    ['已显示缓存数据', 'Showing cached data'], ['没有找到相关工具，请尝试其他关键词。', 'No tools found. Try other keywords.'],
    ['预发布版本', 'Pre-release'], ['已发布', 'Released'], ['查看更新日志', 'Release notes'], ['项目主页', 'Project page'], ['未知时间', 'Unknown date'], ['暂无软件介绍。', 'No description yet.'],
    ['上一页', 'Prev'], ['下一页', 'Next'],
    ['最新动态', 'Latest Updates'], ['项目更新与开发记录', 'Project updates & dev log'], ['内容来自 GitHub Issues', 'Synced from GitHub Issues'], ['正在同步内容...', 'Syncing...'], ['正在同步', 'Syncing'],
    ['刷新动态', 'Refresh'], ['正在加载 GitHub Issues...', 'Loading GitHub Issues...'], ['正在读取本地动态数据...', 'Reading local data...'], ['进行中', 'Open'], ['已关闭', 'Closed'], ['未知作者', 'Unknown'], ['未命名动态', 'Untitled'],
    ['查看 / 参与讨论', 'View / Discuss'], ['在 GitHub 发布新动态', 'Post an update on GitHub'], ['没有找到匹配的动态，换个关键词试试。', 'No matches. Try another keyword.'], ['暂时还没有发布动态。', 'No updates yet.'],
    ['已同步', 'synced'], ['缓存', 'cached'],
    ['关于作者', 'About the Author'], ['一名热爱技术的独立开发者。', 'An independent developer passionate about technology.'],
    ['专注于 .NET、C#、ASP.NET Core 及 Windows 桌面应用开发。', 'Focused on .NET, C#, ASP.NET Core and Windows desktop apps.'],
    ['热衷于 .NET / C# 技术生态', 'Into the .NET / C# ecosystem'], ['专注于 ASP.NET Core、后端开发与系统架构', 'ASP.NET Core, backend & architecture'],
    ['喜欢 Windows 桌面应用及系统工具开发', 'Windows desktop apps & system tools'], ['喜欢开发实用工具，对就是喜欢 乱整', 'Love building handy tools — yes, I just love tinkering'],
    ['崇尚简洁、实用、高效的开发理念', 'Simple, practical, efficient'], ['对新技术保持好奇，喜欢研究，也喜欢折腾', 'Curious about new tech, always researching & tinkering'],
    ['留言反馈', 'Feedback'], ['留言反馈 · 分享建议 · 交流技术', 'Feedback · Suggestions · Tech talk'],
    ['欢迎来到 Jorenoe Tools 留言板。', 'Welcome to the Jorenoe Tools guestbook.'], ['无论是工具使用反馈、功能建议，还是技术交流，', 'Tool feedback, feature ideas or tech chat —'],
    ['都欢迎留下你的想法。', 'all thoughts are welcome.'], ['请使用 GitHub 账号参与讨论。', 'Please join the discussion with your GitHub account.'],
    ['免责声明与使用警告', 'Disclaimer & Usage Warning'], ['下载前请仔细阅读', 'Please read before downloading'],
    ['本工具为个人日常常用工具，仅作分享交流，', 'These are my personal daily tools, shared for exchange only,'], ['非商业推广，也非强制推荐。', 'not commercial promotion nor a recommendation.'],
    ['01. 关于安全', '01. Security'], ['02. 关于使用', '02. Usage'], ['03. 关于责任', '03. Responsibility'], ['04. 关于承诺', '04. Promises'],
    ['害怕有毒的，可以不用。我无法为你的设备安全做任何担保，', "Afraid of malware? Don't use it. I can't guarantee your device's safety,"], ['信不过就请不要下载、不要安装。', "so if you don't trust it, don't download or install it."],
    ['不会用的，别用。本工具没有手把手教程，不提供一对一指导。', "Don't know how to use it? Then don't. No step-by-step tutorials or one-on-one help."], ['看不懂、不会操作，请直接放弃，不要勉强尝试。', "If it's confusing, just give up — don't force it."],
    ['没人强迫你下载。下载与否完全是你自己的选择，', 'Nobody forces you to download. It is entirely your own choice,'], ['用与不用也由你自己决定。', 'and so is whether you use it.'], ['本人不承担因使用本工具产生的任何后果。', 'I take no responsibility for any consequences of using these tools.'],
    ['个人分享，不承诺任何东西。', 'Personal sharing — no promises of any kind.'], ['不保证兼容性、不保证更新、不保证答疑，', 'No guarantee of compatibility, updates or support;'], ['纯粹是个人常用工具拿出来分享而已。', 'just my everyday tools, shared.'],
    ['下载即视为你已阅读并同意以上内容。', 'By downloading, you confirm you have read and agree to the above.'], ['信不过、不会用、不放心——', "Don't trust it, can't use it, not comfortable —"], ['请直接划走，不必下载，也不必多言。', 'just move on; no need to download or comment.'], ['感谢理解。', 'Thanks for understanding.'],
    ['回到顶部', 'Back to top'], ['最新', 'Newest'], ['下载最多', 'Most downloaded'], ['名称', 'Name'], ['切换主题', 'Toggle theme']
  ];
  const RX = [
    [/共 (\d+) 条动态/, '$1 updates'],
    [/(\d+) \/ (\d+) 页 · 共 (\d+) 个工具/, 'Page $1 / $2 · $3 tools'],
    [/(\d+) \/ (\d+) 页/, 'Page $1 / $2'],
    [/([\d,]+) 次下载/, '$1 downloads'],
    [/(\d+) 条评论/, '$1 comments'],
    [/发布于 /, 'Posted '],
    [/数据加载成功 · 共获取 (\d+) 个版本/, 'Loaded · $1 releases'],
    [/同步失败 · 当前显示 (\d+) 条缓存/, 'Sync failed · showing $1 cached']
  ];
  const sortLen = a => a.slice().sort((x, y) => y[0].length - x[0].length);
  const PS = sortLen(P), NS = sortLen(NAV.concat(P));
  const CJK = /[\u4e00-\u9fff]/;
  const SKIP = 'script,style,pre,code,.activity-content-body,.tool-card p,.tool-card h3,.activity-title,.giscus';

  function tr(str, nav) {
    const m = str.match(/^(\s*)([\s\S]*?)(\s*)$/);
    let t = m[2].replace(/\s+/g, ' ');
    RX.forEach(([re, f]) => { t = t.replace(re, f) });
    (nav ? NS : PS).forEach(([z, e]) => { if (t.includes(z)) t = t.split(z).join(e) });
    return m[1] + t + m[3];
  }
  function textNode(n) {
    const el = n.parentElement; if (!el || el.closest(SKIP)) return;
    if (n.__en !== undefined && n.nodeValue !== n.__en) { n.__zh = undefined; n.__en = undefined }
    if (lang === 'en') {
      const o = n.__zh !== undefined ? n.__zh : n.nodeValue;
      if (!CJK.test(o)) return;
      const t = tr(o, !!el.closest('.nav-links'));
      if (t !== n.nodeValue) { n.__zh = o; n.__en = t; n.nodeValue = t }
    } else if (n.__zh !== undefined) { n.nodeValue = n.__zh; n.__zh = undefined; n.__en = undefined }
  }
  function attrs(el) {
    ['placeholder', 'aria-label', 'title'].forEach(a => {
      if (!el.hasAttribute || !el.hasAttribute(a)) return;
      const k = '__zh_' + a; const cur = el.getAttribute(a);
      if (lang === 'en') { const o = el[k] !== undefined ? el[k] : cur; if (CJK.test(o)) { el[k] = o; el.setAttribute(a, tr(o)) } }
      else if (el[k] !== undefined) { el.setAttribute(a, el[k]); el[k] = undefined }
    });
  }
  function walk(root) {
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) textNode(n);
    attrs(root); root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(attrs);
  }
  let busy = false;
  const mo = new MutationObserver(ms => {
    if (busy) return; busy = true;
    requestAnimationFrame(() => {
      ms.forEach(m => m.addedNodes.forEach(nd => { if (lang === 'en') walk(nd); if (nd.nodeType === 1) decorate(nd) }));
      busy = false;
    });
  });

  /* ---------- 主题 / 语言切换 ---------- */
  function giscus() {
    const f = document.querySelector('iframe.giscus-frame');
    if (f) f.contentWindow.postMessage({ giscus: { setConfig: { theme: theme === 'light' ? 'light' : 'dark_dimmed' } } }, 'https://giscus.app');
  }
  function paint() {
    const th = document.getElementById('jtTheme'), lg = document.getElementById('jtLang');
    if (th) { th.innerHTML = `<i data-lucide="${theme === 'light' ? 'moon' : 'sun'}"></i>`; window.lucide && lucide.createIcons() }
    if (lg) lg.textContent = lang === 'zh' ? 'EN' : '中';
    const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = theme === 'light' ? '#f3f6fc' : '#080b14';
  }
  function setTheme(t) { theme = t; R.dataset.theme = t; put('jt-theme', t); paint(); giscus() }
  function setLang(l) { lang = l; R.lang = l === 'zh' ? 'zh-CN' : 'en'; put('jt-lang', l); walk(document.body); paint() }
  window.addEventListener('message', e => { if (e.origin === 'https://giscus.app' && e.data && e.data.giscus) giscus() });

  /* ---------- 动效 ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target) }
  }), { threshold: .1 }) : null;
  function reveal(el) { if (el.classList.contains('reveal')) return; el.classList.add('reveal'); io ? io.observe(el) : el.classList.add('visible') }
  function decorate(root) {
    if (root.nodeType !== 1) return;
    const hit = root.matches && root.matches('.tool-card,.activity-item') ? [root] : [];
    root.querySelectorAll && root.querySelectorAll('.tool-card,.activity-item').forEach(x => hit.push(x));
    hit.forEach(reveal);
  }
  function countUp(el) {
    const txt = el.textContent.trim();
    if (el._run || el.dataset.done === txt || !/^[\d,]+$/.test(txt)) return;
    const end = +txt.replace(/,/g, ''); el.dataset.done = txt; el._run = true; const t0 = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - t0) / 1100), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = v.toLocaleString();
      if (p < 1) requestAnimationFrame(step); else { el.textContent = txt; el._run = false }
    })(t0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    /* 导航按钮 */
    const links = document.querySelector('.nav-links');
    if (links) {
      links.insertAdjacentHTML('beforeend', '<button class="jt-ctl" id="jtLang" type="button" title="中文 / English"></button><button class="jt-ctl" id="jtTheme" type="button" aria-label="切换主题" title="Dark / Light"></button>');
      document.getElementById('jtLang').onclick = () => setLang(lang === 'zh' ? 'en' : 'zh');
      document.getElementById('jtTheme').onclick = () => setTheme(theme === 'light' ? 'dark' : 'light');
    }
    /* 进度条 + 滚动高亮 */
    document.body.insertAdjacentHTML('afterbegin', '<div id="jtProg"></div>');
    const prog = document.getElementById('jtProg');
    const ids = ['home', 'tools', 'activity', 'about', 'guestbook', 'disclaimer'];
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      prog.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
      let cur = ids[0]; ids.forEach(i => { const s = document.getElementById(i); if (s && s.getBoundingClientRect().top < 140) cur = i });
      document.querySelectorAll('.nav-links a[href^="#"]').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    /* 首页标语 + 鼠标光晕 */
    const desc = document.querySelector('.hero-description');
    if (desc) desc.insertAdjacentHTML('beforebegin', '<div class="jt-tag"><span>Dream</span><i></i><span>Code</span><i></i><span>Trade</span><i></i><span>Future</span></div>');
    const hero = document.querySelector('.hero');
    if (hero) hero.addEventListener('mousemove', e => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--hx', e.clientX - r.left + 'px'); hero.style.setProperty('--hy', e.clientY - r.top + 'px') });
    /* 关于作者：简介拆成彩色标签 */
    const bio = document.querySelector('.about-info > p');
    if (bio) {
      const parts = bio.textContent.replace(/\s+/g, ' ').trim().split(/(?=\p{Extended_Pictographic})/u);
      const lead = parts.shift(), ul = document.createElement('ul'); ul.className = 'bio-list';
      parts.forEach(x => { const li = document.createElement('li'); const m = x.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u); li.innerHTML = '<span></span><b style="font-weight:500"></b>'; li.firstChild.textContent = m ? m[1] : ''; li.lastChild.textContent = m ? m[2].trim() : x; ul.appendChild(li) });
      const d = document.createElement('div'); d.className = 'bio-lead'; d.textContent = lead;
      bio.replaceWith(d, ul);
    }
    /* 排序 + "/" 快捷搜索 */
    const tb = document.querySelector('.toolbar'), sb = tb && tb.querySelector('.search-box');
    if (sb) {
      const wrap = document.createElement('div'); wrap.className = 'jt-right';
      const sel = document.createElement('select'); sel.className = 'jt-sort'; sel.setAttribute('aria-label', '排序');
      sel.innerHTML = '<option value="new">最新</option><option value="dl">下载最多</option><option value="name">名称</option>';
      tb.insertBefore(wrap, sb); wrap.append(sel, sb);
      const gf = window.getFilteredTools;
      if (typeof gf === 'function') {
        window.getFilteredTools = function () {
          const a = gf().slice();
          if (sel.value === 'dl') a.sort((x, y) => y.downloadCount - x.downloadCount);
          else if (sel.value === 'name') a.sort((x, y) => String(x.title).localeCompare(String(y.title)));
          return a;
        };
        sel.onchange = () => window.filterTools && window.filterTools();
      }
    }
    addEventListener('keydown', e => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { const i = document.getElementById('searchInput'); if (i) { e.preventDefault(); i.focus(); i.scrollIntoView({ block: 'center', behavior: 'smooth' }) } }
    });
    /* 卡片聚光灯 */
    document.addEventListener('mousemove', e => {
      const c = e.target.closest && e.target.closest('.tool-card'); if (!c) return;
      const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px');
    }, { passive: true });
    /* 滚动渐入 + 数字滚动 */
    document.querySelectorAll('.section-heading,.toolbar,.about-card,.guestbook-card,.disclaimer-content,.activity-toolbar,.stat').forEach(reveal);
    decorate(document.body);
    ['toolCount', 'productCount', 'downloadCount'].forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      new MutationObserver(() => countUp(el)).observe(el, { childList: true, characterData: true, subtree: true });
    });
    paint(); if (lang === 'en') walk(document.body);
    mo.observe(document.body, { childList: true, subtree: true });
    window.lucide && lucide.createIcons();
  });
})();