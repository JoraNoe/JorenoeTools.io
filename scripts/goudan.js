/* 黄色小狗「狗蛋」：在网页底部蹦跳乱跑，点击会说话 */
(() => {
  const style = document.createElement('style');
  style.textContent = `
    #goudan{position:fixed;left:0;top:0;width:76px;z-index:900;border:0;padding:0;background:none;cursor:pointer}
    #goudan svg{display:block;width:100%;overflow:visible}
    #goudan.run .body{animation:gd-hop .42s ease-in-out infinite}
    #goudan .tail{transform-origin:24px 40px;animation:gd-wag .3s ease-in-out infinite alternate}
    #goudan .leg{transform-box:fill-box;transform-origin:50% 0}
    #goudan.run .leg{animation:gd-step .2s ease-in-out infinite alternate}
    #goudan.run .leg.b{animation-delay:-.2s}
    @keyframes gd-step{from{transform:rotate(35deg)}to{transform:rotate(-35deg)}}
    @keyframes gd-hop{50%{transform:translateY(-14px)}}
    @keyframes gd-wag{from{transform:rotate(-18deg)}to{transform:rotate(18deg)}}
    #goudan-say{position:fixed;z-index:901;padding:6px 12px;border-radius:14px;background:#ffe27a;color:#3a2a10;font-size:13px;white-space:nowrap;pointer-events:none}
    @media(prefers-reduced-motion:reduce){#goudan .body,#goudan .tail,#goudan .leg{animation:none!important}}
  `;
  document.head.appendChild(style);

  const dog = document.createElement('button');
  dog.id = 'goudan';
  dog.type = 'button';
  dog.setAttribute('aria-label', '小狗狗蛋');
  dog.innerHTML = `<svg viewBox="0 0 80 66"><g class="body">
    <path class="tail" d="M24 40Q6 36 10 20" fill="none" stroke="#f5b82e" stroke-width="7" stroke-linecap="round"/>
    <path class="leg a" d="M28 48v14" stroke="#e0a01c" stroke-width="7" stroke-linecap="round"/><path class="leg b" d="M38 48v14" stroke="#e0a01c" stroke-width="7" stroke-linecap="round"/><path class="leg a" d="M50 48v14" stroke="#e0a01c" stroke-width="7" stroke-linecap="round"/><path class="leg b" d="M58 48v14" stroke="#e0a01c" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="42" cy="44" rx="23" ry="14" fill="#ffcc3d"/>
    <circle cx="58" cy="27" r="17" fill="#ffcc3d"/>
    <path d="M47 14q-12 3-7 22q10-3 12-18zM68 13q13 5 7 22q-10-4-11-18z" fill="#c98a12"/>
    <ellipse cx="62" cy="34" rx="10" ry="7" fill="#fff0bd"/>
    <circle cx="54" cy="24" r="2.6" fill="#2b1d0e"/><circle cx="66" cy="24" r="2.6" fill="#2b1d0e"/>
    <ellipse cx="64" cy="31" rx="3.5" ry="2.6" fill="#2b1d0e"/>
    <path d="M60 37q4 9 8 0z" fill="#ff7b8a"/>
  </g></svg>`;
  document.documentElement.appendChild(dog);

  const lines = ['汪！我叫狗蛋 🐶', '狗蛋在此，谁敢不点赞！', '给狗蛋一根骨头吧 🦴', '别点啦，狗蛋害羞了', '作者呢？又在偷懒吧', '汪汪！欢迎来玩'];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let x = 20, y = innerHeight - 80, tx = 200, ty = 200, speed = 120, rest = 0, last = performance.now(), say, timer, n = 0;

  const maxX = () => Math.max(0, innerWidth - 92);
  const maxY = () => Math.max(0, innerHeight - 70);
  // 每次都跑向屏幕另一侧，上下轮流，保证满屏溜达
  let up = true;
  const pick = () => {
    const far = Math.random() * .3;
    tx = maxX() * (x < maxX() / 2 ? 1 - far : far);
    ty = maxY() * (up ? far : 1 - far);
    up = !up;
    speed = 180 + Math.random() * 220;
  };

  const tick = now => {
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    if (rest > 0) {
      rest -= dt;
      dog.classList.remove('run');
    } else {
      const dx = tx - x, dy = ty - y, dist = Math.hypot(dx, dy);
      if (dist < 4) {
        rest = Math.random() < .3 ? Math.random() : 0;
        pick();
      } else {
        const step = Math.min(dist, speed * dt);
        x += dx / dist * step;
        y += dy / dist * step;
        dog.classList.add('run');
        dog.firstElementChild.style.transform = dx < 0 ? 'scaleX(-1)' : '';
      }
    }
    dog.style.transform = `translate(${x}px, ${y}px)`;
    requestAnimationFrame(tick);
  };

  dog.addEventListener('click', () => {
    if (!say) {
      say = document.createElement('div');
      say.id = 'goudan-say';
      say.setAttribute('role', 'status');
      document.documentElement.appendChild(say);
    }
    say.textContent = lines[n++ % lines.length];
    say.hidden = false;
    say.style.left = Math.max(8, Math.min(x - 20, innerWidth - say.offsetWidth - 8)) + 'px';
    say.style.top = Math.max(8, y - 36) + 'px';
    rest = 2.2; // 停下来让你看清
    clearTimeout(timer);
    timer = setTimeout(() => say.hidden = true, 2200);
  });

  if (calm) dog.style.transform = `translate(${x}px, ${y}px)`;
  else { pick(); requestAnimationFrame(tick); }
})();
