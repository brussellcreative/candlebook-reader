// © 2026 William Russell / Bates Russell Creative LLC. The menu button, on every page. Without script the menu is simply open.
(() => {
  const btn = document.querySelector('.menu'), nav = document.getElementById('menu');
  const set = (open) => { btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; nav.classList.toggle('shut', !open); };
  btn.hidden = false; set(false);
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
})();
