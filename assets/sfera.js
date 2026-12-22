/* Atelier: un menu in alto, uguale in tutte le sezioni, sceglie la sezione (Personal, NFT, Kibakorp, SanLevigo).
   Solo PERSONAL è a sfera. NFT, KIBAKORP e SANLEVIGO sono liste: a sinistra nomi e date, a destra il mini feed della voce scelta
   (passandoci sopra o cliccando). Voci e date: atelier_liste.py.
   Indirizzi: #nft, #nft/pcmag1c, #kibakorp/mk26 ... (i vecchi #pcmag1c e #flyers funzionano ancora).
   Il menu è solo testo (senza sfondo) sopra i riquadri; nella sua fascia le immagini non si cliccano: vale il menu.
   Sul menu, trascinando o con la rotellina, si cambia categoria: durante il gesto si muove solo il rettangolo blu (la scritta resta ferma); quando il cambio scatta
   scorre tutto il menu e la sfera si chiude girando, poi la nuova si apre.
   Le anteprime (nel formato del lavoro, all'80%; in hover diventano blu; col click si apre l'anteprima grande) stanno sulla superficie di una sfera che ruota piano e segue il mouse.
   Davanti: grandi e nitide; dietro: piccole e sfocate. Trascinando (mouse o dito) la giri, lasciandola va per inerzia.
   Passando su una: la sfera si ferma piano, al centro compare l'anteprima grande (nel suo formato) e in basso i dettagli.
   Niente pagine dei singoli artwork; i lavori di Work, cliccati, aprono la pagina del progetto. */
(() => {
  const root = document.querySelector('[data-sf]'); if (!root) return;
  const all = [...root.querySelectorAll('.sf-c')], lab = root.querySelector('.sf-lab'), big = root.querySelector('.sf-big');
  const btns = [...root.querySelectorAll('.sf-menu button')], nTxt = root.querySelector('.sf-n');
  btns.forEach(b => { b.innerHTML = `<span class="t">${b.innerHTML}</span>`; });   // la scritta in un suo elemento: sopra il rettangolo blu (::before)
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  // ---------- vista: sfera (predefinita) o piatta (le immagini in 2D, in un cerchio intorno al menu) ----------
  // l'icona sopra il menu mostra la vista che si ottiene cliccandola: un quadrato in vista sfera, un cerchio in vista piatta
  let flat = false, fm = 0, fmT = 0;                                     // fm: 0 sfera -> 1 piatta (animato)
  // due tasti distinti sopra la sfera: un quadrato blu piatto (vista piatta) e una sfera blu in 3D (vista a sfera), con la scritta "switch view"
  const mode = document.createElement('div');
  mode.className = 'sf-view';
  mode.innerHTML = '<i class="sf-va l" aria-hidden="true">→</i><button type="button" class="sf-vb" data-v="flat" aria-label="Flat view" title="Flat view">'
    + '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="0" y="0" width="20" height="20"/></svg></button>'
    + '<span class="sf-vl">switch view</span>'
    + '<button type="button" class="sf-vb" data-v="sphere" aria-label="Sphere view" title="Sphere view">'
    + '<svg viewBox="0 0 20 20" aria-hidden="true"><defs><radialGradient id="sfg" cx="36%" cy="32%" r="72%">'
    + '<stop offset="0" stop-color="#b9d0f5"/><stop offset=".38" stop-color="#4f86dc"/><stop offset=".8" stop-color="#2a5bab"/><stop offset="1" stop-color="#173c7a"/></radialGradient></defs>'
    + '<circle cx="10" cy="10" r="10" fill="url(#sfg)"/><ellipse cx="6.8" cy="5.8" rx="2.8" ry="1.8" fill="#fff" opacity=".55"/></svg></button>'
    + '<i class="sf-va r" aria-hidden="true">←</i>';                     // riga: → quadrato · switch view · sfera ←
  const vbs = [...mode.querySelectorAll('.sf-vb')];
  /* foto in alta risoluzione nella vista piatta: i riquadri lì sono più grandi, le miniature leggere (220 px) restano per la sfera.
     Si scaricano a poche per volta solo dei lavori della categoria aperta; tornando alla sfera si rimettono quelle leggere. */
  const hiQ = []; let hiBusy = 0;
  const hiPump = () => {
    while (hiBusy < 4 && hiQ.length) {
      const c = hiQ.shift(), im = c.querySelector('img'), hi = c.dataset.hi;
      if (!flat || !im || !hi || c._hi || !cards.includes(c)) continue;
      hiBusy++; const t = new Image(); t.decoding = 'async';
      t.onload = t.onerror = () => { hiBusy--; if (t.naturalWidth && flat && cards.includes(c) && !c._hi) { c._lo = im.getAttribute('src'); im.src = hi; c._hi = true; } hiPump(); };
      t.src = hi;
    }
  };
  const hiUp = () => { hiQ.length = 0; cards.forEach(c => { if (!c._hi && c.dataset.hi) hiQ.push(c); }); hiPump(); };
  const hiDown = keep => all.forEach(c => { if (c._hi && !(keep && keep(c))) { const im = c.querySelector('img'); if (im && c._lo) im.setAttribute('src', c._lo); c._hi = false; } });
  const setMode = f => { flat = f; root.classList.toggle('flat', f);
    vbs.forEach(b => { const on = (b.dataset.v === 'flat') === f; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (f) hiUp(); else setTimeout(() => { if (!flat) hiDown(); }, 1500); };
  setMode(false);
  mode.addEventListener('pointerdown', e => e.stopPropagation());
  mode.addEventListener('wheel', e => e.stopPropagation());
  vbs.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const f = b.dataset.v === 'flat'; if (f !== flat) { show(null, true); setMode(f); } }));
  root.appendChild(mode);
  let cards = [], P = [], N = 0, blurOf = [];
  let W, H, R, D, B, cx, cy, mt = 0, mh = 0, bandL = 0, bandR = 0;
  const btnAt = (x, y) => [...root.querySelectorAll('.sf-menu button')].find(b => {   // tasto del menu sotto il punto (solo quelli visibili)
    if (!b.classList.contains('on') && !b.classList.contains('nb') && !b.classList.contains('ft')) return false;
    const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  const inMenu = (x, y) => x >= cx + bandL - 6 && x <= cx + bandR + 6 && y >= mt - 8 && y <= mt + mh + 8;   // la fascia del menu (tasti visibili, con un po' di margine)
  root.addEventListener('pointermove', e => { const m = inMenu(e.clientX, e.clientY);
    root.classList.toggle('mz', m); root.classList.toggle('mzb', m && !!btnAt(e.clientX, e.clientY)); });
  const size = () => {
    all.forEach(c => { c._ow = 0; c._oh = 0; });                        // misure dei riquadri da rileggere
    W = root.clientWidth; H = root.clientHeight; cx = W / 2; mt = W < 720 ? 78 : 84; cy = (H + mt + 60) / 2;   // menu in alto; sfera al centro dello spazio sotto il menu e il tasto della vista
    const f = Math.min(1, .55 + N / 120);                               // sfere con pochi lavori: più piccole
    const Q = Math.min(W * .38, (H - mt - 60) * .37); R = Q * f; D = Q * 2.8;
    B = Math.max(32, Math.min(92, Math.min(W, H) * .07, R * Math.sqrt(4 * Math.PI / Math.max(N, 8)) * .55)) * (matchMedia('(hover: none)').matches ? .7 : 1);   // telefono: più piccoli
    root.style.setProperty('--b', B + 'px');
    const mn = root.querySelector('.sf-menu');                         // la barra delle categorie sta in alto
    if (mn) { mh = mn.offsetHeight; mn.style.top = mt + 'px'; mode.style.top = (mt + mh + 2) + 'px'; }   // "switch view" subito sotto, non segue la sfera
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
  // rotellina: ovunque nella pagina cambia categoria (sfera), come sul menu; la sfera si gira solo trascinando
  root.addEventListener('wheel', e => {
    e.preventDefault();
    const d = (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    menuWheel(d);                                                     // ovunque nella pagina la rotellina cambia categoria (non gira più la sfera)
  }, { passive: false });
  let intro = 1, iRate = 1.6, seed = [];                                // 0 -> 1: la sfera nuova si apre dal centro; seed: ritardo di ogni riquadro
  // entrata nella pagina (anche arrivando dalla home): la sfera sboccia piano, il menu centrale lampeggia (prima la scelta, poi le vicine)
  root.classList.add('enter'); setTimeout(() => root.classList.remove('enter'), 2400);

  // ---------- scelta della sfera ----------
  // sezioni a lista
  const panels = [...root.querySelectorAll('.sl')], hoverable = matchMedia('(hover: hover)').matches;
  let lst = null, sub = '';                                              // lst: lista aperta (null = sfera)
  const parse = h => { let [g, s] = decodeURIComponent(h.replace(/^#/, '')).split('/'); if (g === 'pcmag1c') { g = 'nft'; s = 'pcmag1c'; } if (g === 'flyers') g = 'kibakorp'; return [g, s || '']; };
  const vis = new IntersectionObserver(es => es.forEach(e => { const v = e.target;   // i video del feed girano solo quando si vedono
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { threshold: .15 });
  const item = c => {                                                    // un elemento del feed, nel formato vero del lavoro
    const b = document.createElement('button'), w = +c.dataset.w || 1, h = +c.dataset.h || 1;
    b.type = 'button'; b.className = 'sl-i'; b.style.aspectRatio = w + ' / ' + h; b.setAttribute('aria-label', c.dataset.title);
    const im = c.dataset.hi || c.querySelector('img').getAttribute('src'); let m;
    if (c.dataset.video === '1') { m = document.createElement('video'); m.muted = m.loop = m.playsInline = true; m.preload = 'none'; m.poster = im; m.dataset.src = c.dataset.full; vis.observe(m); }
    else { m = new Image(); m.loading = 'lazy'; m.decoding = 'async'; m.alt = ''; m.src = im; }
    const t = document.createElement('span'); t.textContent = c.dataset.title;
    b.append(m, t);
    b.addEventListener('click', e => { e.stopPropagation(); show(c, true); });
    return b;
  };
  const feed = () => {                                                   // colonne riempite dalla più corta: 1 lavoro = 1 colonna, tanti = 3
    const box = lst.querySelector('.sl-f'), cs = all.filter(c => c.dataset.g === lst.dataset.l && (c.dataset.s || '').split(' ').includes(sub));
    box.querySelectorAll('video').forEach(v => { vis.unobserve(v); v.pause(); });
    const low = cs.filter(c => c.dataset.low), top = low.length && low.length < cs.length ? cs.filter(c => !c.dataset.low) : cs;
    const n = top.length === 1 ? 1 : top.length > 12 ? 3 : 2, grid = (cs, n) => {
    const hs = Array(n).fill(0), cols = hs.map(() => { const d = document.createElement('div'); d.className = 'sl-c'; return d; });
    cs.forEach(c => { const i = hs.indexOf(Math.min(...hs)); hs[i] += (+c.dataset.h || 1) / (+c.dataset.w || 1); cols[i].append(item(c)); });
    return cols; };
    const cols = grid(top, n), exp = top !== cs;                          // exp: opera sopra, foto e video dell'esposizione sotto
    if (exp) { const d = document.createElement('div'); d.className = 'sl-low'; d.append(...grid(low, 2)); cols.push(d); }
    box.classList.toggle('exp', exp);
    if (n === 1) box.style.setProperty('--ar', ((+top[0].dataset.w || 1) / (+top[0].dataset.h || 1)).toFixed(4));
    box.classList.toggle('one', n === 1); box.replaceChildren(...cols); box.scrollTop = 0; lst.scrollTop = 0;
  };
  const open = (s, url) => {                                             // apre una voce della lista
    const bs = [...lst.querySelectorAll('.sl-a button')]; if (!bs.some(b => b.dataset.s === s)) s = bs[0].dataset.s;
    if (url) history.replaceState(null, '', '#' + lst.dataset.l + '/' + s);
    if (s === sub) return; sub = s;
    bs.forEach(b => { const on = b.dataset.s === s; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    lst.querySelectorAll('.sl-tx').forEach(x => { x.hidden = x.dataset.s !== s; });
    feed();
  };
  let hT = 0;
  panels.forEach(p => {
    p.querySelectorAll('.sl-a button').forEach(b => {
      if (hoverable) {                                                   // piccola attesa: andando verso il feed non si aprono le voci attraversate
        b.addEventListener('pointerenter', () => { clearTimeout(hT); hT = setTimeout(() => { if (lst === p) open(b.dataset.s, true); }, 110); });
        b.addEventListener('pointerleave', () => clearTimeout(hT));
      }
      b.addEventListener('click', () => { clearTimeout(hT); open(b.dataset.s, true); });
    });
    p.addEventListener('pointerdown', e => e.stopPropagation());
    p.addEventListener('click', e => { if (!hov) e.stopPropagation(); });
    p.addEventListener('wheel', e => { if (e.target.closest('.sl-f') || p.scrollHeight > p.clientHeight + 1) e.stopPropagation(); }, { passive: true });   // sul feed si scorre; fuori la rotellina cambia sezione
  });
  const pick = (g, first, s = '') => {
    if (!btns.some(b => b.dataset.g === g)) g = btns[0].dataset.g;
    show(null, true); clearTimeout(hT);
    if (lst) lst.querySelectorAll('video').forEach(v => v.pause());
    lst = panels.find(p => p.dataset.l === g) || null; sub = ''; panels.forEach(p => { p.hidden = p !== lst; }); root.classList.toggle('list', !!lst);
    btns.forEach(b => b.classList.toggle('on', b.dataset.g === g));
    cur = btns.findIndex(b => b.dataset.g === g); menuLayout(first);
    cards = lst ? [] : all.filter(c => c.dataset.g === g); N = cards.length;
    hiDown(c => cards.includes(c)); if (flat) hiUp();                  // vista piatta: foto alte della nuova categoria; le altre tornano leggere
    all.forEach(c => {
      const on = cards.includes(c); c.hidden = !on;
      const v = c.querySelector('video');
      if (v) { c._pl = false; v.pause(); }                             // i video partono solo davanti (nel ciclo di animazione)
    });
    P = cards.map((_, i) => { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * GOLD; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    blurOf = cards.map(() => -1);
    const tot = all.filter(c => c.dataset.g === g).length; nTxt.textContent = tot + (tot === 1 ? ' work' : ' works');
    seed = cards.map(() => Math.random());
    size(); intro = 0; iRate = first ? .42 : 1.6; vel = 0; amp = 0;                   // il giro automatico riparte da fermo
    if (!first) history.replaceState(null, '', '#' + g + (s ? '/' + s : ''));
    if (lst) open(s);
  };
  // ---------- menu a carosello: la categoria scelta al centro, una prima e una dopo (sfocate), le altre in trasparenza più in là ----------
  const menu = root.querySelector('.sf-menu');
  let cur = 0, swiped = false, mdrag = null, mOff = 0, pv = 0, pClose = 0, swT = 0;   // mOff: spostamento del riquadro blu durante il gesto; pv: quanto la sfera si è chiusa (-1..1)
  let pCur = null;                                                      // categoria al centro prima di questo cambio
  function menuLayout(instant) {
    const n = btns.length; let sh = pCur === null ? 0 : (cur - pCur + n) % n; if (sh > n / 2) sh -= n; pCur = cur;
    const gap = W < 720 ? 14 : 20, wa = btns[cur].offsetWidth;
    if (instant) menu.classList.add('still');
    btns.forEach((b, i) => {
      let r = (i - cur + n) % n; if (r > n / 2) r -= n;                 // posizione rispetto alla scelta: -2 -1 0 1 2 (in giro)
      const w = b.offsetWidth;
      let x = -wa / 2;
      if (r === 1) x = wa / 2 + gap;
      else if (r === -1) x = -wa / 2 - gap - w;
      else if (r > 1) x = wa / 2 + gap + btns[(cur + 1) % n].offsetWidth + gap;
      else if (r < -1) x = -wa / 2 - gap - btns[(cur - 1 + n) % n].offsetWidth - gap - w;
      const jump = !instant && b._r !== undefined && r !== b._r - sh; b._r = r;   // passa da un capo all'altro: riappare lì in dissolvenza, senza attraversare il menu
      if (jump) { b.style.transition = 'none'; b.style.opacity = '0'; }
      b.style.transform = `translateX(${x.toFixed(1)}px)`;
      b.style.setProperty('--mo', (r === 0 ? mOff : 0).toFixed(1) + 'px');   // durante il gesto si muove solo il rettangolo blu (::before), non la scritta
      const nc = x + w / 2;                                             // vicina: più il rettangolo le arriva sopra, più la sua scritta va verso il bianco
      const wf = Math.abs(r) === 1 && nc ? Math.max(0, Math.min(1, 1 - Math.abs(mOff - nc) / Math.abs(nc))) : 0;
      b.style.setProperty('--wf', wf.toFixed(3));
      b.classList.toggle('inv', wf < .02);                              // vicina ferma: scritta in inversione sulle immagini; sotto il rettangolo blu, bianca normale
      b.classList.toggle('nb', Math.abs(r) === 1);
      b.classList.toggle('ft', Math.abs(r) > 1);                        // le più lontane: si intravedono
      b.tabIndex = 0;
      if (jump) { b.offsetWidth; b.style.transition = ''; b.style.opacity = ''; }
      b.style.setProperty('--fd', r === 0 ? '0ms' : r === -1 ? '110ms' : '200ms');   // lampeggio d'entrata sfalsato
      b._x = x; b._w = w; b._h = b.offsetHeight;                           // per l'inversione: dove sta la scritta
      if (i === 0) bandL = bandR = 0;
      bandL = Math.min(bandL, x); bandR = Math.max(bandR, x + w);
    });
    if (n < 3) { bandL = -wa / 2; bandR = wa / 2; }
    menu.classList.toggle('drg', mOff !== 0);
    if (instant) { menu.offsetWidth; menu.classList.remove('still'); }
  }
  // cambio di categoria animato: il menu scorre subito, la vecchia sfera si chiude girando, poi la nuova si apre dal centro
  function go(g, d) {
    const i = btns.findIndex(b => b.dataset.g === g); mOff = 0;
    if (i < 0 || i === cur) { menuLayout(); return; }
    clearTimeout(swT); show(null, true);
    btns.forEach((b, j) => b.classList.toggle('on', j === i)); cur = i; menuLayout(); if (lst) lst.classList.add('bye');
    pClose = d || 1; swT = setTimeout(() => { pClose = 0; pv = 0; panels.forEach(p => p.classList.remove('bye')); pick(g); }, 240);
  }
  const step = d => go(btns[(cur + d + btns.length) % btns.length].dataset.g, d);
  btns.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (!swiped) go(b.dataset.g, btns.indexOf(b) > cur ? 1 : -1); swiped = false; }));
  // gesto sul menu (trascinamento o rotellina): fin dall'inizio il solo riquadro blu segue il dito / la rotellina;
  // oltre la soglia scatta il cambio (e si anima tutto il resto), sotto la soglia il riquadro torna a posto
  const TH = 46, MAXO = 150;
  const follow = d => { mOff = Math.sign(d) * MAXO * (1 - Math.exp(-Math.abs(d) / MAXO)); menuLayout(true); };   // un po' di resistenza
  const settle = d => { if (Math.abs(d) > TH) step(d < 0 ? 1 : -1); else { mOff = 0; menuLayout(); } };
  let wAcc = 0, wLock = false, wT = 0;
  function menuWheel(d) {
    clearTimeout(wT);
    wT = setTimeout(() => { if (!wLock) settle(-wAcc); wAcc = 0; wLock = false; }, 180);   // fine del gesto
    if (wLock) return;                                                  // un gesto = una categoria (anche con l'inerzia del trackpad)
    wAcc += d; follow(-wAcc);
    if (Math.abs(wAcc) > TH * 1.7) { wLock = true; step(wAcc > 0 ? 1 : -1); wAcc = 0; }
  }
  addEventListener('resize', () => menuLayout(true));
  document.fonts && document.fonts.ready.then(() => menuLayout(true));

  // ---------- trascinamento ----------
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    swiped = false;
    if (inMenu(e.clientX, e.clientY)) {                                 // sul menu: trascinando si cambia categoria
      mdrag = { x: e.clientX }; moved = false; return; }          // niente cattura: il click semplice resta sul tasto
    moved = false; if (flat || lst) return;                                     // vista piatta: niente da girare
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now() }; vel = 0;
    root.classList.add('grab');                                          // la cattura parte solo trascinando: un click semplice resta sull'immagine
  });
  root.addEventListener('pointermove', e => {
    mx = e.clientX / W; my = e.clientY / H;
    if (mdrag) { const d = e.clientX - mdrag.x; if (Math.abs(d) > 5) { swiped = moved = true; } if (swiped) follow(d); return; }
    if (!drag) return;
    const dx = e.clientX - drag.lx, now = performance.now();
    if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) { moved = true; show(null); try { root.setPointerCapture(e.pointerId); } catch (_) {} }
    if (!moved) return;
    turn(mul(Rx(-(e.movementY || 0) * .004), Ry(dx * .006)));         // la faccia davanti segue il mouse/dito in entrambi i versi
    vel = dx * .006 / Math.max(.008, (now - drag.t) / 1000); drag.lx = e.clientX; drag.t = now;
  });
  const up = e => { if (mdrag) { const d = e.clientX - mdrag.x; mdrag = null; if (swiped) settle(d); return; }
    if (!drag) return; if (performance.now() - drag.t > 120) vel = 0; drag = null; root.classList.remove('grab'); };   // fermo prima di lasciare: niente inerzia
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);

  // ---------- anteprima grande al centro, nel formato vero del lavoro ----------
  const fill = c => {
    const ar = (+c.dataset.w || 1) / (+c.dataset.h || 1);
    // grande: tutto lo spazio tra il menu in alto e i dettagli in basso
    let h = Math.min(H - 250, 1000) * (touch ? .72 : 1), w = h * ar;   // telefono: anteprima più piccola
    const mw = W * (W < 720 ? .66 : .74);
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
  // l'anteprima grande si apre col click (non più in hover); un secondo click la chiude (o apre il progetto, per Work)
  all.forEach(c => {
    c.addEventListener('click', e => {
      if (moved) return;
      if (inMenu(e.clientX, e.clientY)) { const mb = btnAt(e.clientX, e.clientY); if (mb) mb.click(); return; }   // nella zona del menu vince il menu: l'immagine non si apre
      if (hov !== c) { show(c, true); return; }                       // primo click: apre l'anteprima
      if (c.dataset.href) { location.href = c.dataset.href; return; } // Work: apre la pagina del progetto
      show(null, true);
    });
  });
  root.addEventListener('click', e => { if (!moved && !e.target.closest('.sf-c, .sf-menu')) show(null, true); });   // click fuori: chiude
  addEventListener('keydown', e => { if (e.key === 'Escape' && hov) show(null, true); });

  // ---------- vista piatta: riquadri impaccati intorno al centro, tutti a GAP px tra loro ----------
  // ogni riquadro va nel punto libero più vicino al centro, accostato a un riquadro già messo;
  // la grandezza si riduce finché il gruppo, più o meno rotondo, sta nello schermo. Ricalcolato solo se cambia qualcosa.
  const GAP = 10;
  // grandezza di ogni lavoro nella vista piatta (S, M, L, XL), da atelier_dimensioni.json (si sceglie in curatore/dimensioni.html)
  const SZ = { S: .7, M: 1, L: 1.5, XL: 2.1 }; let dims = {};
  fetch('atelier_dimensioni.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).then(j => { dims = j || {}; flKey = ''; }).catch(() => {});
  let flKey = '', flRes = { k: 1, p: [], s: [] };
  const ctrlBottom = () => mt + mh + 2 + (mode.offsetHeight || 32);   // fondo del tasto "switch view": fisso, poco sotto le categorie
  function flatLayout() {
    const key = [N, W, H, B, cards[0] && cards[0].dataset.g].join();
    if (key === flKey) return flRes;
    flKey = key;
    const mul = cards.map(c => SZ[dims[c.dataset.full]] || 1);
    const sz = cards.map((c, i) => [(c.offsetWidth || B) * mul[i], (c.offsetHeight || B) * mul[i]]);
    const ord = cards.map((_, i) => i).sort((a, b) => mul[b] - mul[a] || a - b);   // prima i grandi, al centro; poi gli altri
    const fixed = [];                                                    // menu e tasto della vista stanno sopra, fuori dalla composizione
    const maxW = W - 40, maxH = Math.min(H - 150, H - 16 - (ctrlBottom() + 14));   // spazio libero: sotto il tasto della vista fino al fondo dello schermo
    const area = sz.reduce((a, [w, h]) => a + w * h, 0) || 1;
    let k = Math.min(1.6, Math.sqrt(maxW * maxH * Math.PI / 4 * .8 / area)), out, BY = 0;
    for (let tries = 0; tries < 12; tries++, k *= .92) {
      const R = fixed.map(r => r.slice()); out = []; let bx = 0, by = 0;
      const ax = 1 / (maxW * maxW), ay = 1 / (maxH * maxH);              // il gruppo prende la forma dello schermo (ellisse), così riempie
      const free = (l, t, r, b) => R.every(q => l >= q[2] + GAP - .5 || r <= q[0] - GAP + .5 || t >= q[3] + GAP - .5 || b <= q[1] - GAP + .5);
      for (const i of ord) {
        const w = sz[i][0] * k, h = sz[i][1] * k; let best = null, bd = Infinity;
        const tryAt = (x, y) => { const d = x * x * ax + y * y * ay; if (d >= bd) return;
          if (free(x - w / 2, y - h / 2, x + w / 2, y + h / 2)) { bd = d; best = [x, y]; } };
        for (const q of R) {                                             // accostato a ogni lato di ogni riquadro già messo
          const ys = [0, q[1] + h / 2, q[3] - h / 2, (q[1] + q[3]) / 2].map(y => Math.max(q[1] - h / 2 + 1, Math.min(q[3] + h / 2 - 1, y)));
          const xs = [0, q[0] + w / 2, q[2] - w / 2, (q[0] + q[2]) / 2].map(x => Math.max(q[0] - w / 2 + 1, Math.min(q[2] + w / 2 - 1, x)));
          for (const y of ys) { tryAt(q[2] + GAP + w / 2, y); tryAt(q[0] - GAP - w / 2, y); }
          for (const x of xs) { tryAt(x, q[3] + GAP + h / 2); tryAt(x, q[1] - GAP - h / 2); }
        }
        if (!best) best = [0, 0];
        R.push([best[0] - w / 2, best[1] - h / 2, best[0] + w / 2, best[1] + h / 2]); out[i] = best;
        bx = Math.max(bx, Math.abs(best[0]) + w / 2); by = Math.max(by, Math.abs(best[1]) + h / 2);
      }
      BY = by; if (bx * 2 <= maxW && by * 2 <= maxH) break;
    }
    // le posizioni sono per riquadri in scala k: il riquadro in pagina ha già la sua misura (B), la scala la porta a k
    // se la composizione arriverebbe sotto il tasto della vista, scende tutta quanto basta
    return flRes = { k, p: out, s: mul.map(m => m * k), by: BY, sh: Math.max(0, ctrlBottom() + 14 + BY - cy) };
  }

  // ---------- linee blu in 3D: una per ogni lavoro, dal centro della sfera al centro del suo riquadro, passando dietro; girano con le immagini ----------
  // spesse 1 px, con i gradini di una griglia di LPX px, senza sfumature: restano appena pixelate.
  // 4 strati di profondità intercalati tra i riquadri: la parte dietro resta dietro alle immagini, quella davanti ci passa sopra
  const LPX = 1, LS = 4;   // LPX: grandezza dei gradini (2 = più pixelate)
  const lay = Array.from({ length: LS }, (_, k) => { const c = document.createElement('canvas'); c.className = 'sf-ln'; c.setAttribute('aria-hidden', 'true');
    c.style.zIndex = Math.round((k + .5) / LS * 1000); root.appendChild(c); return { c, x: c.getContext('2d') }; });
  const lcol = getComputedStyle(root).getPropertyValue('--acc').trim() || '#316ac5';
  // bagliore blu: nuvola di punti in 3D attorno al centro della sfera, gira con linee e immagini. Punti da 1 px, blu pieno o niente (come le linee):
  // fittissimi al centro (blu pieno), sempre più radi verso l'esterno; la forma ha punte e scanalature. Finisce circa a metà strada dalle immagini
  const PN = 20000, glow = document.createElement('canvas'), gx = glow.getContext('2d'); glow.className = 'sf-gl'; glow.setAttribute('aria-hidden', 'true'); root.appendChild(glow);
  const grgb = (h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)))((/^#[0-9a-f]{6}$/i.exec(lcol) || ['#316ac5'])[0]);
  const grnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(50051), gdir = () => { const y = grnd() * 2 - 1, a = grnd() * 6.28318, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q]; };
  const cloud = new Float32Array(PN * 3), cph = new Uint8Array(PN);      // direzione per portata massima, in raggi della sfera; cph: a quale delle 64 onde lente appartiene
  // ogni punto è in moto: scorre dal centro verso fuori (arrivato in fondo rinasce al centro) e intanto ondeggia per conto suo
  const cu = new Float32Array(PN), cs = new Float32Array(PN), cw = new Float32Array(PN), ca = new Float32Array(PN);   // cu, cs: punto di partenza e velocità del flusso; cw, ca: ritmo e fase dell'ondeggiare
  const SN = Float32Array.from({ length: 1024 }, (_, i) => Math.sin(i / 1024 * 6.28318)), PW = Float32Array.from({ length: 1025 }, (_, i) => Math.pow(i / 1024, 1.45));
  { const sp = Array.from({ length: 70 }, () => [...gdir(), 14 + grnd() * 110, .25 + .75 * grnd()]);   // punte: direzione, quanto sono strette, quanto sporgono
    for (let i = 0; i < PN; i++) { const [x, y, z] = gdir(); let e = 0, w = 0;
      for (let j = 0; j < sp.length; j++) { const s = sp[j], g = s[4] * Math.exp(s[3] * (x * s[0] + y * s[1] + z * s[2] - 1)); if (g > e) { e = g; w = j; } }
      const r = .5 * (.52 + .85 * e); cu[i] = grnd(); cs[i] = .025 + .06 * grnd(); cw[i] = (.12 + .22 * grnd()) * 1024; ca[i] = grnd() * 1024; cloud[i * 3] = x * r; cloud[i * 3 + 1] = y * r; cloud[i * 3 + 2] = z * r; cph[i] = w & 63; } }
  const WB = .03, gw = new Float32Array(64);                            // WB: ampiezza dell'ondeggiare, in raggi della sfera
  let gn = 0, gim = null, gpx = null, gv = -1;
  function drawGlow(now, V, Ri, vis) {
    const v = N > 0 && !lst ? vis : 0, s = reduce ? 0 : now / 1000;
    if (v !== gv) { gv = v; glow.style.opacity = v.toFixed(3); }
    if (!v) return;
    const h = Math.ceil(R * .86), n = h * 2 + 1;
    if (n !== gn) { gn = n; glow.width = glow.height = n; glow.style.width = glow.style.height = n + 'px'; gim = gx.createImageData(n, n); gpx = new Uint32Array(gim.data.buffer); }
    const tf = `translate(${Math.round(cx - n / 2)}px, ${Math.round(cy - n / 2)}px)`; if (glow._tf !== tf) glow.style.transform = glow._tf = tf;
    // tremolio lento e morbido: tutta la nuvola respira (periodi di circa 11 e 7 s) e ogni punta si allunga e si accorcia per conto suo
    const br = 1 + .05 * Math.sin(s * .57) + .035 * Math.sin(s * .91 + 1.7);
    for (let i = 0; i < 64; i++) gw[i] = Ri * v * (br + .07 * Math.sin(s * (.35 + (i % 7) * .09) + i * 2.4));
    const c = (grgb[2] << 16) | (grgb[1] << 8) | grgb[0], fr = ((255 << 24) | c) >>> 0, bk = ((150 << 24) | c) >>> 0, m = Math.min(PN, Math.round(R * R * .4));   // sfera piccola (telefono): meno punti
    gpx.fill(0);
    for (let i = 0; i < m; i++) {
      const u = (cu[i] + cs[i] * s) % 1, f = PW[(u * 1024) | 0], q = ca[i] + cw[i] * s, am = WB * (.35 + u);   // più lontano dal centro, più ampio l'ondeggiare
      const x = cloud[i * 3] * f + am * SN[q & 1023], y = cloud[i * 3 + 1] * f + am * SN[(q * 1.31 + 340) & 1023], z = cloud[i * 3 + 2] * f + am * SN[(q * .83 + 680) & 1023], g = gw[cph[i]], zz = (V[6] * x + V[7] * y + V[8] * z) * g, k = g * D / (D - zz);
      const o = (Math.round((V[3] * x + V[4] * y + V[5] * z) * k) + h) * n + Math.round((V[0] * x + V[1] * y + V[2] * z) * k) + h;
      if (o < 0 || o >= gpx.length) continue;
      if (zz >= 0) gpx[o] = fr; else if (!gpx[o]) gpx[o] = bk;           // i punti dietro sono più chiari: dà profondità
    }
    gx.putImageData(gim, 0, 0);
  }
  let lw = 0, lOn = true;
  function drawLines(V, Ri, vis) {
    const show = N > 0 && !lst && vis > .01;
    if (show !== lOn) { lOn = show; lay.forEach(l => { l.c.style.display = show ? '' : 'none'; }); }
    if (!show) return;
    const n = Math.ceil(R * 1.12 / LPX) * 2 + 1, h = n >> 1;
    if (n !== lw) { lw = n; lay.forEach(l => { l.c.width = l.c.height = n * LPX; l.c.style.width = l.c.style.height = n * LPX + 'px'; l.x.fillStyle = lcol; }); }
    const tf = `translate(${Math.round(cx - n * LPX / 2)}px, ${Math.round(cy - n * LPX / 2)}px)`;
    lay.forEach(l => { l.x.clearRect(0, 0, n * LPX, n * LPX); if (l.tf !== tf) l.c.style.transform = l.tf = tf; });
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = P[i], c = cards[i], L = Ri * vis;
      const x = (V[0] * x0 + V[1] * y0 + V[2] * z0) * L, y = (V[3] * x0 + V[4] * y0 + V[5] * z0) * L, z = (V[6] * x0 + V[7] * y0 + V[8] * z0) * L;
      const wa = 1 / D, wb = 1 / (D - z), sc = D * wb, bx = x * sc / LPX, by = y * sc / LPX;
      // la linea sta dietro al suo riquadro: si ferma appena dentro il bordo (quelli in fondo sono trasparenti, altrimenti si vedrebbe sopra)
      const hw = Math.max(0, (c._ow || (c._ow = c.offsetWidth)) * sc / 2 - 3) / LPX, hh = Math.max(0, (c._oh || (c._oh = c.offsetHeight)) * sc / 2 - 3) / LPX;
      const cut = 1 - Math.min(bx ? hw / Math.abs(bx) : 9, by ? hh / Math.abs(by) : 9);
      if (cut <= 0) continue;                                           // riquadro davanti al centro: copre tutta la linea
      const st = Math.max(1, Math.ceil(Math.max(Math.abs(bx), Math.abs(by)))), en = Math.floor(st * cut);
      const hz = Math.abs(bx) >= Math.abs(by); let pm = null, r0 = 0, r1 = 0, rq = 0, ral = 0;   // hz: più orizzontale che verticale; pm: riga del tratto in corso
      const put = () => { if (pm === null) return;
        const g = lay[rq].x, o = Math.min(r0, r1), w = Math.abs(r1 - r0) + LPX; g.globalAlpha = .25 + .75 * ral / 4;   // si schiarisce a gradini verso il fondo
        if (hz) g.fillRect(o, pm, w, 1); else g.fillRect(pm, o, 1, w); };
      for (let k = 0; k <= en; k++) {
        const u = k / st, X = Math.round(bx * u) + h, Y = Math.round(by * u) + h;
        if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
        const t = Math.max(0, Math.min(.999, ((D - 1 / (wa + (wb - wa) * u)) / R + 1) / 2));   // profondità del punto: 0 dietro, 1 davanti
        const q = (t * LS) | 0, al = Math.floor(t * 5), m = (hz ? Y : X) * LPX, a = (hz ? X : Y) * LPX;
        if (m !== pm || q !== rq || al !== ral) { put(); r0 = a; pm = m; rq = q; ral = al; }   // tratto dritto finito: si disegna in un colpo solo
        r1 = a;
      }
      put();
    }
  }

  // ---------- animazione ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    intro = Math.min(1, intro + dt * iRate); const ie = 1 - Math.pow(1 - intro, 3);
    spin += ((hov ? 0 : 1) - spin) * Math.min(1, dt * 4);              // passando su un lavoro la sfera si ferma piano
    if (!drag && vel) { turn(Ry(vel * dt)); vel *= Math.pow(.04, dt); if (Math.abs(vel) < .01) vel = 0; }   // inerzia dopo il trascinamento
    if (rvel) { turn(Ry(-rvel * dt)); rvel *= Math.pow(.08, dt); if (rvel < .01) rvel = 0; }               // inerzia della rotellina
    // giro automatico: lento, in senso orario sull'asse Y; parte da velocità zero
    if (!drag) amp = Math.min(1, amp + dt / 3.5);                       // da 0 a piena velocità in ~3,5 s
    if (!drag && !reduce) turn(Ry(-dt * .1 * spin * amp * amp * (1 - fmT)));   // giro lento in senso orario sull'asse Y (visto dall'alto)
    oy += (0 - oy) * Math.min(1, dt * 2.5);                             // il solo passaggio del mouse non muove più la sfera (solo il trascinamento)
    op += (0 - op) * Math.min(1, dt * 2.5);
    pv += (pClose - pv) * Math.min(1, dt * 14); const pa = Math.abs(pv);
    fmT = Math.max(0, Math.min(1, fmT + (flat ? dt : -dt) / (reduce ? .01 : 1.1)));   // transizione ~1,1 s
    // disposizione piatta: girasole in una corona tra il menu e un cerchio esterno; riquadri ridotti perché non si sovrappongano
    const FL = N && (fmT > 0 || flat) ? flatLayout() : null, kf = FL ? FL.k : 1;
    const me = fmT < .5 ? 4 * fmT ** 3 : 1 - (-2 * fmT + 2) ** 3 / 2;
    const V = mul(mul(Rx(touch ? 0 : op), Ry((touch ? 0 : oy) + (1 - ie) * 1.2 - pv * .9)), M), Ri = R * (.35 + .65 * ie) * (1 - .35 * pa);
    drawGlow(now, V, Ri, ie * (1 - me) * (1 - pa));
    drawLines(V, Ri, ie * (1 - me) * (1 - pa));                         // nella vista piatta e cambiando categoria si ritirano nel centro
    // vicine: quanta immagine passa dietro la scritta (0 sul fondo grigio, 1 coperta) -> la scritta va dal grigio al bianco, senza fusione
    const labs = btns.filter(b => b.classList.contains('nb') && b.classList.contains('inv')).map(b => ({ b, x0: W / 2 + b._x, x1: W / 2 + b._x + b._w, y0: mt, y1: mt + (b._h || 19), cov: 0 }));
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = P[i];
      const x1 = V[0] * x0 + V[1] * y0 + V[2] * z0, y2 = V[3] * x0 + V[4] * y0 + V[5] * z0, z2 = V[6] * x0 + V[7] * y0 + V[8] * z0;
      const z = z2 * Ri, s = D / (D - z), t = (z2 + 1) / 2;             // t: 0 dietro, 1 davanti
      const c = cards[i], on = c === hov;
      // ogni riquadro compare per conto suo, con un ritardo a caso: cresce, si mette a fuoco e si accende (organico, non tutti insieme)
      const ci = Math.min(1, Math.max(0, (intro - seed[i] * .55) / .45)), ce = 1 - Math.pow(1 - ci, 3);
      // ogni riquadro parte con un piccolo ritardo suo (organico); e: 0 sfera, 1 piatta
      const ei = Math.max(0, Math.min(1, (fmT - seed[i] * .3) / .7)), e = ei < .5 ? 4 * ei * ei * ei : 1 - Math.pow(-2 * ei + 2, 3) / 2;
      const sx = cx + x1 * Ri * s, sy = cy + y2 * Ri * s, fx = FL ? cx + FL.p[i][0] : sx, fy = FL ? cy + FL.sh + FL.p[i][1] : sy;
      const k = ((1 - e) * s + e * (FL ? FL.s[i] : 1) * ie) * (on ? 1.12 : 1) * (.55 + .45 * ce);
      const lift = Math.sin(e * Math.PI) * 18;                          // durante il passaggio i riquadri si sollevano appena
      c.style.transform = `translate3d(${(sx + (fx - sx) * e).toFixed(1)}px, ${(sy + (fy - sy) * e - lift).toFixed(1)}px, 0) translate(-50%, -50%) scale(${k.toFixed(3)})`;
      const kb = Math.round(k * 12) / 12; if (c._kb !== kb) { c._kb = kb; c.style.setProperty('--bd', (1 / Math.max(.3, kb)).toFixed(3) + 'px'); }   // bordo blu: sempre 1 px sullo schermo, qualunque sia la scala
      c.style.zIndex = on ? 2000 : e > .5 ? 1000 + i : Math.round(t * 1000);
      const bl = on || touch ? 0 : Math.round(((1 - e) * Math.pow(1 - t, 2) * 3.2 + (1 - ce) * 10) * 2) / 4;   // sfocatura leggera dietro (al massimo 1,5 px), più forte mentre compare
      if (bl !== blurOf[i]) { blurOf[i] = bl; c.style.filter = bl ? `blur(${bl}px)` : 'none'; }
      const op = .15 + .85 * Math.pow(t, 1.3);                          // davanti piena, in fondo quasi trasparente
      const opv = on ? 1 : ((1 - e) * op + e) * ce * (1 - .9 * pa);
      c.style.opacity = opv.toFixed(3);
      if (labs.length && opv > .25) {
        const X = sx + (fx - sx) * e, Y = sy + (fy - sy) * e - lift;
        const hw = (c._ow || (c._ow = c.offsetWidth)) * k / 2, hh = (c._oh || (c._oh = c.offsetHeight)) * k / 2;
        for (const L of labs) {
          const ox = Math.min(L.x1, X + hw) - Math.max(L.x0, X - hw), oy = Math.min(L.y1, Y + hh) - Math.max(L.y0, Y - hh);
          if (ox > 0 && oy > 0) L.cov = Math.max(L.cov, ox * oy / ((L.x1 - L.x0) * (L.y1 - L.y0)) * Math.min(1, opv * 1.3));
        }
      }
      c.classList.toggle('far', e < .5 && t < .32);                               // quelli in fondo non si possono prendere
      // miniature video: girano solo sulla metà davanti (meno lavoro per GPU e memoria); dietro restano ferme sull'ultimo fotogramma
      const v = c._v === undefined ? (c._v = c.querySelector('video')) : c._v;
      if (v) { const want = !touch && (fmT > .5 || (c._pl ? t > .4 : t > .5));
        if (want !== !!c._pl) { c._pl = want; if (want) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); } }
    }
    for (const L of labs) { const v = Math.min(1, L.cov * 1.6).toFixed(2); if (L.b._iv !== v) { L.b._iv = v; L.b.style.setProperty('--iv', v); } }
    btns.forEach(b => { if (!b.classList.contains('inv') && b._iv !== '0') { b._iv = '0'; b.style.setProperty('--iv', '0'); } });
    requestAnimationFrame(frame);
  }
  { const [g, s] = parse(location.hash); pick(g || 'personal', true, s); }
  addEventListener('hashchange', () => { const [g, s] = parse(location.hash); pick(g, false, s); });
  requestAnimationFrame(frame);
  // miniature video: ripartono se il browser le ferma (solo quelle della sfera aperta)
  all.forEach(c => { const v = c.querySelector('video'); if (v) v.addEventListener('pause', () => setTimeout(() => { if (!document.hidden && !c.hidden && c._pl) v.play().catch(() => {}); }, 300)); });
})();
