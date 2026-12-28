/* 关闭特效开关：选择保存在本机浏览器，需放在其他脚本之后 */
(() => {
  const root = document.documentElement, KEY = 'jt-fx';
  let saved = null;
  try { saved = localStorage.getItem(KEY) } catch { }
  // 没选过时，跟随系统的“减少动画”设置
  let off = saved ? saved === 'off' : matchMedia('(prefers-reduced-motion:reduce)').matches;

  document.head.insertAdjacentHTML('beforeend', `<style>
  .jt-fx { position: fixed; left: 20px; bottom: calc(72px + env(safe-area-inset-bottom, 0px)); z-index: 950; box-shadow: 0 6px 20px rgba(0,0,0,.18) }
  html.no-fx .fx-snow, html.no-fx .fun-track, html.no-fx #goudan, html.no-fx #goudan-say, html.no-fx .fx-open { display: none !important }
  html.no-fx *, html.no-fx *::before, html.no-fx *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important }
  html.no-fx .reveal { opacity: 1 !important; transform: none !important }
  </style>`);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'jt-ctl jt-fx';
  const paint = () => {
    root.classList.toggle('no-fx', off);
    // 星光图标；关闭时加一条斜线
    button.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 17v4M17 19h4"/>${off ? '<path d="M3 3l18 18"/>' : ''}</svg><span>${off ? '特效：关' : '特效：开'}</span>`;
    button.setAttribute('aria-pressed', String(off));
    button.title = off ? '点击开启特效' : '点击关闭特效';
  };
  button.onclick = () => {
    off = !off;
    try { localStorage.setItem(KEY, off ? 'off' : 'on') } catch { }
    paint();
  };
  paint();

  // 固定在左下角，位于终端按钮上方
  document.body.append(button);
})();
