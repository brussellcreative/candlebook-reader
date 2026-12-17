// © 2026 William Russell / Bates Russell Creative LLC. Home page: light switch, rain, scroll. The page works without it.
(() => {
  const $ = (s) => document.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width:820px)');

  // Light switch: the second picture is only fetched when someone reaches for the switch
  const top = $('#top'), btn = $('.switch'), town = $('.lit-town');
  const fetchTown = () => { const u = phone.matches ? town.dataset.phone : town.dataset.wide; if (town.getAttribute('src') !== u) town.src = u; };
  btn.hidden = false;
  for (const e of ['pointerenter', 'focus', 'touchstart']) btn.addEventListener(e, fetchTown, { passive: true });
  phone.addEventListener('change', () => { if (town.hasAttribute('src')) fetchTown(); });
  btn.addEventListener('click', () => {
    fetchTown();
    const on = top.dataset.power !== 'on';
    top.dataset.power = on ? 'on' : 'off';
    btn.querySelector('.say').textContent = on ? 'Turn the power off' : 'Turn the power back on';
  });
  btn.removeAttribute('aria-pressed'); // the words on the button already change

  // Anyone bothered by the movement can stop it, and the choice is remembered
  const calm = $('.calm'); let paused = false;
  const setCalm = (v) => { paused = v; document.body.classList.toggle('stilled', v); if (v) document.querySelectorAll('.pic,.second,.dawn').forEach((e) => e.style.removeProperty('--p')); calm.textContent = v ? 'Start the storm' : 'Pause the storm'; };
  try { if (localStorage.getItem('calm') === '1') setCalm(true); } catch (e) { /* private window */ }
  calm.hidden = false;
  calm.addEventListener('click', () => { setCalm(!paused); try { localStorage.setItem('calm', paused ? '1' : '0'); } catch (e) { /* private window */ } });

  // Rain runs down the glass only: the books and the candle are cut out (percent of the picture)
  const books = [...document.querySelectorAll('.bk')].map((b) => { const v = (n) => +b.style.getPropertyValue(n); return { wide: [v('--l'), v('--t'), v('--w')], phone: [v('--pl'), v('--pt'), v('--pw')] }; });
  const rnd = Math.random;
  const streak = () => ({ x: rnd() * 1.2 - 0.1, y: rnd(), v: 0.016 + rnd() * 0.014, l: 0.035 + rnd() * 0.05, o: 0.1 + rnd() * 0.2 });
  const drop = () => ({ x: rnd(), y: rnd(), v: 0.0006 + rnd() * 0.0016, o: 0.5 + rnd() * 0.4, r: 1.3 + rnd() * 1.7, w: rnd() * 6 });
  const panes = [
    { c: $('#rain'), n: [150, 90], floor: [74, 81], cut: true },
    { c: $('#rain2'), n: [60, 60], floor: [54, 54] }
  ].map((p) => ({ ...p, st: Array.from({ length: p.n[+phone.matches] }, streak), dr: Array.from({ length: Math.round(p.n[+phone.matches] / 9) }, drop) }));
  function draw (R) {
    const c = R.c, w = c.clientWidth, h = c.clientHeight, ph = phone.matches; if (!w || !h) return;
    const k = Math.min(1.5, devicePixelRatio || 1), W = Math.round(w * k), H = Math.round(h * k);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 0, W, R.floor[+ph] / 100 * H); g.clip(); g.lineCap = 'round';
    for (const s of R.st) {
      s.y += s.v; s.x -= s.v * 0.16; if (s.y > 1.05) { s.y = -0.08; s.x = rnd() * 1.25; }
      g.strokeStyle = `rgba(205,224,240,${s.o})`; g.lineWidth = k * (s.o > 0.2 ? 1.3 : 0.8); g.beginPath(); g.moveTo(s.x * W, s.y * H); g.lineTo((s.x + s.l * 0.16) * W, (s.y - s.l) * H); g.stroke();
    }
    for (const d of R.dr) {
      d.w += 0.02; d.y += d.v * (Math.sin(d.w) > 0.2 ? 2.2 : 0.25); if (d.y > 1.02) { d.y = -0.02; d.x = rnd(); }
      const x = (d.x + Math.sin(d.y * 26) * 0.0035) * W, y = d.y * H, t = g.createLinearGradient(0, y - 70 * k, 0, y);
      t.addColorStop(0, 'rgba(190,212,230,0)'); t.addColorStop(1, 'rgba(200,220,235,.3)'); g.strokeStyle = t; g.lineWidth = d.r * k;
      g.beginPath(); g.moveTo(x + Math.sin(d.y * 26 - 1) * 2 * k, y - 70 * k); g.lineTo(x, y); g.stroke();
      g.fillStyle = `rgba(225,236,245,${d.o})`; g.beginPath(); g.ellipse(x, y, d.r * k, d.r * 1.5 * k, 0, 0, 7); g.fill();
    }
    g.restore();
    if (!R.cut) return;
    for (const b of books) { const [x, y, bw] = ph ? b.phone : b.wide; g.clearRect(x / 100 * W, y / 100 * H - 2, bw / 100 * W, H); }
    const [cx, cy, cw] = ph ? [44, 43, 12] : [66, 33, 4.5]; g.clearRect(cx / 100 * W, cy / 100 * H, cw / 100 * W, H);
  }

  // Photos drift, the flashlight beam moves and the sun comes up as you scroll
  const blocks = [...document.querySelectorAll('.pic,.second,.dawn')].map((e) => ({ e, dawn: e.matches('.dawn') }));
  function scroll () {
    const vh = innerHeight;
    for (const b of blocks) {
      const r = b.e.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, b.dawn ? (vh * 0.62 - r.top) / (Math.min(vh, r.height) * 0.72) : (vh - r.top) / (vh + r.height)));
      const t = p.toFixed(3); if (b.e.style.getPropertyValue('--p') !== t) b.e.style.setProperty('--p', t);
    }
  }
  let last = 0;
  function loop (t) {
    requestAnimationFrame(loop); if (paused) return; scroll();
    if (still.matches || t - last < 30) return; last = t;
    for (const R of panes) { const r = R.c.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) draw(R); }
  }
  panes.forEach(draw); requestAnimationFrame(loop);
})();
