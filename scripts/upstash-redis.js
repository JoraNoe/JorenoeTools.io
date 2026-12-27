// visit-counter.js
(function () {
  const URL = 'https://crisp-mallard-38781.upstash.io';
  const TOKEN = 'AZd9AAIgcDExZjcyM2EwODlkMzU0MGExODI2NGE0NzQ1MjU5NmYzOQ';
  const KEY = 'counter';

  function render(el, text) {
    if (el) el.textContent = 'upstash测试使用 ，总访问量：' + text;
  }

  function mount() {
    let el = document.getElementById('visit-counter');
    if (!el) {
      el = document.createElement('div');
      el.id = 'visit-counter';
      el.style.textAlign = 'center';
      el.style.padding = '12px';
      el.style.fontSize = '13px';
      el.style.color = '#888';
      document.body.appendChild(el);
    }

    render(el, '加载中...');

    fetch(`${URL}/incr/${KEY}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TOKEN}`
      }
    })
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(data => {
        const count = Number(data.result ?? 0);
        render(el, count.toLocaleString());
      })
      .catch(err => {
        console.warn('visit counter failed:', err);
        render(el, '暂不可用');
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
