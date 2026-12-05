/* Atelier: un fascio di immagini attaccate per il dorso sinistro a una ruota verticale.
   Ogni immagine sta su un piano che passa per l'asse della ruota, così la faccia di una guarda il dorso della successiva.
   Rotella / trascinamento / frecce fanno girare la ruota (si ferma sempre con un'immagine di fronte);
   il mouse inclina leggermente la vista. Passandoci sopra l'immagine si stacca e si ingrandisce, cliccandola si apre grande. */
(() => {
  const root = document.querySelector('[data-aw]');
  if (!root) return;
  const scene = root.querySelector('.aw-scene'), ring = root.querySelector('.aw-ring');
  const cards = [...ring.querySelectorAll('.aw-c')];
  const N = cards.length; if (!N) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP = Math.max(7, Math.min(16, 360 / N));                 // gradi fra un'immagine e l'altra
  const now = root.querySelector('.aw-now');
  let H = 500, R = 450, rot = 0, target = 0, hov = null, front = -1;
  let lookX = 0, lookY = 0, lx = 0, ly = 0;

  const layout = () => {
    const vw = innerWidth, vh = innerHeight;
    H = Math.round(Math.min(vh * 0.6, 640, vw * (vw < 800 ? 0.95 : 0.5)));
    R = Math.round(H * (vw < 800 ? 0.55 : 0.85));
    cards.forEach(c => { const r = parseFloat(c.style.getPropertyValue('--r')) || 1; c.style.height = H + 'px'; c.style.width = Math.round(H * Math.min(r, vw < 800 ? 1.2 : 1.6)) + 'px'; c.style.top = -H / 2 + 'px'; });
    const w0 = H * 0.8;
    ring.style.left = Math.round(vw / 2 - R - w0 / 2) + 'px';
    ring.style.top = Math.round(vh * 0.52) + 'px';
  };
  layout();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });

  const wrap = a => ((a % 360) + 540) % 360 - 180;                  // angolo in (-180, 180]
  const render = () => {
    ring.style.transform = `rotateX(${(-4 - ly * 6).toFixed(2)}deg) rotateY(${(lx * 9).toFixed(2)}deg)`;
    let best = 1e9, bi = 0;
    for (let i = 0; i < N; i++) {
      const c = cards[i];
      let th = wrap(i * STEP - rot);
      if (N * STEP < 360 && th < -STEP * 2) th += 360;               // ruota non piena: niente salti
      const ath = Math.abs(th); if (ath < best) { best = ath; bi = i; }
      const vis = th > -STEP && th < 215;
      c.style.visibility = vis ? 'visible' : 'hidden';
      if (!vis) continue;
      // le immagini già passate si sfogliano verso chi guarda e spariscono
      const past = th < 0 ? Math.min(1, -th / STEP) : 0;
      const a = th < 0 ? -past * 38 : th;
      const lift = c === hov ? ' translateZ(36px) scale(1.07)' : '';
      c.style.transform = `rotateY(${a.toFixed(2)}deg) translateX(${R}px)${lift}`;
      c.style.opacity = (past ? 1 - past : th > 70 ? Math.max(.28, 1 - (th - 70) / 150) : 1).toFixed(3);
      c.style.pointerEvents = th > -STEP * .5 && th < 80 ? 'auto' : 'none';
      c.classList.toggle('back', th > 90);
    }
    if (bi !== front) {
      front = bi; cards.forEach((c, i) => c.classList.toggle('front', i === bi));
      if (now) now.textContent = `${cards[bi].dataset.n} / ${String(N).padStart(2, '0')} · ${cards[bi].dataset.title} — ${cards[bi].dataset.year}`;
    }
  };

  // movimento morbido verso il bersaglio; a riposo si aggancia all'immagine più vicina
  let idle = 0, raf = 0;
  const snap = () => { target = Math.round(target / STEP) * STEP; };
  const loop = () => {
    const k = reduce ? 1 : 0.12;
    rot += (target - rot) * k; lx += (lookX - lx) * .08; ly += (lookY - ly) * .08;
    render();
    if (Math.abs(target - rot) > .01 || Math.abs(lookX - lx) > .001 || Math.abs(lookY - ly) > .001) raf = requestAnimationFrame(loop); else raf = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const nudge = d => { target += d; clearTimeout(idle); idle = setTimeout(() => { snap(); kick(); }, 160); kick(); };
  const clampEnds = () => { if (N * STEP < 360) target = Math.max(0, Math.min((N - 1) * STEP, target)); };

  addEventListener('wheel', e => {
    if (lb && !lb.hidden) return;
    e.preventDefault();
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 16 : 1);
    nudge(d * 0.06); clampEnds();
  }, { passive: false });

  // trascinamento (mouse e dita)
  let drag = null, moved = false;
  scene.addEventListener('pointerdown', e => {
    if (e.button) return;
    drag = { x: e.clientX, t: target }; moved = false;
  });
  addEventListener('pointermove', e => {
    lookX = e.clientX / innerWidth - .5; lookY = e.clientY / innerHeight - .5; kick();
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) moved = true;
    if (moved) { target = drag.t - dx * (STEP / (H * .35)); clampEnds(); kick(); }
  });
  addEventListener('pointerup', () => { if (drag) { drag = null; snap(); clampEnds(); kick(); } });
  addEventListener('keydown', e => {
    if (lb && !lb.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { target = Math.round(target / STEP) * STEP + STEP; clampEnds(); kick(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { target = Math.round(target / STEP) * STEP - STEP; clampEnds(); kick(); }
    if (e.key === 'Enter' && front >= 0 && document.activeElement === document.body) open(front);
  });

  cards.forEach((c, i) => {
    c.addEventListener('mouseenter', () => { hov = c; const v = c.querySelector('video'); if (v) v.play().catch(() => {}); render(); });
    c.addEventListener('mouseleave', () => { if (hov === c) hov = null; const v = c.querySelector('video'); if (v) v.pause(); render(); });
    c.addEventListener('click', e => { e.preventDefault(); if (moved) return; open(i); });
    c.addEventListener('focus', () => { target = i * STEP; kick(); });
  });

  /* ---- vista grande ---- */
  const lb = root.querySelector('.aw-lb'), lbm = lb.querySelector('.aw-lb-m'), lbc = lb.querySelector('.aw-lb-c'), lba = lb.querySelector('.aw-lb-a');
  let cur = -1;
  const show = i => {
    cur = (i + N) % N; const c = cards[cur];
    let el;
    if (c.dataset.video === '1') { el = document.createElement('video'); el.muted = true; el.loop = true; el.playsInline = true; el.autoplay = true; el.controls = false; el.src = c.dataset.full; }
    else { el = new Image(); el.src = c.dataset.full; el.alt = c.dataset.title; }
    lbm.replaceChildren(el);
    lbc.textContent = `${c.dataset.n} / ${String(N).padStart(2, '0')} · ${c.dataset.title} — ${c.dataset.year}`;
    lba.href = c.getAttribute('href');
    target = cur * STEP; kick();                                     // la ruota segue la vista grande
  };
  function open(i) { show(i); lb.hidden = false; requestAnimationFrame(() => lb.classList.add('on')); }
  const close = () => { lb.classList.remove('on'); setTimeout(() => { if (!lb.classList.contains('on')) { lb.hidden = true; lbm.replaceChildren(); } }, 420); };
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.aw-lb-x')) close(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });

  root.classList.add('ready');
  render();
})();
