/* 页脚摸鱼角：跑来跑去的小猫、程序员语录、投喂按钮、新年倒计时 */
(() => {
  const footer = document.querySelector('footer');
  if (!footer) return;

  const style = document.createElement('style');
  style.textContent = `
    .fun{max-width:720px;margin:0 auto 24px;padding:0 16px;text-align:center}
    .fun-track{position:relative;height:72px;overflow:hidden;border-bottom:2px dashed #738cff66}
    .fun-cat,.fun-dog{position:absolute;bottom:2px;left:0;width:40px;font-size:28px;line-height:1.2;text-align:center}
    .fun-cat span,.fun-dog span{display:block}
    .fun .leg{transform-box:fill-box;transform-origin:50% 0;animation:fun-step .22s ease-in-out infinite alternate!important}
    .fun .leg.b{animation-delay:-.22s!important}
    @keyframes fun-step{from{transform:rotate(32deg)}to{transform:rotate(-32deg)}}
    .fun-cat b,.fun-dog b{display:block;margin-bottom:4px;font-size:12px;line-height:16px;white-space:nowrap}
    .fun p{margin:12px 0;min-height:1.6em}
    .fun button{margin:4px;padding:8px 16px;border:1px solid #738cff;border-radius:20px;background:transparent;color:inherit;cursor:pointer}
    .fun button:active{transform:scale(.94)}
    .fun small{display:block;margin-top:8px;opacity:.7}
  `;
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.className = 'fun';
  box.innerHTML = `
    <div class="fun-track"><div class="fun-cat"><b>玉芬</b><span><svg viewBox="0 0 48 40" width="40" height="34" overflow="visible"><path d="M11 24Q2 20 5 10" fill="none" stroke="#8f97b5" stroke-width="4" stroke-linecap="round"/><path class="leg a" d="M12 27v10" stroke="#8f97b5" stroke-width="4" stroke-linecap="round"/><path class="leg b" d="M18 27v10" stroke="#8f97b5" stroke-width="4" stroke-linecap="round"/><path class="leg a" d="M27 27v10" stroke="#8f97b5" stroke-width="4" stroke-linecap="round"/><path class="leg b" d="M32 27v10" stroke="#8f97b5" stroke-width="4" stroke-linecap="round"/><ellipse cx="22" cy="25" rx="14" ry="8" fill="#b9bfd4"/><circle cx="35" cy="16" r="10" fill="#b9bfd4"/><path d="M27 12l1-11 9 7zM36 8l8-7 0 12z" fill="#8f97b5"/><circle cx="32" cy="15" r="1.8" fill="#222"/><circle cx="39" cy="15" r="1.8" fill="#222"/><circle cx="36" cy="20" r="1.6" fill="#222"/></svg></span></div><div class="fun-dog"><b>狗蛋</b><span><svg viewBox="0 0 48 40" width="40" height="34" overflow="visible"><path d="M11 24Q2 20 5 10" fill="none" stroke="#e0a01c" stroke-width="4" stroke-linecap="round"/><path class="leg a" d="M12 27v10" stroke="#e0a01c" stroke-width="4" stroke-linecap="round"/><path class="leg b" d="M18 27v10" stroke="#e0a01c" stroke-width="4" stroke-linecap="round"/><path class="leg a" d="M27 27v10" stroke="#e0a01c" stroke-width="4" stroke-linecap="round"/><path class="leg b" d="M32 27v10" stroke="#e0a01c" stroke-width="4" stroke-linecap="round"/><ellipse cx="22" cy="25" rx="14" ry="8" fill="#ffcc3d"/><circle cx="35" cy="16" r="10" fill="#ffcc3d"/><path d="M29 7q-9 1-4 15q7-2 8-13zM40 7q10 2 6 15q-7-3-7-13z" fill="#c98a12"/><circle cx="32" cy="15" r="1.8" fill="#222"/><circle cx="39" cy="15" r="1.8" fill="#222"/><circle cx="36" cy="20" r="1.6" fill="#222"/></svg></span></div></div>
    <p aria-live="polite">作者正在摸鱼，点个按钮叫醒他。</p>
    <button type="button" data-act="quote">🎲 抽一句</button>
    <button type="button" data-act="feed">🍗 给作者加鸡腿</button>
    <small></small>`;
  footer.prepend(box);

  const quotes = [
    '在我电脑上明明是好的。',
    '这个 Bug 不是 Bug，是隐藏功能。',
    '删掉一行代码，今天的工作就完成了。',
    '注释和代码，总有一个在撒谎。',
    '先提交再说，出事了再回滚。',
    '别动，它能跑。',
    '下个版本一定修。'
  ];
  const text = box.querySelector('p');
  let count = 0, last = -1;

  box.addEventListener('click', e => {
    const act = e.target.dataset.act;
    if (act === 'quote') {
      let i;
      do { i = Math.floor(Math.random() * quotes.length); } while (i === last);
      last = i;
      text.textContent = quotes[i];
    } else if (act === 'feed') {
      count++;
      text.textContent = count < 10
        ? `已加 ${count} 个鸡腿，作者动力 +${count * 10}%`
        : `${count} 个了！作者吃撑了，又睡着了 😴`;
    }
  });

  const days = () => {
    const now = new Date();
    const next = new Date(now.getFullYear() + 1, 0, 1);
    box.querySelector('small').textContent =
      `距离 ${next.getFullYear()} 年还有 ${Math.ceil((next - now) / 86400000)} 天，今年的坑填完了吗？`;
  };
  days();

  // 小猫在前，狗蛋在后面追，两者保持距离
  const track = box.querySelector('.fun-track');
  const pets = [['.fun-cat', 0], ['.fun-dog', 90]].map(([sel, gap]) => ({ el: box.querySelector(sel), gap }));
  const run = now => {
    const max = Math.max(1, track.clientWidth - 40);
    for (const { el, gap } of pets) {
      const p = ((now * 0.09 - gap) % (max * 2) + max * 2) % (max * 2);
      const back = p > max;
      el.style.transform = `translateX(${back ? max * 2 - p : p}px)`;
      el.querySelector('span').style.transform = back ? 'none' : 'scaleX(-1)';
    }
    if (visible) frame = requestAnimationFrame(run);
  };
  let visible = false, frame = 0;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) frame = requestAnimationFrame(run);
  }).observe(track);
})();
