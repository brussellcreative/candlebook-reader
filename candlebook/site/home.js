// © 2026 William Russell / Bates Russell Creative LLC. Home page: light switch, steps, sample index, rain, sunrise. The page works without it.
(() => {
  const $ = (s) => document.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width:820px)');

  document.body.classList.add('js');

  // Light switch: the dark picture is fetched when the window is near, so the switch answers at once
  const room = $('#outage'), btn = $('.switch'), dark = $('.fill.dark'), told = $('.told');
  const fetchDark = () => { const u = phone.matches ? dark.dataset.phone : dark.dataset.wide; if (dark.getAttribute('src') !== u) dark.src = u; };
  btn.hidden = false;
  new IntersectionObserver((es, ob) => { if (es.some((e) => e.isIntersecting)) { fetchDark(); ob.disconnect(); } }, { rootMargin: '600px' }).observe(room);
  phone.addEventListener('change', () => { if (dark.hasAttribute('src')) fetchDark(); });
  btn.addEventListener('click', () => {
    fetchDark();
    const off = room.dataset.power === 'on';
    room.dataset.power = off ? 'off' : 'on';
    btn.querySelector('.say').textContent = off ? 'Turn the power back on' : 'Turn the power off';
    $('.try').textContent = off ? 'Now open a book.' : 'Try it: turn the power off, then open a book.';
    told.textContent = off ? 'The lights are out. Candlebook is still here.' : '';
  });

  // How it works: three steps, one at a time. Arrow keys move between them.
  const tabs = [...document.querySelectorAll('.tabs button')], panels = [...document.querySelectorAll('.panel')];
  $('.tabs').setAttribute('role', 'tablist'); $('.tabs').setAttribute('aria-label', 'How it works, step by step');
  const pick = (n, focus) => tabs.forEach((t, i) => { const on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; panels[i].hidden = !on; if (on && focus) t.focus(); });
  tabs.forEach((t, i) => {
    t.setAttribute('role', 'tab'); panels[i].setAttribute('role', 'tabpanel'); panels[i].setAttribute('aria-labelledby', t.id); panels[i].tabIndex = 0;
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } });
  });
  pick(0);

  // Sample index: filters the six examples on this page and nothing else
  const q = $('#q'), hits = [...document.querySelectorAll('.hits li')], count = $('.count');
  const search = () => {
    const words = q.value.toLowerCase().split(/[^a-z0-9']+/).filter((w) => w.length > 1 && !['the', 'is', 'my', 'how', 'do', 'to', 'in', 'of', 'what', 'an'].includes(w)).map((w) => w.length > 4 ? w.replace(/(ing|s)$/, '') : w); let n = 0;
    for (const li of hits) { const t = (li.dataset.words + ' ' + li.textContent).toLowerCase(); li.hidden = !words.every((w) => t.includes(w)); n += !li.hidden; }
    count.textContent = !q.value.trim() ? '' : n ? `${n} of 6 examples` : 'Not in these six examples. Try water, car or bleeding, or open all the free guides.';
  };
  q.addEventListener('input', search); search();

  // Anyone bothered by the movement can stop it, and the choice is remembered
  const calm = $('.calm'); let paused = false;
  const setCalm = (v) => { paused = v; document.body.classList.toggle('stilled', v); if (v) document.querySelectorAll('.dawn').forEach((e) => e.style.removeProperty('--p')); calm.textContent = v ? 'Start the rain' : 'Pause the rain'; };
  try { if (localStorage.getItem('calm') === '1') setCalm(true); } catch (e) { /* private window */ }
  calm.hidden = false;
  calm.addEventListener('click', () => { setCalm(!paused); try { localStorage.setItem('calm', paused ? '1' : '0'); } catch (e) { /* private window */ } });

  // Rain runs down the glass only: the books and the candle are cut out (percent of the picture)
  const books = [...document.querySelectorAll('.bk')].map((b) => { const v = (n) => +b.style.getPropertyValue(n); return { wide: [v('--l'), v('--t'), v('--w')], phone: [v('--pl'), v('--pt'), v('--pw')] }; });
  const rnd = Math.random;
  const streak = () => ({ x: rnd() * 1.2 - 0.1, y: rnd(), v: 0.016 + rnd() * 0.014, l: 0.035 + rnd() * 0.05, o: 0.1 + rnd() * 0.2 });
  const drop = () => ({ x: rnd(), y: rnd(), v: 0.0006 + rnd() * 0.0016, o: 0.5 + rnd() * 0.4, r: 1.3 + rnd() * 1.7, w: rnd() * 6 });
  const panes = [
    { c: $('#rain'), n: [150, 90], floor: [74, 81], cut: true }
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

  // The sun comes up as you reach the end
  const blocks = [...document.querySelectorAll('.dawn')].map((e) => ({ e, dawn: true }));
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
