/* 关闭特效开关：选择保存在本机浏览器，需放在其他脚本之后 */
(() => {
  const root = document.documentElement, KEY = 'jt-fx';
  let saved = null;
  try { saved = localStorage.getItem(KEY) } catch { }
  // 没选过时，跟随系统的“减少动画”设置
  let off = saved ? saved === 'off' : matchMedia('(prefers-reduced-motion:reduce)').matches;

  document.head.insertAdjacentHTML('beforeend', `<style>
  html.no-fx .fx-snow, html.no-fx .fun-track, html.no-fx #goudan, html.no-fx #goudan-say, html.no-fx .fx-open { display: none !important }
  html.no-fx *, html.no-fx *::before, html.no-fx *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important }
  html.no-fx .reveal { opacity: 1 !important; transform: none !important }
  </style>`);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'jt-ctl';
  const paint = () => {
    root.classList.toggle('no-fx', off);
    button.textContent = off ? '特效：关' : '特效：开';
    button.setAttribute('aria-pressed', String(off));
    button.title = off ? '点击开启特效' : '点击关闭特效';
  };
  button.onclick = () => {
    off = !off;
    try { localStorage.setItem(KEY, off ? 'off' : 'on') } catch { }
    paint();
  };
  paint();

  const mount = () => {
    const theme = document.getElementById('jtTheme');
    if (theme) theme.after(button);
    else document.querySelector('.nav-links')?.append(button);
  };
  document.readyState === 'complete' ? mount() : addEventListener('load', mount);
})();
