/* Atelier a sfere: un menu in alto sceglie la sfera (Personal, NFT, pcmag1c, Flyers, SanLevigo).
   Le anteprime (nel formato del lavoro, all'80%; in hover diventano blu) stanno sulla superficie di una sfera che ruota piano e segue il mouse.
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
    W = root.clientWidth; H = root.clientHeight; cx = W / 2; cy = H / 2 + 58;
    const f = Math.min(1, .55 + N / 120);                               // sfere con pochi lavori: più piccole
    R = Math.min(W * .38, H * .32) * f; D = Math.min(W * .38, H * .32) * 2.8;
    B = Math.max(32, Math.min(92, Math.min(W, H) * .07, R * Math.sqrt(4 * Math.PI / Math.max(N, 8)) * .55));   // riquadri più piccoli (~70% di prima)
    root.style.setProperty('--b', B + 'px');
    const mn = root.querySelector('.sf-menu');                         // la barra delle categorie poggia subito sopra la sfera
    if (mn) mn.style.top = Math.max(84, cy - R - B * .6 - 8 - mn.offsetHeight) + 'px';
  };
  addEventListener('resize', size);
  const touch = matchMedia('(hover: none)').matches;
  let amp = 0, ax = [0, 1, 0], tax = [0, 1, 0], tnext = 0, mx = .5, my = .5, oy = 0, op = 0, spin = 1, hov = null, last = performance.now(), drag = null, vel = 0, rvel = 0, moved = false;
  // orientamento della sfera: rotazione accumulata (3x3). Ogni gesto la gira rispetto allo schermo:
  // trascinare in orizzontale = asse verticale, in verticale = asse orizzontale, rotellina = asse verticale, orario visto dall'alto; da sola gira su un asse casuale
  let M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const mul = (A, B) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => { const r = (k / 3) | 0, c = k % 3; return A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; });
  const Ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const Rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const Rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };   // a > 0: orario sullo schermo
  const turn = R => {                                                   // gira e rimette in squadra (niente deriva)
    M = mul(R, M);
    const n = (v) => { const l = Math.hypot(...v); return v.map(x => x / l); };
    const a = n([M[0], M[3], M[6]]); let b = [M[1], M[4], M[7]]; const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    b = n([b[0] - d * a[0], b[1] - d * a[1], b[2] - d * a[2]]);
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    M = [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
  };
  const Raxis = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c;   // giro di a intorno all'asse (x,y,z)
    return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  turn(Rx(-.18));
  // rotellina (su o giù): la sfera gira sull'asse verticale come perno, in senso orario visto dall'alto
  // (la faccia davanti scorre verso sinistra), con un po' di inerzia
  root.addEventListener('wheel', e => {
    e.preventDefault();
    const d = (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    rvel = Math.max(-4, Math.min(4, rvel + Math.abs(d) * .0035));
  }, { passive: false });
  let intro = 1;                                                        // 0 -> 1: la sfera nuova si apre dal centro

  // ---------- scelta della sfera ----------
  const pick = (g, first) => {
    if (!btns.some(b => b.dataset.g === g)) g = btns[0].dataset.g;
    show(null, true);
    btns.forEach(b => b.classList.toggle('on', b.dataset.g === g));
    cur = btns.findIndex(b => b.dataset.g === g); menuLayout(first);
    cards = all.filter(c => c.dataset.g === g); N = cards.length;
    all.forEach(c => {
      const on = c.dataset.g === g; c.hidden = !on;
      const v = c.querySelector('video');
      if (v) { if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }
    });
    P = cards.map((_, i) => { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * GOLD; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    blurOf = cards.map(() => -1);
    nTxt.textContent = N + (N === 1 ? ' work' : ' works');
    size(); intro = first ? 1 : 0; vel = 0; amp = 0;                   // il giro automatico riparte da fermo
    if (!first) history.replaceState(null, '', '#' + g);
  };
  // ---------- menu a carosello: la categoria scelta al centro, una prima e una dopo (sfocate), le altre nascoste ----------
  const menu = root.querySelector('.sf-menu');
  let cur = 0, swiped = false, sx = null;
  function menuLayout(instant) {
    const n = btns.length, gap = W < 720 ? 18 : 30, wa = btns[cur].offsetWidth;
    if (instant) menu.classList.add('still');
    btns.forEach((b, i) => {
      let r = (i - cur + n) % n; if (r > n / 2) r -= n;                 // posizione rispetto alla scelta: -2 -1 0 1 2 (in giro)
      const w = b.offsetWidth;
      let x = -wa / 2;
      if (r === 1) x = wa / 2 + gap;
      else if (r === -1) x = -wa / 2 - gap - w;
      else if (r > 1) x = wa / 2 + gap + btns[(cur + 1) % n].offsetWidth + gap;
      else if (r < -1) x = -wa / 2 - gap - btns[(cur - 1 + n) % n].offsetWidth - gap - w;
      b.style.transform = `translateX(${x.toFixed(1)}px)`;
      b.classList.toggle('nb', Math.abs(r) === 1);
      b.tabIndex = Math.abs(r) <= 1 ? 0 : -1;
    });
    if (instant) { menu.offsetWidth; menu.classList.remove('still'); }
  }
  const step = d => pick(btns[(cur + d + btns.length) % btns.length].dataset.g);
  btns.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (!swiped) pick(b.dataset.g); swiped = false; }));
  // trascinando il dito (o il mouse) sul menu si passa alla categoria prima / dopo
  menu.addEventListener('pointerdown', e => { e.stopPropagation(); sx = e.clientX; swiped = false; });
  menu.addEventListener('pointermove', e => { if (sx === null || swiped) return; const dx = e.clientX - sx;
    if (Math.abs(dx) > 34) { swiped = true; step(dx < 0 ? 1 : -1); } });
  addEventListener('pointerup', () => { sx = null; });
  addEventListener('resize', () => menuLayout(true));
  document.fonts && document.fonts.ready.then(() => menuLayout(true));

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
    turn(mul(Rx(-(e.movementY || 0) * .004), Ry(dx * .006)));         // la faccia davanti segue il mouse/dito in entrambi i versi
    vel = dx * .006 / Math.max(.008, (now - drag.t) / 1000); drag.lx = e.clientX; drag.t = now;
  });
  const up = () => { if (!drag) return; if (performance.now() - drag.t > 120) vel = 0; drag = null; root.classList.remove('grab'); };   // fermo prima di lasciare: niente inerzia
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);

  // ---------- anteprima grande al centro, nel formato vero del lavoro ----------
  const fill = c => {
    const ar = (+c.dataset.w || 1) / (+c.dataset.h || 1);
    // grande: tutto lo spazio tra il menu in alto e i dettagli in basso
    let h = Math.min(H - 250, 1000), w = h * ar;
    const mw = W * (W < 720 ? .92 : .74);
    if (w > mw) { w = mw; h = w / ar; }
    big.style.width = w + 'px'; big.style.height = h + 'px';
    root.style.setProperty('--bw', w + 'px'); root.style.setProperty('--bh', h + 'px');   // titolo e dettagli sotto il bordo dell'anteprima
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
    if (!drag && vel) { turn(Ry(vel * dt)); vel *= Math.pow(.04, dt); if (Math.abs(vel) < .01) vel = 0; }   // inerzia dopo il trascinamento
    if (rvel) { turn(Ry(-rvel * dt)); rvel *= Math.pow(.08, dt); if (rvel < .01) rvel = 0; }               // inerzia della rotellina
    // giro automatico: lento, in senso orario sull'asse Y; parte da velocità zero
    if (!drag) amp = Math.min(1, amp + dt / 3.5);                       // da 0 a piena velocità in ~3,5 s
    if (!drag && !reduce) turn(Ry(-dt * .1 * spin * amp * amp));   // giro lento in senso orario sull'asse Y (visto dall'alto)
    oy += (0 - oy) * Math.min(1, dt * 2.5);                             // il solo passaggio del mouse non muove più la sfera (solo il trascinamento)
    op += (0 - op) * Math.min(1, dt * 2.5);
    const V = mul(mul(Rx(touch ? 0 : op), Ry((touch ? 0 : oy) + (1 - ie) * 1.2)), M), Ri = R * (.35 + .65 * ie);
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = P[i];
      const x1 = V[0] * x0 + V[1] * y0 + V[2] * z0, y2 = V[3] * x0 + V[4] * y0 + V[5] * z0, z2 = V[6] * x0 + V[7] * y0 + V[8] * z0;
      const z = z2 * Ri, s = D / (D - z), t = (z2 + 1) / 2;             // t: 0 dietro, 1 davanti
      const c = cards[i], on = c === hov;
      const k = s * (on ? 1.12 : 1);
      c.style.transform = `translate3d(${(cx + x1 * Ri * s).toFixed(1)}px, ${(cy + y2 * Ri * s).toFixed(1)}px, 0) translate(-50%, -50%) scale(${k.toFixed(3)})`;
      c.style.zIndex = on ? 2000 : Math.round(t * 1000);
      const bl = on ? 0 : Math.round(Math.pow(1 - t, 2) * 3.2) / 2;   // sfocatura leggera dietro (al massimo 1,5 px)
      if (bl !== blurOf[i]) { blurOf[i] = bl; c.style.filter = bl ? `blur(${bl}px)` : 'none'; }
      const op = .15 + .85 * Math.pow(t, 1.3);                          // davanti piena, in fondo quasi trasparente
      c.style.opacity = on ? 1 : (op * ie).toFixed(3);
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
