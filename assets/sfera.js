/* Atelier — prova "sfere": un menu in alto sceglie la sfera (Work, Personal, SanLevigo, KIBAKORP, pcmag1c, NFT).
   Le anteprime (quadrate, all'80%; in hover diventano blu) stanno sulla superficie di una sfera che ruota piano e segue il mouse.
   Davanti: grandi e nitide; dietro: piccole e sfocate. Trascinando (mouse o dito) la giri, lasciandola va per inerzia.
   Passando su una: la sfera si ferma piano, al centro compare l'anteprima grande (nel suo formato) e in basso i dettagli.
   Niente pagine dei singoli artwork; i lavori di Work, cliccati, aprono la pagina del progetto. */
(() => {
  const root = document.querySelector('[data-sf]'); if (!root) return;
  const all = [...root.querySelectorAll('.sf-c')], lab = root.querySelector('.sf-lab'), big = root.querySelector('.sf-big');
  const btns = [...root.querySelectorAll('.sf-menu button')], nTxt = root.querySelector('.sf-n');
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  let cards = [], P = [], N = 0, blurOf = [];
  let W, H, R, D, B, cx, cy;
  const size = () => {
    W = root.clientWidth; H = root.clientHeight; cx = W / 2; cy = H / 2 + 34;
    const f = Math.min(1, .55 + N / 120);                               // sfere con pochi lavori: più piccole
    R = Math.min(W * .38, H * .32) * f; D = Math.min(W * .38, H * .32) * 2.8;
    B = Math.max(44, Math.min(130, Math.min(W, H) * .1, R * Math.sqrt(4 * Math.PI / Math.max(N, 8)) * .78));
    root.style.setProperty('--b', B + 'px');
  };
  addEventListener('resize', size);
  const touch = matchMedia('(hover: none)').matches;
  let yaw = 0, pitch = -.18, mx = .5, my = .5, oy = 0, op = 0, spin = 1, hov = null, last = performance.now(), drag = null, vel = 0, moved = false;
  let intro = 1;                                                        // 0 -> 1: la sfera nuova si apre dal centro

  // ---------- scelta della sfera ----------
  const pick = (g, first) => {
    if (!btns.some(b => b.dataset.g === g)) g = btns[0].dataset.g;
    show(null, true);
    btns.forEach(b => b.classList.toggle('on', b.dataset.g === g));
    cards = all.filter(c => c.dataset.g === g); N = cards.length;
    all.forEach(c => {
      const on = c.dataset.g === g; c.hidden = !on;
      const v = c.querySelector('video');
      if (v) { if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }
    });
    P = cards.map((_, i) => { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * GOLD; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    blurOf = cards.map(() => -1);
    nTxt.textContent = N + (N === 1 ? ' work' : ' works');
    size(); intro = first ? 1 : 0; vel = 0;
    if (!first) history.replaceState(null, '', '#' + g);
  };
  btns.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); pick(b.dataset.g); }));
  root.querySelector('.sf-menu').addEventListener('pointerdown', e => e.stopPropagation());

  // ---------- trascinamento ----------
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now() }; moved = false; vel = 0;
    root.setPointerCapture(e.pointerId); root.classList.add('grab');
  });
  root.addEventListener('pointermove', e => {
    mx = e.clientX / W; my = e.clientY / H;
    if (!drag) return;
    const dx = e.clientX - drag.lx, now = performance.now();
    if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) { moved = true; show(null); }
    if (!moved) return;
    yaw += dx * .006; pitch = Math.max(-1.1, Math.min(1.1, pitch - (e.movementY || 0) * .004));   // trascini giù: la faccia davanti scende (come in orizzontale)
    vel = dx * .006 / Math.max(.008, (now - drag.t) / 1000); drag.lx = e.clientX; drag.t = now;
  });
  const up = () => { if (!drag) return; if (performance.now() - drag.t > 120) vel = 0; drag = null; root.classList.remove('grab'); };   // fermo prima di lasciare: niente inerzia
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);

  // ---------- anteprima grande al centro, nel formato vero del lavoro ----------
  const fill = c => {
    const ar = (+c.dataset.w || 1) / (+c.dataset.h || 1);
    let h = Math.min(H * .56, 640), w = h * ar;
    if (w > W * .5) { w = W * .5; h = w / ar; }
    big.style.width = w + 'px'; big.style.height = h + 'px';
    let m;
    if (c.dataset.video === '1') { m = document.createElement('video'); m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = true;
      m.poster = c.querySelector('img').src; m.src = c.dataset.full; }
    else { m = new Image(); m.src = c.querySelector('img').src; const full = new Image(); full.onload = () => { if (m.isConnected) m.src = full.src; }; full.src = c.dataset.full; }
    big.replaceChildren(m);
    lab.querySelector('b').textContent = c.dataset.title;
    lab.querySelector('span').textContent = c.dataset.sub;
    lab.querySelector('i').textContent = c.dataset.credit || '';
  };
  let out = 0;
  function show(c, now) {
    clearTimeout(out);
    const off = () => { hov = null; root.classList.remove('hov'); all.forEach(x => x.classList.remove('on')); big.replaceChildren(); };
    if (!c) { if (now) off(); else out = setTimeout(off, 140); return; }   // tra un riquadro e l'altro non sfarfalla
    if (c !== hov) fill(c);
    hov = c; root.classList.add('hov');
    all.forEach(x => x.classList.toggle('on', x === c));
  }
  all.forEach(c => {
    c.addEventListener('pointerenter', () => { if (!touch && !drag) show(c); });
    c.addEventListener('pointerleave', () => { if (!touch && hov === c) show(null); });
    c.addEventListener('click', () => {
      if (moved) return;
      if (touch && hov !== c) { show(c); return; }                    // telefono: il primo tocco apre l'anteprima
      if (c.dataset.href) { location.href = c.dataset.href; return; } // Work: apre la pagina del progetto
      if (touch) show(null);
    });
  });
  if (touch) root.addEventListener('click', e => { if (!moved && !e.target.closest('.sf-c, .sf-menu')) show(null); });

  // ---------- animazione ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    intro = Math.min(1, intro + dt * 1.6); const ie = 1 - Math.pow(1 - intro, 3);
    spin += ((hov ? 0 : 1) - spin) * Math.min(1, dt * 4);              // passando su un lavoro la sfera si ferma piano
    if (!drag) { yaw += vel * dt; vel *= Math.pow(.04, dt); if (Math.abs(vel) < .01) vel = 0; }   // inerzia dopo il trascinamento
    if (!drag && !reduce) yaw += dt * .07 * spin;
    oy += ((mx - .5) * .9 - oy) * Math.min(1, dt * 2.5);                // il mouse inclina e gira la sfera
    op += ((my - .5) * .7 - op) * Math.min(1, dt * 2.5);
    const ya = yaw + (touch ? 0 : oy) + (1 - ie) * 1.2, pa = pitch + (touch ? 0 : op);
    const cyw = Math.cos(ya), syw = Math.sin(ya), cp = Math.cos(pa), sp = Math.sin(pa), Ri = R * (.35 + .65 * ie);
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = P[i];
      const x1 = x0 * cyw + z0 * syw, z1 = -x0 * syw + z0 * cyw;         // giro intorno all'asse verticale
      const y2 = y0 * cp - z1 * sp, z2 = y0 * sp + z1 * cp;              // inclinazione
      const z = z2 * Ri, s = D / (D - z), t = (z2 + 1) / 2;             // t: 0 dietro, 1 davanti
      const c = cards[i], on = c === hov;
      const k = s * (on ? 1.12 : 1);
      c.style.transform = `translate3d(${(cx + x1 * Ri * s - B / 2).toFixed(1)}px, ${(cy + y2 * Ri * s - B / 2).toFixed(1)}px, 0) scale(${k.toFixed(3)})`;
      c.style.zIndex = on ? 2000 : Math.round(t * 1000);
      const bl = on ? 0 : Math.round(Math.pow(1 - t, 1.6) * 14) / 2;      // sfocatura a passi di mezzo pixel
      if (bl !== blurOf[i]) { blurOf[i] = bl; c.style.filter = bl ? `blur(${bl}px)` : 'none'; }
      c.style.opacity = on ? 1 : (.8 * ie).toFixed(3);                  // tutte all'80%
      c.classList.toggle('far', t < .32);                               // quelli in fondo non si possono prendere
    }
    requestAnimationFrame(frame);
  }
  pick(decodeURIComponent(location.hash.slice(1)) || 'personal', true);
  addEventListener('hashchange', () => pick(decodeURIComponent(location.hash.slice(1))));
  requestAnimationFrame(frame);
  // miniature video: ripartono se il browser le ferma (solo quelle della sfera aperta)
  all.forEach(c => { const v = c.querySelector('video'); if (v) v.addEventListener('pause', () => setTimeout(() => { if (!document.hidden && !c.hidden) v.play().catch(() => {}); }, 300)); });
})();
