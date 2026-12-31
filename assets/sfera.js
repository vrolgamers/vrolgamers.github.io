/* Atelier: il menu delle categorie sta in alto a destra, in verticale: tutte le categorie, in ordine fisso, con la scelta nel riquadro blu.
   Su telefono e finestre strette resta in alto, in orizzontale. Uguale in tutte le sezioni, sceglie la sezione (Personal, NFT, Kibakorp, SanLevigo).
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
  const btns = [...root.querySelectorAll('.sf-menu button')];
  btns.forEach(b => { b.innerHTML = `<span class="t">${b.innerHTML}</span>`; });   // la scritta in un suo elemento: sopra il rettangolo blu (::before)
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  // vista piatta: non ha più un tasto (tolto "switch view"), resta sempre la sfera. Il codice è ancora qui: setMode(true) la riaccende
  let flat = false, fm = 0, fmT = 0;                                     // fm: 0 sfera -> 1 piatta (animato)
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
    if (f) hiUp(); else setTimeout(() => { if (!flat) hiDown(); }, 1500); };
  setMode(false);
  let cards = [], P = [], N = 0, blurOf = [];
  let W, H, R, D, B, cx, cy, mt = 0, mh = 0, bandL = 0, bandR = 0, side = false, pad = 18, mw = 0, XS = [];   // XS: dove comincia ogni categoria nella riga (computer)
  const ROW = 26.4; let TOP = 40, menuX = 0, navX = 0;                               // tendina: parte sotto la voce Atelier del menu in alto (menuX = suo bordo sinistro)
  const anchor = () => { const a = document.querySelector('.hd a[href$="personal.html"]'); if (!a) return; const r = a.getBoundingClientRect(), o = root.getBoundingClientRect(), p = parseFloat(getComputedStyle(a).paddingLeft) || 0;
    TOP = r.bottom - o.top + 27; navX = r.left - o.left + p - 7; };   // bordo della scritta Atelier
  // side: categorie tutte visibili in una riga orizzontale sotto la voce Atelier
  const btnAt = (x, y) => [...root.querySelectorAll('.sf-menu button')].find(b => {   // tasto del menu sotto il punto (solo quelli visibili)
    if (!b.classList.contains('on') && !b.classList.contains('nb') && !b.classList.contains('ft')) return false;
    const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  const solo = btns.length < 2;                                          // una sola sezione accesa: niente menu delle categorie (SPENTE in sfera.py)
  const inMenu = (x, y) => solo ? false : side ? x >= menuX - 4 && x <= menuX + mw + 4 && y >= TOP - 3 && y <= TOP + ROW + 3 : x >= W / 2 + bandL - 6 && x <= W / 2 + bandR + 6 && y >= mt - 8 && y <= mt + mh + 8;   // la fascia del menu (tasti visibili, con un po' di margine)
  root.addEventListener('pointermove', e => { const m = inMenu(e.clientX, e.clientY);
    root.classList.toggle('mz', m); root.classList.toggle('mzb', m && !!btnAt(e.clientX, e.clientY)); });
  const size = () => {
    all.forEach(c => { c._ow = 0; c._oh = 0; });                        // misure dei riquadri da rileggere
    W = root.clientWidth; H = root.clientHeight; cx = W / 2; side = W > 760 && matchMedia('(hover: hover)').matches; root.classList.toggle('side', side); root.classList.toggle('lat', W > 760); anchor();
    pad = root.querySelector('.sf-head').offsetLeft; mt = side ? 84 : 56; const top = side || solo ? mt : mt + 34; cy = matchMedia('(hover: none) and (max-width: 900px)').matches ? (H - 46) / 2 : (H + top) / 2;   // sfera al centro dello spazio libero
    const f = Math.min(1, .55 + N / 120);                               // sfere con pochi lavori: più piccole
    const Q = Math.min(W * .38, (H - top) * .37, side ? (W / 2 - 115) * 1.08 : 1e4); R = Q * f; D = Q * 2.8;
    B = Math.max(32, Math.min(92, Math.min(W, H) * .07, R * Math.sqrt(4 * Math.PI / Math.max(N, 8)) * .55)) * (matchMedia('(hover: none)').matches ? .7 : 1);   // telefono: più piccoli
    root.style.setProperty('--b', B + 'px');
    const mn = root.querySelector('.sf-menu');                         // computer: in riga sotto Atelier; altrimenti in alto al centro
    if (mn) { mh = mn.offsetHeight; mn.style.top = (side ? TOP + (ROW - mh) / 2 : mt) + 'px'; }
  };
  addEventListener('resize', () => { size(); if (hov) fill(hov); });
  // opera aperta: la sfera scivola a sinistra (rimpicciolendosi quanto basta per starci) e l'opera compare alla sua destra. Non su telefono e nelle liste
  const lat = () => W > 760 && !lst;
  let sft = 0, sf1 = 0, KS = 1;                                         // sft: 0 sfera al centro, 1 a sinistra; KS: scala della sfera
  const slideL = (dt, now) => {
    const to = hov && lat() ? 1 : 0, q = now ? 1 : Math.min(1, dt * 7);
    sf1 += (to - sf1) * q; sft += (sf1 - sft) * q; if (Math.abs(to - sft) < .0005) sft = sf1 = to;   // doppio inseguimento: parte e arriva morbido
    if (sft) { const m = cards.reduce((x, c) => Math.max(x, c._ow || 0), B) / 2;   // m: metà del riquadro più largo (le grandezze le sceglie l'utente)
      KS = 1 - sft * (1 - Math.min(1, (W * .28 - pad) / (R + m * .9))); } else KS = 1;
    cx = W / 2 - sft * W * .22;
  };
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
  // rotellina: nelle categorie a lista evidenzia i progetti uno alla volta; le categorie si cambiano solo col clic, la sfera si gira solo trascinando
  root.addEventListener('wheel', e => {
    e.preventDefault();
    const d = (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    listWheel(d);
  }, { passive: false });
  // apertura di Personal: T = secondi dall'apertura. Esplodono i punti dal centro, partono i raggi, poi le immagini si aprono con una maschera quadrata
  // dal loro centro. A 1,5 s le immagini sono complete; i punti continuano ad allargarsi rallentando e si fermano a 10 s
  const T_IMG = 1.5, T_PTS = 10;
  let T = 0, seed = [], tim = [];                                       // seed: ritardo a caso di ogni riquadro (vista piatta); tim: tempi di raggio e immagine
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
  // ordine e grandezze scelti in curatore/ordina.html (ordine.json); stesse formule di ordina.py
  const ORD = JSON.parse((document.getElementById('sf-ord') || {}).textContent || '{"o":{},"z":{}}');
  const centra = P => {   // le file che non riempiono la larghezza stanno al centro (uguale in ordina.py). P: [[x, y, s, h]]
   const E = 1e-6, ro = v => Math.round(v * 1e4), move = (g, m) => { const a = Math.min(...g.map(p => p[0])), b = Math.max(...g.map(p => p[0] + p[2])); let l = 0, r = 24;
     for (const q of P) { if (g.includes(q) || !g.some(p => p[1] < q[1] + q[3] - E && q[1] < p[1] + p[3] - E)) continue;
       if (q[0] + q[2] <= a + E) l = Math.max(l, q[0] + q[2]); else if (q[0] >= b - E) r = Math.min(r, q[0]); else return; }
     const d = (l + r - a - b) / 2; if (Math.abs(d) >= m - E) g.forEach(p => { p[0] += d; }); };   // dentro una fascia i vuoti piccoli restano: colonne allineate
   const fa = [], fi = []; let end = -1;
   [...P].sort((a, b) => a[1] - b[1]).forEach(p => { if (!fa.length || p[1] >= end - E) fa.push([]); fa[fa.length - 1].push(p); end = Math.max(end, p[1] + p[3]); });
   [...P].sort((a, b) => ro(a[1]) - ro(b[1]) || a[0] - b[0]).forEach(p => { const f = fi[fi.length - 1], u = f && f[f.length - 1];
     if (u && Math.abs(u[1] - p[1]) < 1e-4 && Math.abs(u[0] + u[2] - p[0]) < 1e-4) f.push(p); else fi.push([p]); });
   fa.forEach(g => move(g, 0)); fi.forEach(g => move(g, 1)); return P; };
  const board = (cs, z) => {                                             // griglia di 24 colonne: ognuno va nel punto più in alto dove entra
    const d = document.createElement('div'), bs = cs.map(item); d.className = 'board';
    [['', z], ['m', c => z(c) <= 12 ? 12 : 24]].forEach(([p, w]) => {      // 'm': su telefono ognuno è largo mezzo schermo o tutto
      const H = Array(24).fill(0), ps = cs.map(c => {
        const s = Math.min(24, w(c)), h = s * (+c.dataset.h || 1) / (+c.dataset.w || 1); let bx = 0, by = Infinity;
        for (let x = 0; x <= 24 - s; x++) { const y = Math.max(...H.slice(x, x + s)); if (y < by - 1.5) { by = y; bx = x; } }
        by = Math.max(...H.filter(v => v <= by + 1.5)); H.fill(by + h, bx, bx + s); return [bx, by, s, h]; }), tot = Math.max(...H), v = (e, k, n) => e.style.setProperty('--' + p + k, n);
      centra(ps); v(d, 'ar', 24 / tot);
      ps.forEach(([x, y, s, h], i) => { v(bs[i], 'x', x / 24); v(bs[i], 'y', y / tot); v(bs[i], 'w', s / 24); v(bs[i], 'h', h / tot); });
    });
    bs.forEach(b => { b.style.aspectRatio = ''; }); d.append(...bs); return d;
  };
  let fX = null;                                                         // dove sta andando la fila dei contenuti (rotellina)
  const filaWheel = (box, d) => {                                        // la rotellina fa scorrere la fila in orizzontale, con un movimento morbido
    const go = fX === null; fX = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, (go ? box.scrollLeft : fX) + d)); if (!go) return;
    let x = box.scrollLeft, t0 = performance.now();
    const f = t => { if (fX === null) return; x += (fX - x) * Math.min(1, (t - t0) / 1000 * 12); t0 = t; box.scrollLeft = x; if (Math.abs(fX - x) < .6) { box.scrollLeft = fX; fX = null; } else requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  let eraL = null; addEventListener('resize', () => { const l = root.clientWidth > 760; if (eraL !== null && l !== eraL && lst) { W = root.clientWidth; feed(); } eraL = l; });
  // appena si apre una voce la fila scorre piano da sola, avanti e indietro, per far capire che si può scorrere; si ferma al primo tocco, trascinamento o rotellina
  let va = 0;                                                            // numero del giro automatico in corso (0 = fermo)
  let giro = 0;
  const filaVa = box => {
    va = 0; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const me = va = ++giro, p = lst; let x = 0, dir = 1, v = 0, wait = .7, t0 = performance.now();
    const f = t => {
      if (va !== me || lst !== p) return;
      const dt = Math.min(.05, (t - t0) / 1000), mx = box.scrollWidth - box.clientWidth; t0 = t;
      if (!hov && mx > 4) {
        if (wait > 0) wait -= dt;
        else { v = Math.min(1, v + dt / 1.2); x += dir * 32 * v * dt;    // 32 px al secondo, partendo da fermo
          if (x >= mx || x <= 0) { x = Math.max(0, Math.min(mx, x)); dir = x > 0 ? -1 : 1; v = 0; wait = 1; }
          box.scrollLeft = x; }
      }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };
  // trascinare la fila col mouse (col dito scorre già da sé), con un po' di inerzia; dopo un trascinamento il click non apre l'opera
  const filaDrag = box => {
    let d = null, tira = false;
    box.addEventListener('pointerdown', e => {
      va = 0; fX = null; tira = false; if (e.pointerType !== 'mouse' || e.button !== 0 || box.scrollWidth <= box.clientWidth + 1) return;
      const r = box.getBoundingClientRect(); if (e.clientY > r.top + box.clientHeight) return;   // sulla barra di scorrimento
      d = { x: e.clientX, s: box.scrollLeft, lx: e.clientX, t: performance.now(), v: 0 };
    });
    box.addEventListener('pointermove', e => {
      if (!d) return; if (!(e.buttons & 1)) { d = null; box.classList.remove('tira'); return; }
      if (!tira && Math.abs(e.clientX - d.x) > 5) { tira = true; box.classList.add('tira'); try { box.setPointerCapture(e.pointerId); } catch (_) {} }
      if (!tira) return;
      const n = performance.now(); d.v = d.v * .6 + (d.lx - e.clientX) / Math.max(8, n - d.t) * .4; d.lx = e.clientX; d.t = n;
      box.scrollLeft = d.s + d.x - e.clientX;
    });
    const su = () => { if (!d) return; const v = performance.now() - d.t > 100 ? 0 : d.v; d = null; box.classList.remove('tira'); if (tira && Math.abs(v) > .05) filaWheel(box, v * 260); };
    box.addEventListener('pointerup', su); box.addEventListener('pointercancel', su);
    box.addEventListener('dragstart', e => e.preventDefault());
    box.addEventListener('click', e => { if (tira) { tira = false; e.preventDefault(); e.stopPropagation(); } }, true);
  };
  const feed = () => {
    const box = lst.querySelector('.sl-f'), cs = all.filter(c => c.dataset.g === lst.dataset.l && (c.dataset.s || '').split(' ').includes(sub));
    box.querySelectorAll('video').forEach(v => { vis.unobserve(v); v.pause(); });
    const key = lst.dataset.l + '/' + sub, od = ORD.o[key];
    box.classList.add('fila'); fX = null; box.classList.toggle('quarti', sub === 'pcmag1c');   // pcmag1c: immagini a un quarto, su quattro righe
    // una fila sola in basso, tutti alti uguale, nell'ordine scelto (le grandezze di ordine.json qui non contano)
    const at = c => { const i = od ? od.indexOf(c.dataset.full) : -1; return i < 0 ? 1e6 + (c.dataset.low ? 1 : 0) : i; };
    box.replaceChildren(...[...cs].sort((a, b) => at(a) - at(b)).map(item)); box.scrollLeft = 0; box.scrollTop = 0; lst.scrollTop = 0; filaVa(box);
  };
  const open = (s, url) => {                                             // apre una voce della lista
    const bs = [...lst.querySelectorAll('.sl-a button')]; if (!bs.some(b => b.dataset.s === s)) s = bs[0].dataset.s;
    if (url) history.replaceState(null, '', '#' + lst.dataset.l + '/' + s);
    if (s === sub) return; sub = s;
    bs.forEach(b => { const on = b.dataset.s === s; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    lst.querySelectorAll('.sl-tx').forEach(x => { x.hidden = x.dataset.s !== s; });
    feed();
  };
  let hT = 0, wAcc = 0, wLast = -1e9, wStep = -1e9;
  function listWheel(d) {                                                // uno scatto di rotellina = un progetto; in fondo e in cima si ferma
    if (!lst || hov) return;
    const now = performance.now(); if (now - wLast > 220 || d * wAcc < 0) wAcc = 0; wLast = now;
    wAcc += d; if (Math.abs(wAcc) < 40 || now - wStep < 130) return;     // 130 ms: con il trackpad non ne salta
    const bs = [...lst.querySelectorAll('.sl-a button')], b = bs[bs.findIndex(x => x.dataset.s === sub) + Math.sign(wAcc)];
    wAcc = 0; wStep = now; clearTimeout(hT); if (!b) return;
    open(b.dataset.s, true);
    const u = b.closest('ul'), r = b.getBoundingClientRect(), o = u.getBoundingClientRect();   // lista che scorre dentro il suo spazio: la voce resta in vista
    if (r.bottom > o.bottom) u.scrollTop += r.bottom - o.bottom; else if (r.top < o.top) u.scrollTop -= o.top - r.top;
  }
  panels.forEach(p => {
    p.querySelectorAll('.sl-a button').forEach(b => {
      if (hoverable) {                                                   // piccola attesa: andando verso il feed non si aprono le voci attraversate
        b.addEventListener('pointerenter', () => { clearTimeout(hT); if (performance.now() - wLast < 300) return; hT = setTimeout(() => { if (lst === p) open(b.dataset.s, true); }, 110); });
        b.addEventListener('pointerleave', () => clearTimeout(hT));
      }
      b.addEventListener('click', () => { clearTimeout(hT); open(b.dataset.s, true); });
    });
    p.addEventListener('pointerdown', e => e.stopPropagation()); filaDrag(p.querySelector('.sl-f'));
    p.addEventListener('click', e => { if (!hov) e.stopPropagation(); });
    p.addEventListener('wheel', e => {
      if (W <= 760) { if (e.target.closest('.sl-f')) va = 0; if (p.scrollHeight > p.clientHeight + 1) e.stopPropagation(); return; }
      const f = e.target.closest('.sl-f');                               // sui contenuti scorre la fila; altrove si passa da un progetto all'altro
      if (f && f.scrollWidth > f.clientWidth + 1) { e.preventDefault(); e.stopPropagation(); va = 0; filaWheel(f, (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1)); }
      else if (e.target.closest('.sl-b') && p.scrollHeight > p.clientHeight + 1) e.stopPropagation();   // schermo basso: dal testo si scorre la pagina
    }, { passive: false });
  });
  const pick = (g, first, s = '') => {
    if (!btns.some(b => b.dataset.g === g)) g = btns[0].dataset.g;
    show(null, true); clearTimeout(hT);
    if (lst) lst.querySelectorAll('video').forEach(v => v.pause());
    lst = panels.find(p => p.dataset.l === g) || null; sub = ''; panels.forEach(p => { p.hidden = p !== lst; }); root.classList.toggle('list', !!lst);
    btns.forEach(b => b.classList.toggle('on', b.dataset.g === g));
    cur = btns.findIndex(b => b.dataset.g === g); menuLayout(first);
    cards = lst ? [] : all.filter(c => c.dataset.g === g); N = cards.length;
    for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [cards[i], cards[j]] = [cards[j], cards[i]]; }   // opere mescolate a ogni apertura (richiesta dell'utente)
    hiDown(c => cards.includes(c)); if (flat) hiUp();                  // vista piatta: foto alte della nuova categoria; le altre tornano leggere
    all.forEach(c => {
      const on = cards.includes(c); c.hidden = !on;
      const v = c.querySelector('video');
      if (v) { c._pl = false; v.pause(); }                             // i video partono solo davanti (nel ciclo di animazione)
    });
    P = cards.map((_, i) => { const y = (i + .5) / N * 2 - 1, r = Math.sqrt(1 - y * y), a = i * GOLD; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    blurOf = cards.map(() => -1);
    seed = cards.map(() => Math.random());
    tim = cards.map(() => { const a = Math.random() * .1, d = .5 + Math.random() * .3, b = a + d * .85;   // raggio: parte ad a, dura d; l'immagine si apre quando il raggio sta arrivando
      return { a, d, b, e: Math.min(T_IMG - b, .6 + Math.random() * .16) }; });
    if (tim.length) { const l = tim.reduce((x, y) => x.b + x.e > y.b + y.e ? x : y); l.e = T_IMG - l.b; }   // l'ultima finisce esattamente a T_IMG
    size(); eraL = W > 760; T = 0; vel = 0; amp = 0;                   // il giro automatico riparte da fermo
    if (!first && !solo) history.replaceState(null, '', '#' + g + (s ? '/' + s : ''));
    if (lst) open(s);
  };
  // ---------- menu a carosello: la categoria scelta al centro, una prima e una dopo (sfocate), le altre in trasparenza più in là ----------
  const menu = root.querySelector('.sf-menu');
  let cur = 0, swiped = false, mdrag = null, mOff = 0, pv = 0, pClose = 0, swT = 0;   // mOff: spostamento del riquadro blu durante il gesto; pv: quanto la sfera si è chiusa (-1..1)
  // con 4 categorie la più lontana è una sola e sta a destra: una sua copia (gh) si intravede anche a sinistra, così la barra è simmetrica
  const gh = btns.length === 4 ? document.createElement('button') : null; let gb = null, gX = 0, dir = 0;   // gb: categoria copiata; gX: dove sta; dir: verso dell'ultimo cambio
  if (gh) { gh.type = 'button'; gh.className = 'ft'; gh.tabIndex = -1; gh.setAttribute('aria-hidden', 'true'); menu.appendChild(gh);
    gh.addEventListener('click', e => { e.stopPropagation(); if (!swiped && gb) go(gb.dataset.g, -1); swiped = false; }); }
  let pCur = null;                                                      // categoria al centro prima di questo cambio
  function menuLayout(instant) {
    const n = btns.length; let sh = pCur === null ? 0 : (cur - pCur + n) % n; if (sh > n / 2 || (sh === n / 2 && dir < 0)) sh -= n; pCur = cur;
    const old = btns.map(b => ({ r: b._r, tf: b._tf })), oG = gb, oX = gX;
    const gap = W < 720 ? 14 : 20, wa = btns[cur].offsetWidth;
    if (side) {                                                         // riga sotto Atelier: parte dalla voce del menu, o più a sinistra se a destra non ci sta
      XS = []; mw = 0; btns.forEach(b => { XS.push(mw); mw += b.offsetWidth + 6; }); mw -= 6;
      menuX = Math.max(pad - 7, Math.min(navX, W - pad + 7 - mw)); root.style.setProperty('--ax', menuX.toFixed(1) + 'px'); }
    const at = (i, x) => side ? `translateX(${XS[i].toFixed(1)}px)` : `translateX(${x.toFixed(1)}px)`;   // computer: ogni categoria ha il suo posto fisso
    if (instant) menu.classList.add('still');
    btns.forEach((b, i) => {
      let r = (i - cur + n) % n; if (r > n / 2) r -= n; if (side) r = i - cur;                  // posizione rispetto alla scelta: -2 -1 0 1 2 (in giro)
      const w = b.offsetWidth;
      let x = -wa / 2;
      if (r === 1) x = wa / 2 + gap;
      else if (r === -1) x = -wa / 2 - gap - w;
      else if (r > 1) x = wa / 2 + gap + btns[(cur + 1) % n].offsetWidth + gap;
      else if (r < -1) x = -wa / 2 - gap - btns[(cur - 1 + n) % n].offsetWidth - gap - w;
      const jump = !side && !instant && b._r !== undefined && r !== b._r - sh; b._r = r;   // passa da un capo all'altro: riappare lì, senza attraversare il menu
      if (jump) { b.style.transition = 'none';
        if (sh < 0 && b === oG) { b.style.transform = oX; b.style.opacity = '.2'; b.offsetWidth; b.style.transition = ''; b.style.opacity = ''; }   // entra dal lato dove stava la sua copia
        else b.style.opacity = '0'; }
      b.style.transform = b._tf = at(i, x);
      b.style.setProperty('--mo', (r === 0 ? mOff : 0).toFixed(1) + 'px');   // durante il gesto si muove solo il rettangolo blu (::before), non la scritta
      const nc = side ? XS[i] + w / 2 - XS[cur] - wa / 2 : x + w / 2;                            // vicina: più il rettangolo le arriva sopra, più la sua scritta va verso il bianco
      const wf = Math.abs(r) === 1 && nc ? Math.max(0, Math.min(1, 1 - Math.abs(mOff - nc) / Math.abs(nc))) : 0;
      b.style.setProperty('--wf', wf.toFixed(3));
      b.classList.toggle('inv', wf < .02);                              // vicina ferma: scritta in inversione sulle immagini; sotto il rettangolo blu, bianca normale
      b.classList.toggle('nb', side ? r !== 0 : Math.abs(r) === 1);
      b.classList.toggle('ft', !side && Math.abs(r) > 1);                        // le più lontane
      b.tabIndex = 0;
      if (jump && b.style.opacity === '0') { b.offsetWidth; b.style.transition = ''; b.style.opacity = ''; }
      b.style.setProperty('--fd', side ? i * 90 + 'ms' : r === 0 ? '0ms' : r === -1 ? '110ms' : '200ms');   // lampeggio d'entrata sfalsato
      b._h = b.offsetHeight; b._w = w;                                   // per l'inversione: dove sta la scritta
      b._x = side ? menuX - W / 2 + XS[i] : x; b._y = side ? TOP + (ROW - mh) / 2 : mt;
      if (i === 0) bandL = bandR = 0;
      bandL = Math.min(bandL, x); bandR = Math.max(bandR, x + w);
    });
    if (gh) gh.hidden = side;
    if (gh && !side) {                                                  // la copia a sinistra
      const b = btns[(cur + 2) % 4], l = btns[(cur + 3) % 4], x = l._x - gap - b._w, o = old[btns.indexOf(b)]; gX = at(0, x);
      bandL = Math.min(bandL, x);
      if (b !== oG) {
        const from = sh > 0 && o.r < 0;                                  // era la vicina da questo lato: la copia parte da lì e scivola fuori; altrimenti appare al suo posto
        gb = b; gh.innerHTML = b.innerHTML; gh.style.transition = 'none'; gh.style.opacity = from ? '.5' : '0';
        gh.style.transform = from ? o.tf : gX; gh.offsetWidth; gh.style.transition = ''; gh.style.opacity = ''; }
      gh.style.transform = gX;
    }
    if (n < 3) { bandL = -wa / 2; bandR = wa / 2; }
    menu.classList.toggle('drg', mOff !== 0);
    if (instant) { menu.offsetWidth; menu.classList.remove('still'); }
  }
  // cambio di categoria animato: il menu scorre subito, la vecchia sfera si chiude girando, poi la nuova si apre dal centro
  function go(g, d) {
    const i = btns.findIndex(b => b.dataset.g === g); mOff = 0;
    if (i < 0 || i === cur) { menuLayout(); return; }
    clearTimeout(swT); show(null, true); dir = d || 1;
    btns.forEach((b, j) => b.classList.toggle('on', j === i)); cur = i; menuLayout(); if (lst) lst.classList.add('bye');
    pClose = d || 1; swT = setTimeout(() => { pClose = 0; pv = 0; panels.forEach(p => p.classList.remove('bye')); pick(g); }, 240);
  }
  const step = d => go(btns[(cur + d + btns.length) % btns.length].dataset.g, d);
  btns.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (!swiped) go(b.dataset.g, b._r > 0 ? 1 : -1); swiped = false; }));
  // gesto sul menu (trascinamento o rotellina): fin dall'inizio il solo riquadro blu segue il dito / la rotellina;
  // oltre la soglia scatta il cambio (e si anima tutto il resto), sotto la soglia il riquadro torna a posto
  const TH = 46, MAXO = 150;
  const follow = d => { const m = side ? 80 : MAXO; mOff = Math.sign(d) * m * (1 - Math.exp(-Math.abs(d) / m)); menuLayout(true); };   // un po' di resistenza
  const settle = d => { if (Math.abs(d) > TH) step((d < 0) !== side ? 1 : -1); else { mOff = 0; menuLayout(); } };
  addEventListener('resize', () => menuLayout(true));
  document.fonts && document.fonts.ready.then(() => menuLayout(true));

  // ---------- due dita (telefono): allargando la sfera si ingrandisce, ruotando le dita gira su se stessa, spostandole insieme rotola ----------
  // ZM: ingrandimento attuale, zT: dove sta andando. Stringendo sotto la misura normale, al rilascio torna normale; vz: inerzia della rotazione
  const dita = new Map(), ZMAX = 2.6; let pin = null, ZM = 1, zT = 1, vz = 0, nit = false;
  const due = () => { const [a, b] = [...dita.values()]; return { d: Math.max(20, Math.hypot(b[0] - a[0], b[1] - a[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  const nitide = () => { if (nit) return; nit = true; root.querySelectorAll('source:not([data-an])').forEach(s => { s.srcset = s.parentNode.querySelector('img').getAttribute('src'); }); };   // ingrandita: miniature più nitide, solo da qui in poi
  root.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || flat || lst) return;
    if (e.isPrimary) dita.clear();
    dita.set(e.pointerId, [e.clientX, e.clientY]);
    if (dita.size === 2) { pin = { ...due(), z: zT, t: performance.now() }; pin.d0 = pin.d; vel = vz = 0; moved = true; drag = null; root.classList.remove('grab'); show(null, true); }
  });
  addEventListener('pointermove', e => {
    if (!dita.has(e.pointerId)) return; dita.set(e.pointerId, [e.clientX, e.clientY]); if (!pin || dita.size < 2) return;
    const q = due(), now = performance.now(); let da = q.a - pin.a; if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
    zT = Math.max(.6, Math.min(ZMAX, pin.z * q.d / pin.d0)); if (zT > 1.5) nitide();
    turn(mul(mul(Rx(-(q.y - pin.y) * .006 / zT), Ry((q.x - pin.x) * .006 / zT)), Rz(da)));
    vz = vz * .7 + .3 * da / Math.max(.008, (now - pin.t) / 1000); Object.assign(pin, { a: q.a, x: q.x, y: q.y, t: now });
  });
  const giuDita = e => {
    if (!dita.delete(e.pointerId) || !pin || dita.size > 1) return;
    if (performance.now() - pin.t > 120) vz = 0; vz = Math.max(-6, Math.min(6, vz)); pin = null; if (zT < 1) zT = 1;
    const r = [...dita.values()][0]; if (r) drag = { x: r[0], y: r[1], lx: r[0], t: performance.now() };   // resta un dito: continua a girare la sfera
  };
  addEventListener('pointerup', giuDita); addEventListener('pointercancel', giuDita);

  // ---------- trascinamento ----------
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0 || pin) return;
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
    if (!drag || pin) return;
    const dx = (e.clientX - drag.lx) / Math.max(1, ZM), now = performance.now();
    if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) { moved = true; if (!lat()) show(null); try { root.setPointerCapture(e.pointerId); } catch (_) {} }
    if (!moved) return;
    turn(mul(Rx(-(e.movementY || 0) * .004 / Math.max(1, ZM)), Ry(dx * .006)));         // la faccia davanti segue il mouse/dito in entrambi i versi
    vel = dx * .006 / Math.max(.008, (now - drag.t) / 1000); drag.lx = e.clientX; drag.t = now;
  });
  const up = e => { if (mdrag) { const d = e.clientX - mdrag.x; mdrag = null; if (swiped) settle(d); return; }
    if (!drag) return; if (performance.now() - drag.t > 120) vel = 0; drag = null; root.classList.remove('grab'); };   // fermo prima di lasciare: niente inerzia
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);

  // ---------- anteprima grande al centro, nel formato vero del lavoro ----------
  const fill = c => {
    const ar = (+c.dataset.w || 1) / (+c.dataset.h || 1);
    // grande: tutto lo spazio tra il menu in alto e i dettagli in basso
    const low = c.dataset.txt ? 330 : 250;                               // con il testo sotto serve più spazio
    let h = Math.min(H - low, 1000) * (touch ? .72 : 1), w = h * ar;   // telefono: anteprima più piccola
    const mw = W * (W < 720 ? .66 : .74);
    if (w > mw) { w = mw; h = w / ar; }
    const L = lat();                                                     // accanto alla sfera: tutto lo spazio a destra
    if (L) { const x0 = W * .57, a = W - pad - x0; h = Math.min(H - low, 1000); w = h * ar; if (w > a) { w = a; h = w / ar; } root.style.setProperty('--ox', (x0 + a / 2).toFixed(1) + 'px'); }
    else root.style.removeProperty('--ox');
    big.style.width = w + 'px'; big.style.height = h + 'px';
    root.style.setProperty('--bw', w + 'px'); root.style.setProperty('--bh', h + 'px');   // titolo e dettagli sotto il bordo dell'anteprima
    let m;
    if (c.dataset.video === '1') { m = document.createElement('video'); m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = true;
      m.poster = c.querySelector('img').src; m.src = c.dataset.full;
      if (c.dataset.long) {                                              // video intero: audio e comandi, si chiude cliccando fuori
        m.muted = m.loop = false; m.controls = true; m.style.cursor = 'default';
        ['click', 'pointerdown', 'pointerup', 'wheel'].forEach(k => m.addEventListener(k, e => e.stopPropagation()));
        m.play().catch(() => {});
      } }
    else { m = new Image(); m.src = c.querySelector('img').src; const full = new Image(); full.onload = () => { if (m.isConnected) m.src = full.src; }; full.src = c.dataset.full; }
    big.replaceChildren(m); if (hov && L && !matchMedia('(prefers-reduced-motion: reduce)').matches) m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });   // da un'opera all'altra: dissolvenza
    lab.querySelector('b').textContent = c.dataset.title;
    lab.querySelector('span').textContent = c.dataset.sub;
    // opere delle sezioni nascoste: tag cliccabile che porta alla loro pagina (PAGINE in sfera.py)
    lab.querySelectorAll('.sf-tag').forEach(e => e.remove());             // e, se c'è, il link al video intero (link in atelier_liste.py)
    for (const [n, h, fuori] of [[c.dataset.tag, c.dataset.tagh], [c.dataset.linkn, c.dataset.link, 1]]) if (n) { const a = document.createElement('a'); a.className = 'sf-tag'; a.href = h; a.textContent = n + ' →'; if (fuori) { a.target = '_blank'; a.rel = 'noopener'; }
      ['click', 'pointerdown', 'pointerup'].forEach(k => a.addEventListener(k, e => e.stopPropagation())); lab.append(a); }
    const li = lab.querySelector('i'); if (c.dataset.txt) li.innerHTML = c.dataset.txt; else li.textContent = c.dataset.credit || '';   // txt: testo della serata (KIBAKORP), in due lingue
  };
  // telefono: caricata la sfera, le opere video prendono una alla volta la loro immagine animata (primi 5 secondi, pochi KB)
  if (matchMedia('(hover: none) and (max-width: 900px)').matches) {
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, q = [...root.querySelectorAll('source[data-an]')].filter(s => !calmo || !/\.webp/.test(s.dataset.an))
      .sort((a, b) => /\.webp/.test(a.dataset.an) - /\.webp/.test(b.dataset.an));   // prima le immagini nitide delle opere importanti, poi le animazioni
    const una = () => { const s = q.shift(); if (!s) return; const i = new Image(); i.onload = () => { s.srcset = s.dataset.an; una(); }; i.onerror = una; i.src = s.dataset.an; };
    const via = () => setTimeout(() => { una(); una(); }, 600); if (document.readyState === 'complete') via(); else addEventListener('load', via);
  }
  // telefono, opere importanti (data-imp, da importanti_atelier.json): più piene delle altre (in frame) e ogni tanto un riflesso le attraversa, una alla volta fra quelle davanti (richiesta dell'utente, 31/12/2026)
  const risalto = matchMedia('(hover: none) and (max-width: 900px)').matches;
  if (risalto && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const imp = all.filter(c => c.dataset.imp); let ultima = null;
    imp.forEach(c => { const r = document.createElement('i'); r.className = 'sf-rf'; r.innerHTML = '<b></b>'; c.append(r); c._rf = r.firstChild; });
    const passa = () => {
      setTimeout(passa, 700 + Math.random() * 900); if (document.hidden || hov) return;
      const d = imp.filter(c => !c.hidden && c !== ultima && +c.style.zIndex > 560); if (!d.length) return;
      const c = ultima = d[(Math.random() * d.length) | 0];
      c._rf.animate([{ transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .75 }, { transform: 'translateX(230%) skewX(-18deg)', opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.45, 0, .3, 1)' });
    };
    setTimeout(passa, 2600);
  }
  let out = 0, emp = 0;
  function show(c, now) {
    clearTimeout(out);
    const off = () => { hov = null; root.classList.remove('hov'); lab.setAttribute('aria-hidden', 'true'); lab.querySelector('.sf-tag')?.remove(); all.forEach(x => x.classList.remove('on')); big.querySelectorAll('video').forEach(v => v.pause()); clearTimeout(emp); emp = setTimeout(() => { if (!hov) big.replaceChildren(); }, 320); };
    if (!c) { if (now) off(); else out = setTimeout(off, 140); return; }   // tra un riquadro e l'altro non sfarfalla
    if (c !== hov) fill(c);
    hov = c; root.classList.add('hov'); lab.removeAttribute('aria-hidden');
    all.forEach(x => x.classList.toggle('on', x === c));
  }
  // passando col mouse l'immagine si ingrandisce appena e viene davanti (c._z: da 0 a 1, animato nel ciclo di disegno)
  let over = null, fermo = null;                                        // fermo: punto del clic; finché il mouse resta lì, i lavori che gli passano sotto non fermano la sfera
  addEventListener('pointermove', e => { if (fermo && Math.hypot(e.clientX - fermo[0], e.clientY - fermo[1]) > 8) fermo = null; }, { passive: true });
  if (hoverable) all.forEach(c => { c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over = c; });   // solo mouse: su telefono niente hover
     c.addEventListener('pointerleave', () => { if (over === c) over = null; }); });
  // l'anteprima grande si apre col click (non più in hover); un secondo click la chiude (o apre il progetto, per Work)
  all.forEach(c => {
    c.addEventListener('click', e => {
      if (moved) return;
      if (inMenu(e.clientX, e.clientY)) { const mb = btnAt(e.clientX, e.clientY); if (mb) mb.click(); return; }   // nella zona del menu vince il menu: l'immagine non si apre
      if (hov !== c) { show(c, true); fermo = [e.clientX, e.clientY]; return; }                       // primo click: apre l'anteprima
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
  const ctrlBottom = () => side ? mt : mt + mh + 8;   // da dove comincia lo spazio libero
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
  const leggera = matchMedia('(hover: none) and (max-width: 900px)').matches;   // telefono: disegno alleggerito (drawLeggera), stesso aspetto
  const PN = leggera ? 12000 : 20000, glow = document.createElement('canvas'), gx = glow.getContext('2d'); glow.className = 'sf-gl'; glow.setAttribute('aria-hidden', 'true'); root.appendChild(glow);
  const grgb = (h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)))((/^#[0-9a-f]{6}$/i.exec(lcol) || ['#316ac5'])[0]);
  const grnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(50051), gdir = () => { const y = grnd() * 2 - 1, a = grnd() * 6.28318, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q]; };
  const cloud = new Float32Array(PN * 3), cph = new Uint8Array(PN);      // posizione finale dei punti, in raggi della sfera; cph: a quale dei 16 ritmi di espansione appartiene
  { const sp = Array.from({ length: 70 }, () => [...gdir(), 14 + grnd() * 110, .25 + .75 * grnd()]);   // punte: direzione, quanto sono strette, quanto sporgono
    for (let i = 0; i < PN; i++) { const [x, y, z] = gdir(); let e = 0;
      for (let j = 0; j < sp.length; j++) { const s = sp[j], g = s[4] * Math.exp(s[3] * (x * s[0] + y * s[1] + z * s[2] - 1)); if (g > e) e = g; }
      const r = .5 * (.52 + .85 * e) * Math.pow(grnd(), 1.45); cloud[i * 3] = x * r; cloud[i * 3 + 1] = y * r; cloud[i * 3 + 2] = z * r; cph[i] = grnd() * 16; } }
  const gw = new Float32Array(16);
  let gn = 0, gim = null, gpx = null, gv = -1;
  function drawGlow(V, Ri, vis) {
    const v = N > 0 && !lst ? vis : 0;
    if (v !== gv) { gv = v; glow.style.opacity = v.toFixed(3); }
    if (!v) return;
    const h = Math.ceil(R * .86), n = h * 2 + 1;
    if (n !== gn) { gn = n; glow.width = glow.height = n; glow.style.width = glow.style.height = n + 'px'; gim = gx.createImageData(n, n); gpx = new Uint32Array(gim.data.buffer); }
    const tf = `translate(${Math.round(cx - n / 2)}px, ${Math.round(cy - n / 2)}px)` + (ZM === 1 ? '' : ` scale(${ZM.toFixed(3)})`); if (glow._tf !== tf) glow.style.transform = glow._tf = tf;
    // esplosione: da una massa compatta al centro fino alla forma finale, sempre più lenta, ferma a T_PTS; i punti hanno ritmi un po' diversi
    for (let i = 0; i < 16; i++) gw[i] = Ri * v * (via ? viaK * viaK : .05 + .95 * (1 - Math.pow(1 - T / T_PTS, 3.2 + i * .17)));
    const c = (grgb[2] << 16) | (grgb[1] << 8) | grgb[0], fr = ((255 << 24) | c) >>> 0, bk = ((150 << 24) | c) >>> 0, m = Math.min(PN, Math.round(R * R * .4));   // sfera piccola (telefono): meno punti
    gpx.fill(0);
    for (let i = 0; i < m; i++) {
      const x = cloud[i * 3], y = cloud[i * 3 + 1], z = cloud[i * 3 + 2], g = gw[cph[i]], zz = (V[6] * x + V[7] * y + V[8] * z) * g, k = g * D / (D - zz);
      const o = (Math.round((V[3] * x + V[4] * y + V[5] * z) * k) + h) * n + Math.round((V[0] * x + V[1] * y + V[2] * z) * k) + h;
      if (o < 0 || o >= gpx.length) continue;
      if (zz >= 0) gpx[o] = fr; else if (!gpx[o]) gpx[o] = bk;           // i punti dietro sono più chiari: dà profondità
    }
    gx.putImageData(gim, 0, 0);
  }
  const reveal = i => { const m = tim[i], u = m ? Math.max(0, Math.min(1, (T - m.b) / m.e)) : 1; return 1 - Math.pow(1 - u, 2.4); };       // apertura dell'immagine i
  const grow = i => { const m = tim[i], u = m ? Math.max(0, Math.min(1, (T - m.a) / m.d)) : 1; return 1 - Math.pow(1 - u, 2.6); };         // lunghezza del raggio i
  let lw = 0, lOn = true;
  function drawLines(V, Ri, vis) {
    const show = N > 0 && !lst && vis > .01;
    if (show !== lOn) { lOn = show; lay.forEach(l => { l.c.style.display = show ? '' : 'none'; }); }
    if (!show) return;
    const n = Math.ceil(R * 1.12 / LPX) * 2 + 1, h = n >> 1;
    if (n !== lw) { lw = n; lay.forEach(l => { l.c.width = l.c.height = n * LPX; l.c.style.width = l.c.style.height = n * LPX + 'px'; l.x.fillStyle = lcol; }); }
    const tf = `translate(${Math.round(cx - n * LPX / 2)}px, ${Math.round(cy - n * LPX / 2)}px)` + (ZM === 1 ? '' : ` scale(${ZM.toFixed(3)})`);
    lay.forEach(l => { l.x.clearRect(0, 0, n * LPX, n * LPX); if (l.tf !== tf) l.c.style.transform = l.tf = tf; });
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = P[i], c = cards[i], L = Ri * vis, ks = KS;
      const x = (V[0] * x0 + V[1] * y0 + V[2] * z0) * L, y = (V[3] * x0 + V[4] * y0 + V[5] * z0) * L, z = (V[6] * x0 + V[7] * y0 + V[8] * z0) * L;
      const wa = 1 / D, wb = 1 / (D - z), sc = D * wb, bx = x * sc / LPX, by = y * sc / LPX;
      // la linea sta dietro al suo riquadro: si ferma appena dentro il bordo (quelli in fondo sono trasparenti, altrimenti si vedrebbe sopra)
      const ow = c._ow || (c._ow = c.offsetWidth), oh = c._oh || (c._oh = c.offsetHeight), rq0 = reveal(i) * (Math.max(ow, oh) / 2 + 3);   // mentre l'immagine si apre conta solo la parte già visibile
      const hw = Math.max(0, Math.min(ow / 2, rq0) * sc * ks - 3) / LPX, hh = Math.max(0, Math.min(oh / 2, rq0) * sc * ks - 3) / LPX;
      const cut = 1 - Math.min(bx ? hw / Math.abs(bx) : 9, by ? hh / Math.abs(by) : 9);
      if (cut <= 0) continue;                                           // riquadro davanti al centro: copre tutta la linea
      const st = Math.max(1, Math.ceil(Math.max(Math.abs(bx), Math.abs(by)))), en = Math.floor(st * Math.min(cut, grow(i)));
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

  // telefono: raggi e nuvola di punti scritti direttamente nei pixel di 2 sole tele (dietro e davanti alle immagini) invece di migliaia di rettangoli su 5 tele: molto più veloce
  let L2 = null, ln = 0;
  function drawLeggera(V, Ri, vis) {
    const show = N > 0 && !lst && vis > .01;
    if (!L2) { lay.forEach(l => l.c.remove()); glow.remove();
      L2 = [250, 750].map(z => { const c = document.createElement('canvas'); c.className = 'sf-ln'; c.setAttribute('aria-hidden', 'true'); c.style.zIndex = z; root.appendChild(c); return { c, x: c.getContext('2d', { willReadFrequently: true }) }; }); }
    if (show !== lOn) { lOn = show; L2.forEach(l => { l.c.style.display = show ? '' : 'none'; }); }
    if (!show) return;
    const n = Math.ceil(R * 1.12) * 2 + 1, h = n >> 1;
    if (n !== ln) { ln = n; L2.forEach(l => { l.c.width = l.c.height = n; l.c.style.width = l.c.style.height = n + 'px'; l.im = l.x.createImageData(n, n); l.px = new Uint32Array(l.im.data.buffer); }); }
    const tf = `translate(${Math.round(cx - n / 2)}px, ${Math.round(cy - n / 2)}px)` + (ZM === 1 ? '' : ` scale(${ZM.toFixed(3)})`);
    L2.forEach(l => { l.px.fill(0); if (l.tf !== tf) l.c.style.transform = l.tf = tf; });
    const col = (grgb[2] << 16) | (grgb[1] << 8) | grgb[0], dietro = L2[0].px, davanti = L2[1].px, tono = [0, 1, 2, 3, 4].map(a => ((Math.round(255 * (.25 + .75 * a / 4)) << 24) | col) >>> 0);
    for (let i = 0; i < N; i++) {                                       // raggi: stessi conti di drawLines
      const [x0, y0, z0] = P[i], c = cards[i], L = Ri * vis;
      const x = (V[0] * x0 + V[1] * y0 + V[2] * z0) * L, y = (V[3] * x0 + V[4] * y0 + V[5] * z0) * L, z = (V[6] * x0 + V[7] * y0 + V[8] * z0) * L;
      const wa = 1 / D, wb = 1 / (D - z), sc = D * wb, bx = x * sc, by = y * sc, ow = c._ow || (c._ow = c.offsetWidth), oh = c._oh || (c._oh = c.offsetHeight), rq0 = reveal(i) * (Math.max(ow, oh) / 2 + 3);
      const hw = Math.max(0, Math.min(ow / 2, rq0) * sc * KS - 3), hh = Math.max(0, Math.min(oh / 2, rq0) * sc * KS - 3), cut = 1 - Math.min(bx ? hw / Math.abs(bx) : 9, by ? hh / Math.abs(by) : 9);
      if (cut <= 0) continue;
      const st = Math.max(1, Math.ceil(Math.max(Math.abs(bx), Math.abs(by)))), en = Math.floor(st * Math.min(cut, grow(i)));
      for (let k = 0; k <= en; k++) {
        const u = k / st, X = Math.round(bx * u) + h, Y = Math.round(by * u) + h; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
        const t = Math.max(0, Math.min(.999, ((D - 1 / (wa + (wb - wa) * u)) / R + 1) / 2)), px = t < .5 ? dietro : davanti, o = Y * n + X, v = tono[(t * 5) | 0]; if (v > px[o]) px[o] = v;
      }
    }
    for (let i = 0; i < 16; i++) gw[i] = Ri * vis * (via ? viaK * viaK : .05 + .95 * (1 - Math.pow(1 - T / T_PTS, 3.2 + i * .17)));
    const m = Math.min(PN, Math.round(R * R * .4)), fr = ((255 << 24) | col) >>> 0, bk = ((150 << 24) | col) >>> 0, tot = n * n;
    for (let i = 0; i < m; i++) {                                       // punti: stessi conti di drawGlow
      const x = cloud[i * 3], y = cloud[i * 3 + 1], z = cloud[i * 3 + 2], g = gw[cph[i]], zz = (V[6] * x + V[7] * y + V[8] * z) * g, k = g * D / (D - zz);
      const o = (Math.round((V[3] * x + V[4] * y + V[5] * z) * k) + h) * n + Math.round((V[0] * x + V[1] * y + V[2] * z) * k) + h;
      if (o < 0 || o >= tot) continue; const v = zz >= 0 ? fr : bk; if (v > davanti[o]) davanti[o] = v;
    }
    L2.forEach(l => l.x.putImageData(l.im, 0, 0));
  }

  // ---------- animazione ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // uscendo verso Work da telefono la sfera si ritrae su se stessa, come quando compare ma al contrario (richiesta dell'utente; chiamata da fx.js, che aspetta i ms restituiti)
  const VIA = 760; let via = 0, viaK = 1;
  window.__sferaVia = () => { if (!via) { via = performance.now(); vel = vz = rvel = 0; zT = 1; } return VIA; };
  addEventListener('pageshow', e => { if (e.persisted) { via = 0; viaK = 1; T = 0; } });
  function frame(now) {
    // telefono: mentre gira da sola (pochissimi pixel al secondo) bastano 30 fotogrammi al secondo; con il dito, l'inerzia o l'apertura va al massimo
    if (leggera && now - last < 30 && !drag && !pin && !via && !vz && Math.abs(vel) < .06 && ZM === zT && T >= T_PTS && !pv && !pClose) { requestAnimationFrame(frame); return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (via) {                                                          // uscita verso Work (telefono): la comparsa al contrario, a tempo reale
      const u = Math.min(1, (now - via) / VIA), q = u * u * (3 - 2 * u); T = T_IMG * (1 - q); viaK = 1 - q;
    } else T = reduce ? T_PTS : Math.min(T_PTS, T + dt);
    slideL(dt, reduce);
    spin += ((over && over !== hov && !fermo && cards.includes(over) ? 0 : 1) - spin) * Math.min(1, dt * 3);   // passando su un lavoro la sfera si ferma piano; aprendolo riprende a girare
    if (!drag && vel) { turn(Ry(vel * dt)); vel *= Math.pow(.04, dt); if (Math.abs(vel) < .01) vel = 0; }   // inerzia dopo il trascinamento
    if (!pin && vz) { turn(Rz(vz * dt)); vz *= Math.pow(.05, dt); if (Math.abs(vz) < .02) vz = 0; }      // inerzia della rotazione a due dita
    ZM += (zT - ZM) * Math.min(1, dt * (pin ? 22 : 9)); if (Math.abs(zT - ZM) < .001) ZM = zT; root.classList.toggle('zoom', ZM > 1.15);
    if (rvel) { turn(Ry(-rvel * dt)); rvel *= Math.pow(.08, dt); if (rvel < .01) rvel = 0; }               // inerzia della rotellina
    // giro automatico: lento, in senso orario sull'asse Y; parte da velocità zero
    if (!drag) amp = Math.min(1, amp + dt / 3.5);                       // da 0 a piena velocità in ~3,5 s
    if (!drag && !pin && !reduce) turn(Ry(-dt * .1 * spin * amp * amp * (1 - fmT)));   // giro lento in senso orario sull'asse Y (visto dall'alto)
    oy += (0 - oy) * Math.min(1, dt * 2.5);                             // il solo passaggio del mouse non muove più la sfera (solo il trascinamento)
    op += (0 - op) * Math.min(1, dt * 2.5);
    pv += (pClose - pv) * Math.min(1, dt * 14); const pa = Math.abs(pv);
    fmT = Math.max(0, Math.min(1, fmT + (flat ? dt : -dt) / (reduce ? .01 : 1.1)));   // transizione ~1,1 s
    // disposizione piatta: girasole in una corona tra il menu e un cerchio esterno; riquadri ridotti perché non si sovrappongano
    const FL = N && (fmT > 0 || flat) ? flatLayout() : null, kf = FL ? FL.k : 1;
    const me = fmT < .5 ? 4 * fmT ** 3 : 1 - (-2 * fmT + 2) ** 3 / 2;
    const V = mul(mul(Rx(touch ? 0 : op), Ry((touch ? 0 : oy) - pv * .9)), M), Ri = R * (1 - .35 * pa) * KS;
    if (leggera) drawLeggera(V, Ri, (1 - me) * (1 - pa)); else { drawGlow(V, Ri, (1 - me) * (1 - pa)); drawLines(V, Ri, (1 - me) * (1 - pa)); }                         // nella vista piatta e cambiando categoria si ritirano nel centro
    // vicine: quanta immagine passa dietro la scritta (0 sul fondo grigio, 1 coperta) -> la scritta va dal grigio al bianco, senza fusione
    const labs = btns.filter(b => b.classList.contains('nb') && b.classList.contains('inv')).map(b => ({ b, x0: W / 2 + b._x, x1: W / 2 + b._x + b._w, y0: b._y, y1: b._y + (b._h || 22), cov: 0 }));
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = P[i];
      const x1 = V[0] * x0 + V[1] * y0 + V[2] * z0, y2 = V[3] * x0 + V[4] * y0 + V[5] * z0, z2 = V[6] * x0 + V[7] * y0 + V[8] * z0;
      const z = z2 * Ri, s = D / (D - z), t = (z2 + 1) / 2;             // t: 0 dietro, 1 davanti
      const c = cards[i], on = c === hov, ov = c === over && !drag && (!hov || lat()) && !root.classList.contains('mzb');
      let hz = c._z || 0; const up = ov || (on && !touch && W > 760); if (up || hz) { hz += ((up ? 1 : 0) - hz) * Math.min(1, dt * (reduce ? 60 : 9)); if (!up && hz < .004) hz = 0; c._z = hz; }
      // apertura: maschera quadrata che si allarga dal centro del riquadro (rv: 0 chiusa, 1 aperta), ognuno con i suoi tempi
      const rv = reveal(i);
      if (rv < 1) { const w = c._ow || (c._ow = c.offsetWidth), h = c._oh || (c._oh = c.offsetHeight), q = rv * (Math.max(w, h) / 2 + 3);
        c.style.clipPath = `inset(${Math.max(-3, h / 2 - q).toFixed(1)}px ${Math.max(-3, w / 2 - q).toFixed(1)}px)`; c._cl = true;
      } else if (c._cl) { c.style.clipPath = ''; c._cl = false; }
      // ogni riquadro parte con un piccolo ritardo suo (organico); e: 0 sfera, 1 piatta
      const ei = Math.max(0, Math.min(1, (fmT - seed[i] * .3) / .7)), e = ei < .5 ? 4 * ei * ei * ei : 1 - Math.pow(-2 * ei + 2, 3) / 2;
      const sx = cx + x1 * Ri * s * ZM, sy = cy + y2 * Ri * s * ZM, fx = FL ? cx + FL.p[i][0] : sx, fy = FL ? cy + FL.sh + FL.p[i][1] : sy;
      const k = ((1 - e) * s + e * (FL ? FL.s[i] : 1)) * (1 + .16 * hz) * KS * ZM;
      const lift = Math.sin(e * Math.PI) * 18;                          // durante il passaggio i riquadri si sollevano appena
      c.style.transform = `translate3d(${(sx + (fx - sx) * e).toFixed(1)}px, ${(sy + (fy - sy) * e - lift).toFixed(1)}px, 0) translate(-50%, -50%) scale(${k.toFixed(3)})`;
      const kb = Math.round(k * 12) / 12; if (c._kb !== kb) { c._kb = kb; c.style.setProperty('--bd', (1 / Math.max(.3, kb)).toFixed(3) + 'px'); }   // bordo blu: sempre 1 px sullo schermo, qualunque sia la scala
      const zi = ov ? 1999 : hz > .3 && !on ? 1998 : e > .5 ? 1000 + i : leggera ? Math.round(t * 25) * 40 : Math.round(t * 1000); if (c._zi !== zi) c.style.zIndex = c._zi = zi;   // telefono: 25 piani, così l'ordine cambia di rado
      const bl = on || touch || ov ? 0 : Math.round((1 - e) * Math.pow(1 - t, 2) * 3.2 * 2) / 4;   // sfocatura leggera dietro (al massimo 1,5 px)
      if (bl !== blurOf[i]) { blurOf[i] = bl; c.style.filter = bl ? `blur(${bl}px)` : 'none'; }
      const op = risalto && c.dataset.imp ? .55 + .45 * Math.pow(t, .8) : .15 + .85 * Math.pow(t, 1.3);                          // davanti piena, in fondo quasi trasparente
      const opv = on ? 1 : rv <= 0 ? 0 : ((1 - e) * (op + (1 - op) * hz) + e) * (1 - .9 * pa);
      const os = leggera ? (Math.round(opv * 50) / 50).toFixed(2) : opv.toFixed(3); if (c._op !== os) c.style.opacity = c._op = os;
      if (labs.length && opv > .25) {
        const X = sx + (fx - sx) * e, Y = sy + (fy - sy) * e - lift;
        const hw = (c._ow || (c._ow = c.offsetWidth)) * k / 2, hh = (c._oh || (c._oh = c.offsetHeight)) * k / 2;
        for (const L of labs) {
          const ox = Math.min(L.x1, X + hw) - Math.max(L.x0, X - hw), oy = Math.min(L.y1, Y + hh) - Math.max(L.y0, Y - hh);
          if (ox > 0 && oy > 0) L.cov = Math.max(L.cov, ox * oy / ((L.x1 - L.x0) * (L.y1 - L.y0)) * Math.min(1, opv * 1.3));
        }
      }
      const lon = e < .5 && t < .32; if (c._far !== lon) c.classList.toggle('far', c._far = lon);                               // quelli in fondo non si possono prendere
      // miniature video: girano solo sulla metà davanti (meno lavoro per GPU e memoria); dietro restano ferme sull'ultimo fotogramma
      const v = c._v === undefined ? (c._v = c.querySelector('video')) : c._v;
      if (v) { const want = !touch && (fmT > .5 || (c._pl ? t > .4 : t > .5));
        if (want !== !!c._pl) { c._pl = want; if (want) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); } }
    }
    for (const L of labs) { const v = Math.min(1, L.cov * 1.6).toFixed(2); if (L.b._iv !== v) { L.b._iv = v; L.b.style.setProperty('--iv', v); } }
    btns.forEach(b => { if (!b.classList.contains('inv') && b._iv !== '0') { b._iv = '0'; b.style.setProperty('--iv', '0'); } });
    requestAnimationFrame(frame);
  }
  size();
  { const [g, s] = parse(location.hash); pick(g || 'personal', true, s); }
  addEventListener('hashchange', () => { const [g, s] = parse(location.hash); pick(g, false, s); });
  requestAnimationFrame(frame);
  // miniature video: ripartono se il browser le ferma (solo quelle della sfera aperta)
  all.forEach(c => { const v = c.querySelector('video'); if (v) v.addEventListener('pause', () => setTimeout(() => { if (!document.hidden && !c.hidden && c._pl) v.play().catch(() => {}); }, 300)); });
})();
