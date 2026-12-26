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
    // if (item.story) card.querySelector('.tool-meta').before(h('div', 'ix-story', '为什么做它：' + item.story));
    if (item.story) card.querySelector('.tool-meta').before(h('div', 'ix-story', generateBeautifulText()));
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

function generateBeautifulText() {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];

    const styles = [

        // 意象拼接
        () => {
            const subjects = ["落日", "晚风", "星辰", "细雨", "薄雾", "花香", "钟声", "灯火", "海浪", "落叶", "炊烟", "萤火"];
            const adjectives = ["温柔的", "安静的", "微凉的", "柔软的", "淡淡的", "悠长的", "轻盈的", "澄澈的", "朦胧的", "温暖的"];
            const scenes = [
                "落在肩头，像一句没说出口的问候",
                "穿过窗棂，把心事轻轻铺开",
                "漫过街巷，把平凡的日子染成金色",
                "停在指尖，成了一首短诗",
                "沉入梦里，化作一片柔软的云",
                "绕过屋檐，把思念送去了远方",
                "洒在书页上，连文字都变得温柔",
                "铺满小路，让人忍不住放慢脚步"
            ];
            return `${pick(adjectives)}${pick(subjects)}${pick(scenes)}。`;
        },

        // 比喻式
        () => {
            const a = ["生活", "时间", "思念", "温柔", "孤独", "回忆", "遇见", "心动", "成长", "遗憾"];
            const b = [
                "一杯放凉了又续上的茶",
                "一场不期而遇的春雨",
                "一封寄了很久才到的信",
                "一盏在深夜里亮着的灯",
                "一本翻旧了却舍不得合上的书",
                "一条慢慢流淌的河",
                "一首循环了很多遍的老歌",
                "一扇朝着阳光打开的窗"
            ];
            return `${pick(a)}，像${pick(b)}。`;
        },

        // 三行小诗
        () => {
            const line1 = ["风把云揉碎了", "雨落在旧屋檐", "月光铺满小路", "茶凉了又续上", "星星掉进海里", "晚风翻动书页"];
            const line2 = ["我把心事折成纸船", "你从很远的地方走来", "日子安静得像一首歌", "时间在指缝里慢慢流", "所有温柔都有了回音", "黄昏把影子拉得很长"];
            const line3 = ["放进了春天", "带着一身花香", "轻轻唱给你听", "成了最好的答案", "落款是你的名字", "写进了今晚的梦里"];
            return `${pick(line1)}\n${pick(line2)}\n${pick(line3)}`;
        },

        // 治愈一句话
        () => {
            const openers = ["别急，", "没关系，", "慢慢来，", "你看，", "其实，", "总有一天，", "要记得，"];
            const cores = [
                "风会记得每一朵花的香",
                "所有的温柔都在路上",
                "你值得被好好对待",
                "星星也在努力发光",
                "明天会比今天更柔软",
                "认真生活的人不会被辜负",
                "平凡的日子里也藏着光",
                "慢慢走，沿途都是风景"
            ];
            return `${pick(openers)}${pick(cores)}。`;
        },

        // 古风短句
        () => {
            const first = ["山有木兮", "风起长林", "月落乌啼", "云深不知处", "一川烟草", "杏花疏影里"];
            const second = ["木有枝", "吹满城", "霜满天", "有人在等", "满城风絮", "吹笛到天明"];
            const tail = [
                "，心悦君兮君不知",
                "，人间值得慢慢行",
                "，此心安处是吾乡",
                "，一蓑烟雨任平生",
                "，回首向来萧瑟处",
                "，也无风雨也无晴"
            ];
            return `${pick(first)}${pick(second)}${pick(tail)}。`;
        }

    ];

    // 随机挑一种风格生成
    return pick(styles)();
}