/* 回访提示 · 状态牌 · 诞生故事。放在 features.js 之后 */
(() => {
  /* ===== 在这里改文字 ===== */
  const STATUS = '持续打磨 Jorenoe Tools';          // 状态牌默认文字
  const DEFAULT_STORY = '个人常用，顺手分享出来。';   // 工具默认故事
  const STORIES = { /* '软件名': '为什么做它', */ };

  const h = createElement;
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v) } catch { return null } };
  const $ = s => document.querySelector(s);
  const seen = +store('jt-seen') || 0;
  store('jt-seen', Date.now());
  const fresh = r => seen && Date.parse(r.date) > seen;

  document.head.insertAdjacentHTML('beforeend', `<style>
  .ix-note{margin:0 auto 18px;width:fit-content;max-width:100%;font-size:13px;color:var(--green)}
  .ix-new{border-color:var(--green)!important}
  .ix-story{margin-top:10px;padding-left:10px;border-left:2px solid var(--purple);font-size:12px;color:var(--muted)}
  </style>`);

  /* 状态牌：有 status 标签的开放 Issue 时，用它的标题 */
  const status = h('p', 'ix-note', '🛠 正在折腾：' + STATUS);
  $('.hero-description')?.after(status);
  const fetchIssues = window.fetchAllIssues;
  window.fetchAllIssues = async () => {
    const all = await fetchIssues();
    const isStatus = i => (i.labels || []).some(l => l.name === 'status');
    const s = all.find(i => isStatus(i) && i.state === 'open');
    status.textContent = '🛠 正在折腾：' + (s ? s.title : STATUS);
    return all.filter(i => !isStatus(i));
  };

  /* 诞生故事：元数据 story 优先，其次 STORIES，最后默认文字 */
  const parse = window.parseRelease;
  window.parseRelease = release => {
    const item = parse(release);
    const meta = /<!--\s*JORENOE_META([\s\S]*?)-->/i.exec(release.body || '')?.[1] || '';
    item.story = /^\s*story\s*:\s*(.+?)\s*$/im.exec(meta)?.[1] || STORIES[item.product] || DEFAULT_STORY;
    return item;
  };
  const makeCard = window.createReleaseCard;
  window.createReleaseCard = item => {
    const card = makeCard(item);
    if (item.story) card.querySelector('.tool-meta').before(h('div', 'ix-story', '为什么做它：' + item.story));
    if (fresh(item)) { card.classList.add('ix-new'); card.querySelector('h3').append(' ●') }
    return card;
  };

  /* 回访提示 */
  const note = h('div', 'ix-note');
  $('#refreshInfo')?.before(note);
  const set = window.setReleases;
  window.setReleases = data => {
    set(data);
    const count = allReleases.filter(fresh).length;
    note.textContent = count ? `你离开后更新了 ${count} 个版本，卡片上带绿点` : '';
  };

  // 数据加载由 index.html 统一启动，避免这里再次发起重复请求。
})();