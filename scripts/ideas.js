/* 回访提示 · 盲盒 · 星图 · 状态牌 · 诞生故事 · 许愿墙 · 飘雪。放在 features.js 之后 */
(() => {
  const h = createElement;
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v) } catch { return null } };
  const button = (text, fn, cls = 'ix-btn') => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; return b };
  const $ = s => document.querySelector(s);
  const seen = +store('jt-seen') || 0;
  store('jt-seen', Date.now());
  const fresh = r => seen && Date.parse(r.date) > seen;

  document.head.insertAdjacentHTML('beforeend', `<style>
  .ix-btn{padding:6px 12px;border:1px solid var(--border);border-radius:8px;background:var(--panel);color:var(--text);cursor:pointer;font-size:12px}
  .ix-note{margin:0 auto 18px;width:fit-content;max-width:100%;font-size:13px;color:var(--green)}
  .ix-new{border-color:var(--green)!important}
  .ix-story{margin-top:10px;padding-left:10px;border-left:2px solid var(--purple);font-size:12px;color:var(--muted)}
  .ix-box{margin:auto;width:min(360px,90vw);padding:28px;border:1px solid var(--border);border-radius:16px;background:var(--panel);color:var(--text);text-align:center}
  .ix-box::backdrop{background:#000a}
  .ix-box[open]{animation:ix-flip .6s}
  @keyframes ix-flip{from{transform:rotateY(90deg)}}
  @media(prefers-reduced-motion:reduce){.ix-box[open]{animation:none}}
  .ix-sky{width:100%;border-radius:16px;background:#050813}
  .ix-sky g{cursor:pointer}.ix-sky text{fill:#aab8d4;font-size:12px;text-anchor:middle}
  .ix-wish{display:flex;justify-content:space-between;gap:12px;padding:12px 16px;margin-bottom:8px;border:1px solid var(--border);border-radius:10px;background:var(--panel)}
  </style>`);

  function show(name) {
    $('.category[data-category="all"]').click();
    searchInput.value = name;
    searchInput.dispatchEvent(new Event('input'));
    $('#tools').scrollIntoView({ behavior: 'smooth' });
  }

  /* 诞生故事：Release 元数据里写 story: ... */
  const parse = window.parseRelease;
  window.parseRelease = release => ({
    ...parse(release),
    story: /^\s*story\s*:\s*(.+?)\s*$/im.exec(/<!--\s*JORENOE_META([\s\S]*?)-->/i.exec(release.body || '')?.[1] || '')?.[1]
  });
  const makeCard = window.createReleaseCard;
  window.createReleaseCard = item => {
    const card = makeCard(item);
    if (item.story) card.querySelector('.tool-meta').before(h('div', 'ix-story', '为什么做它：' + item.story));
    if (fresh(item)) { card.classList.add('ix-new'); card.querySelector('h3').append(' ●') }
    return card;
  };

  /* 盲盒 */
  const box = h('dialog', 'ix-box');
  document.body.append(box);
  $('.categories').append(button('🎁 工具盲盒', () => {
    if (!allReleases.length) return;
    const latest = allReleases.filter((x, i) => allReleases.findIndex(y => y.product === x.product) === i);
    const r = latest[Math.floor(Math.random() * latest.length)];
    box.replaceChildren(h('h2', '', r.icon), h('h3', '', r.title), h('p', '', r.description),
      button('去看看', () => { box.close(); show(r.product) }), ' ', button('关闭', () => box.close()));
    box.showModal();
  }));

  /* 回访提示 + 星图 */
  const note = h('div', 'ix-note');
  $('#refreshInfo').before(note);
  $('#activity').insertAdjacentHTML('beforebegin', '<section id="stars"><div class="container"><h2>工具星图</h2><p>越亮下载越多，连线表示技术栈相同，点击查看</p><div></div></div></section>');
  const svg = (tag, attrs, parent) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    parent.append(e); return e;
  };
  function draw() {
    const count = allReleases.filter(fresh).length;
    note.textContent = count ? `你离开后更新了 ${count} 个版本，卡片上带绿点` : '';
    const map = new Map();
    allReleases.forEach(r => {
      const p = map.get(r.product) || { name: r.product, tech: r.technology.split(',')[0].trim().toLowerCase(), dl: 0 };
      p.dl += r.downloadCount; map.set(r.product, p);
    });
    const stars = [...map.values()].slice(0, 40), max = Math.max(1, ...stars.map(s => s.dl));
    $('#stars').hidden = stars.length < 3;
    const root = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    root.setAttribute('viewBox', '0 0 800 440'); root.setAttribute('class', 'ix-sky');
    stars.forEach((s, i) => {
      const angle = i * 2.4, dist = Math.sqrt((i + .5) / stars.length);
      s.x = 400 + Math.cos(angle) * dist * 340; s.y = 215 + Math.sin(angle) * dist * 180;
    });
    const last = {};
    stars.forEach(s => {
      const p = last[s.tech];
      if (s.tech && p) svg('line', { x1: p.x, y1: p.y, x2: s.x, y2: s.y, stroke: '#738cff55' }, root);
      last[s.tech] = s;
    });
    stars.forEach(s => {
      const k = Math.sqrt(s.dl / max), g = svg('g', { tabindex: 0, role: 'button', 'aria-label': s.name }, root);
      svg('circle', { cx: s.x, cy: s.y, r: 5 + k * 12, fill: '#cdd8ff', opacity: .4 + k * .6 }, g);
      svg('text', { x: s.x, y: s.y + 32 }, g).textContent = s.name;
      g.onclick = () => show(s.name);
      g.onkeydown = e => { if (e.key === 'Enter') show(s.name) };
    });
    $('#stars .container > div').replaceChildren(root);
  }
  const set = window.setReleases;
  window.setReleases = data => { set(data); draw() };

  /* 状态牌 + 许愿墙：用 Issue 标签 status / wish */
  const has = (issue, name) => (issue.labels || []).some(l => l.name === name);
  const wishSection = h('section'), wishBox = h('div', 'container'), wishList = h('div');
  wishSection.id = 'wishes';
  const wishLink = h('a', '', '想要什么工具？去许个愿 ↗');
  wishLink.style.color = 'var(--primary)'; wishLink.target = '_blank'; wishLink.rel = 'noopener';
  wishLink.href = ISSUE_REPO_URL + '/issues/new?title=' + encodeURIComponent('[许愿] ');
  wishBox.append(h('h2', '', '许愿墙'), wishLink, wishList);
  wishSection.append(wishBox);
  const guestbook = $('#guestbook');
  if (guestbook) guestbook.before(wishSection); else ($('main') || document.body).append(wishSection);
  const status = h('p', 'ix-note');
  $('.hero-description').after(status);
  const fetchIssues = window.fetchAllIssues;
  window.fetchAllIssues = async () => {
    const all = await fetchIssues();
    try {
    const s = all.find(i => has(i, 'status') && i.state === 'open');
    status.textContent = s ? '🛠 正在折腾：' + s.title : '';
    const votes = i => i.reactions?.['+1'] || 0;
    const wishes = all.filter(i => has(i, 'wish') && i.state_reason !== 'not_planned').sort((a, b) => votes(b) - votes(a));
    wishList.replaceChildren(...wishes.map(i => {
      const a = h('a', 'ix-wish');
      a.href = safeUrl(i.html_url) || ISSUE_REPO_URL; a.target = '_blank'; a.rel = 'noopener';
      a.append(h('span', '', i.title), h('span', '', i.state === 'closed' ? '✅ 已实现' : '👍 ' + votes(i)));
      return a;
    }));
    if (!wishes.length) wishList.append(h('p', '', '还没有愿望，来做第一个许愿的人吧。'));
    } catch (error) { console.warn('许愿墙渲染失败：', error) }
    return all.filter(i => !has(i, 'status') && !has(i, 'wish'));
  };

  loadReleases();
  loadIssues(true);

  /* 节日飘雪：12/20 – 1/2 */
  const now = new Date(), m = now.getMonth(), d = now.getDate();
  const season = (m === 11 && d >= 20) || (m === 0 && d <= 2);
  if (!season || store('jt-snow') === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = h('canvas');
  c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:80';
  const off = button('关闭飘雪', () => { c.remove(); off.remove(); store('jt-snow', 'off') });
  off.style.cssText = 'position:fixed;left:70px;bottom:20px;z-index:90';
  document.body.append(c, off);
  const ctx = c.getContext('2d');
  const flakes = Array.from({ length: 60 }, () => [Math.random(), Math.random(), 1 + Math.random() * 2]);
  (function fall() {
    if (!c.isConnected || !ctx) return;
    if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight }
    ctx.clearRect(0, 0, c.width, c.height); ctx.fillStyle = '#dce6ffaa';
    flakes.forEach(f => { f[1] = (f[1] + f[2] / 2000) % 1; ctx.beginPath(); ctx.arc(f[0] * c.width, f[1] * c.height, f[2], 0, 7); ctx.fill() });
    requestAnimationFrame(fall);
  })();
})();