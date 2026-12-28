/* 下载校验 · 分享链接 · 终端彩蛋 · RSS 入口。放在主内联脚本之后 */
(() => {
  const h = (tag, cls, text) => createElement(tag, cls, text);
  const btn = (text, fn) => { const b = h('button', 'fx-btn', text); b.type = 'button'; b.onclick = fn; return b };
  const copy = (text, b) => {
    const old = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
      .then(() => { b.textContent = '已复制'; setTimeout(() => b.textContent = old, 1500) })
      .catch(() => prompt('请手动复制：', text));
  };
  const size = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB';

  document.head.insertAdjacentHTML('beforeend', `<link rel="alternate" type="application/rss+xml" title="Jorenoe Tools" href="./feed.xml">
  <style>
  .fx-trust{display:flex;flex-wrap:wrap;gap:8px;font-size:10px;color:var(--muted);margin:-3px 0 3px}
  .fx-btn{background:none;border:0;color:var(--primary);cursor:pointer;font-size:11px}
  .fx-open{position:fixed;left:20px;bottom:20px;z-index:90;padding:8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--panel);font-family:Consolas,monospace}
  .fx-term{margin:auto;width:min(640px,92vw);padding:14px;border:1px solid #34415b;border-radius:10px;background:#05070d;color:#77d8a3;font:13px/1.6 Consolas,monospace}
  .fx-term::backdrop{background:#0009}
  .fx-term pre{height:300px;overflow:auto;white-space:pre-wrap;font:inherit}
  .fx-term input{width:100%;background:none;border:0;border-top:1px solid #202b40;color:#e8ecf5;font:inherit;padding-top:8px;outline:0}
  </style>`);

  /* 下载校验 + 分享链接 */
  const original = window.createReleaseCard;
  window.createReleaseCard = item => {
    const card = original(item);
    card.querySelectorAll('.asset-link').forEach(link => {
      const a = item.assets.find(x => safeUrl(x.browser_download_url) === link.href);
      if (!a) return;
      const row = h('div', 'fx-trust');
      if (a.size) row.append(h('span', '', size(a.size)));
      const sha = /^sha256:([a-f0-9]{64})$/i.exec(a.digest || '')?.[1];
      if (sha) {
        const b = btn('复制 SHA256', () => copy(sha, b));
        const vt = h('a', 'fx-btn', 'VirusTotal 查询');
        vt.href = 'https://www.virustotal.com/gui/file/' + sha;
        vt.target = '_blank'; vt.rel = 'noopener noreferrer';
        row.append(h('span', '', 'SHA256 ' + sha.slice(0, 12) + '…'), b, vt);
      }
      link.after(row);
    });
    const share = btn('分享', () => copy(location.origin + location.pathname + '#tool-' + encodeURIComponent(item.product), share));
    share.classList.add('fx-share');
    card.querySelector('.tool-links').append(share);
    return card;
  };

  function show(name) {
    document.querySelector('.category[data-category="all"]').click();
    searchInput.value = name;
    searchInput.dispatchEvent(new Event('input'));
    document.getElementById('tools').scrollIntoView({ behavior: 'smooth' });
  }
  function fromHash() {
    if (!location.hash.startsWith('#tool-')) return;
    let name; try { name = decodeURIComponent(location.hash.slice(6)) } catch { return }
    let tries = 0;
    const timer = setInterval(() => {
      if (allReleases.length) { clearInterval(timer); show(name) }
      else if (++tries > 50) clearInterval(timer);
    }, 200);
  }
  addEventListener('hashchange', fromHash);
  addEventListener('load', fromHash);
  filterTools();

  /* 终端彩蛋 */
  const dlg = h('dialog', 'fx-term'), out = h('pre', '', '输入 help 查看命令，Esc 关闭\n'), input = h('input');
  input.setAttribute('aria-label', '终端命令');
  dlg.append(out, input);
  const open = () => { dlg.showModal(); input.focus() };
  const opener = btn('>_', open); opener.className = 'fx-btn fx-open'; opener.title = '终端（按 ` 打开）';
  document.body.append(dlg, opener);

  const products = () => [...new Set(allReleases.map(r => r.product))];
  const pick = arg => products()[arg - 1] || products().find(p => arg && p.toLowerCase().includes(arg.toLowerCase()));
  const print = text => { out.textContent += text + '\n'; out.scrollTop = out.scrollHeight };
  const commands = {
    help: () => 'ls              列出工具\nopen <序号|名称>     查看工具\ndownload <序号|名称> 下载最新版\ntheme           切换主题\nclear / exit',
    ls: () => products().map((p, i) => `${i + 1}. ${p}`).join('\n') || '暂无数据',
    open: arg => { const p = pick(arg); if (!p) return '没找到'; dlg.close(); show(p) },
    download: arg => {
      const p = pick(arg), r = allReleases.find(x => x.product === p && !x.prerelease && x.assets.length);
      const url = r && safeUrl(r.assets[0].browser_download_url);
      if (!url) return '没有可下载的文件';
      window.open(url, '_blank', 'noopener');
      return `开始下载 ${r.assets[0].name}（${r.version}）`;
    },
    theme: () => { const t = document.getElementById('jtTheme'); if (!t) return '主题功能未加载'; t.click(); return '已切换' },
    whoami: () => '一个喜欢乱整的访客',
    sudo: () => '权限不足：你不是 Jorenoe 😏',
    clear: () => { out.textContent = '' },
    exit: () => dlg.close()
  };
  input.onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const [cmd, ...rest] = input.value.trim().split(/\s+/);
    input.value = '';
    if (!cmd) return;
    print('$ ' + [cmd, ...rest].join(' '));
    const fn = Object.hasOwn(commands, cmd.toLowerCase()) && commands[cmd.toLowerCase()];
    const result = fn ? fn(rest.join(' ')) : '未知命令，试试 help';
    if (result) print(result);
  };
  addEventListener('keydown', e => {
    if (e.key === '`' && !dlg.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); open() }
  });

  const rss = h('a', '', 'RSS 订阅'); rss.href = './feed.xml';
  document.querySelector('footer .container').append(rss);
})();
