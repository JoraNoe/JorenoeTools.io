// 网站状态：显示在页脚
(function () {
  const CHECKS = [
    { name: '网站', url: './index.html' },
    { name: '版本数据', url: './data/releases.json' },
    { name: 'Issues 数据', url: './data/issues.json' }
  ];
  const SLOW_MS = 3000;

  function mount() {
    const box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText = 'display:flex;justify-content:center;align-items:center;gap:8px;padding:12px;font-size:13px;opacity:.8';

    const dot = document.createElement('span');
    dot.style.cssText = 'width:8px;height:8px;border-radius:50%;background:#9ca3af';

    const text = document.createElement('span');
    text.textContent = '状态检测中…';

    box.append(dot, text);
    (document.querySelector('footer') || document.body).appendChild(box);

    async function ping({ name, url }) {
      const start = performance.now();
      try {
        const res = await fetch(url, {
          method: 'HEAD',
          cache: 'no-store',
          signal: AbortSignal.timeout(8000)
        });
        return { name, ok: res.ok, ms: Math.round(performance.now() - start) };
      } catch {
        return { name, ok: false, ms: 0 };
      }
    }

    async function check() {
      const results = await Promise.all(CHECKS.map(ping));
      const failed = results.filter(r => !r.ok);
      const ms = Math.max(...results.map(r => r.ms));

      let color = '#22c55e';
      let label = `运行正常 · 响应 ${ms} ms`;
      if (failed.length) {
        color = '#ef4444';
        label = `异常：${failed.map(r => r.name).join('、')}无法访问`;
      } else if (ms > SLOW_MS) {
        color = '#f59e0b';
        label = `访问较慢 · 响应 ${ms} ms`;
      }

      dot.style.background = color;
      text.textContent = label;
      box.title = results.map(r => `${r.name}：${r.ok ? r.ms + ' ms' : '失败'}`).join('\n');
    }

    check();
    // 每分钟复查一次，页面在后台时跳过
    setInterval(() => { if (!document.hidden) check(); }, 60000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();