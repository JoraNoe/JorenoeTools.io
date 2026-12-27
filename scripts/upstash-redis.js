// 访问统计（Upstash）：总访问量、访客数、今日访问量
(function () {
  const URL = 'https://crisp-mallard-38781.upstash.io';
  const TOKEN = 'AZd9AAIgcDExZjcyM2EwODlkMzU0MGExODI2NGE0NzQ1MjU5NmYzOQ'; 

  // 页面里同一个 id 出现了两次，所以全部都要更新
  function render(id, value) {
    document.querySelectorAll(`[id="${id}"]`).forEach(el => {
      el.textContent = value;
    });
  }

  // 给每个浏览器生成一个匿名编号，用来统计访客数
  function getVisitorId() {
    const newId = Date.now().toString(36) + Math.random().toString(36).slice(2);
    try {
      let id = localStorage.getItem('visitor-id');
      if (!id) {
        id = newId;
        localStorage.setItem('visitor-id', id);
      }
      return id;
    } catch {
      return newId;
    }
  }

  async function count() {
    const ids = ['busuanzi_site_pv', 'busuanzi_site_uv', 'busuanzi_today_pv'];
    // 按北京时间划分“今天”，格式 YYYY-MM-DD
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());

    try {
      const res = await fetch(`${URL}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}` },
        body: JSON.stringify([
          ['INCR', 'stats:pv'],
          ['PFADD', 'stats:uv', getVisitorId()],
          ['PFCOUNT', 'stats:uv'],
          ['INCR', `stats:pv:${today}`]
        ]),
        signal: AbortSignal.timeout(8000)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);

      const data = await res.json();
      const failed = data.find(item => item.error);
      if (failed) throw new Error(failed.error);

      const [pv, , uv, todayPv] = data.map(item => Number(item.result));
      [pv, uv, todayPv].forEach((n, i) => render(ids[i], n.toLocaleString()));
    } catch (err) {
      console.warn('访问统计失败:', err);
      ids.forEach(id => render(id, '暂不可用'));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', count);
  } else {
    count();
  }
})();