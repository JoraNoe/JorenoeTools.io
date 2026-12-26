
(() => {
  const footer = document.querySelector('footer');
  if (!footer) return;

  const style = document.createElement('style');
  style.textContent = `
    .fun{max-width:720px;margin:0 auto 24px;padding:0 16px;text-align:center}
    .fun-track{position:relative;height:58px;overflow:hidden;border-bottom:2px dashed #738cff66}
    .fun-cat{position:absolute;bottom:0;left:0;font-size:28px;animation:fun-run 16s linear infinite}
    .fun-cat span{display:inline-block;animation:fun-turn 16s steps(1) infinite}
    .fun-dog{position:absolute;bottom:0;left:0;font-size:28px;text-align:center;animation:fun-run 16s linear -15s infinite}
    .fun-dog span{display:block;animation:fun-turn 16s steps(1) -15s infinite}
    .fun-dog b{display:block;font-size:12px;line-height:1.4;white-space:nowrap}
    @keyframes fun-run{50%{left:calc(100% - 36px)}}
    @keyframes fun-turn{0%{transform:scaleX(-1)}50%{transform:scaleX(1)}}
    .fun p{margin:12px 0;min-height:1.6em}
    .fun button{margin:4px;padding:8px 16px;border:1px solid #738cff;border-radius:20px;background:transparent;color:inherit;cursor:pointer}
    .fun button:active{transform:scale(.94)}
    .fun small{display:block;margin-top:8px;opacity:.7}
    @media(prefers-reduced-motion:reduce){.fun-cat,.fun-cat span,.fun-dog,.fun-dog span{animation:none}.fun-dog{left:44px}}
  `;
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.className = 'fun';
  box.innerHTML = `
    <div class="fun-track"><div class="fun-cat"><span>🐈</span></div><div class="fun-dog"><b>狗蛋</b><span>🐕</span></div></div>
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
})();