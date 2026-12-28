/* 节日飘雪 + 常见问题。不依赖其他脚本，放在页面最后引入 */
(() => {
  const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e };

  /* ===== 飘雪：12/20 – 1/2 自动显示，网址加 ?snow 可强制测试 ===== */
  function snow() {
    const now = new Date(), m = now.getMonth(), d = now.getDate();
    const force = new URLSearchParams(location.search).has('snow');
    if (!force && !((m === 11 && d >= 20) || (m === 0 && d <= 2))) return;
    // 系统关闭动画效果的访客不显示
    if (!force && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const c = el('canvas', 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483000');
    c.className = 'fx-snow';
    document.body.append(c);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const flakes = Array.from({ length: 28 }, () => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 3 }));
    // 带光晕的雪花只画一次，之后直接贴图，避免每帧计算阴影
    const dot = el('canvas'); dot.width = dot.height = 24;
    const d2 = dot.getContext('2d');
    d2.fillStyle = '#fff'; d2.shadowColor = '#7aa2ff'; d2.shadowBlur = 6;
    d2.beginPath(); d2.arc(12, 12, 6, 0, 7); d2.fill();
    const resize = () => { c.width = innerWidth; c.height = innerHeight };
    addEventListener('resize', resize); resize();
    let last = 0;
    (function fall(now = 0) {
      requestAnimationFrame(fall);
      if (now - last < 33 || document.documentElement.classList.contains('no-fx')) return;
      const k = Math.min(now - last, 100) / 16.7; last = now;
      ctx.clearRect(0, 0, c.width, c.height);
      flakes.forEach(f => {
        f.y = (f.y + f.r * k / 2500) % 1;
        const size = f.r * 4;
        ctx.drawImage(dot, f.x * c.width + Math.sin(f.y * 20 + f.r) * 15 - size / 2, f.y * c.height - size / 2, size, size);
      });
    })();
  }

  /* ===== 常见问题 ===== */
  function faq() {
    const list = [
      ['Windows 提示“已保护你的电脑”怎么办？', '没有代码签名或下载量少的程序常会触发此提示。请先确认文件来自本站或对应的 GitHub Release，并核对 SHA256。确认无误后，可点“更多信息”再选“仍要运行”；不放心就不要运行。'],
      ['怎么核对下载的文件？', '在 CMD 中执行：certutil -hashfile 文件路径 SHA256，结果应与页面上的值一致。一致说明文件没有被改动，但不代表绝对安全。'],
      ['程序打不开怎么办？', '先看更新日志里的系统和运行库要求。部分 .NET 程序需要安装对应版本的 .NET 运行时。'],
      ['怎么反馈问题？', '在页面的留言板留言，写明软件版本、系统版本、操作步骤和报错内容。请不要贴密码等敏感信息。']
    ];
    const section = el('section'), box = el('div');
    section.id = 'faq'; box.className = 'container';
    box.append(el('h2', 'font-size:27px;margin-bottom:18px', '常见问题'));
    list.forEach(([q, a]) => {
      const item = el('details', 'border:1px solid var(--border);border-radius:10px;background:var(--panel);padding:13px 16px;margin-bottom:9px');
      item.append(el('summary', 'cursor:pointer;font-size:14px', q), el('p', 'margin-top:9px;font-size:13px;color:var(--muted)', a));
      box.append(item);
    });
    section.append(box);
    const target = document.getElementById('disclaimer');
    if (target) target.before(section); else (document.querySelector('main') || document.body).append(section);
  }

  const start = () => [faq, snow].forEach(fn => { try { fn() } catch (e) { console.warn(e) } });
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();