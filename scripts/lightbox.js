/* 图片点击放大：工具集合 + 最新动态 */
(() => {
  const style = document.createElement('style');
  style.textContent = `
    #tools img,#activity img{cursor:zoom-in}
    .lightbox{width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:24px;border:0;background:rgba(5,8,18,.9)}
    .lightbox[open]{display:flex;align-items:center;justify-content:center;cursor:zoom-out}
    .lightbox img{max-width:100%;max-height:100%;border-radius:10px;cursor:zoom-out}
    .lightbox button{position:fixed;top:16px;right:20px;width:40px;height:40px;border:0;border-radius:50%;background:#ffffff26;color:#fff;font-size:24px;cursor:pointer}
  `;
  document.head.appendChild(style);

  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.innerHTML = '<button type="button" aria-label="关闭">×</button><img alt="">';
  document.body.appendChild(box);
  const big = box.querySelector('img');

  // 事件委托：动态加载出来的图片也有效
  document.addEventListener('click', e => {
    const img = e.target.closest('#tools img, #activity img');
    if (!img) return;
    e.preventDefault(); // 阻止外层链接打开新页面
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    box.showModal();
    document.documentElement.style.overflow = 'hidden';
  });

  // 点击任意位置或按 Esc 关闭
  box.addEventListener('click', () => box.close());
  box.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
  });
})();
