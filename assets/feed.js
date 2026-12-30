// Feed. Personal: colonne uguali (stile viktorh).
// Home (data-loop): due "strisce" di righe giustificate (sinistra / destra del menu) con margine costante G ovunque.
// Intorno al menu c'è un cerchio libero: le righe che gli passano accanto si restringono ESATTAMENTE alla larghezza disponibile,
// quindi tutte le immagini cambiano forma/scala insieme e restano attaccate con lo stesso margine. Scroll infinito manuale.
(() => {
  // Video-loop su qualsiasi pagina (anche nelle pagine progetto): partono quando sono in vista
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    // un video messo in pausa da chi guarda resta in pausa: non riparte quando torna in vista o cambia la pagina
    if (e.isIntersecting) { if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src; if (!v._userPaused) v.play().catch(() => {}); }
    else if (!v.paused) { v._autoPause = true; v.pause(); }
  }), { rootMargin: '200px' });
  // pausa e play di chi guarda (controlli del video o clic): si ricordano; le pause automatiche del sito no
  document.addEventListener('pause', e => { const v = e.target; if (!(v instanceof HTMLVideoElement)) return;
    if (v._autoPause) v._autoPause = false; else if (!document.hidden) v._userPaused = true; }, true);
  document.addEventListener('play', e => { const v = e.target; if (v instanceof HTMLVideoElement) v._userPaused = false; }, true);
  
  // timeline sottile in fondo al video: si vede passando col mouse; clic o trascinamento per spostarsi (senza mettere in pausa)
  function timeline(v) {
    const host = v.parentElement; if (!host) return;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const tl = document.createElement('div'); tl.className = 'vtl'; tl.setAttribute('aria-hidden', 'true'); tl.innerHTML = '<i></i>';
    host.appendChild(tl);
    const bar = tl.firstChild;
    const place = () => { tl.style.left = v.offsetLeft + 'px'; tl.style.width = v.offsetWidth + 'px'; tl.style.top = (v.offsetTop + v.offsetHeight - 16) + 'px'; };
    let raf = 0, over = false;
    const draw = () => { raf = 0; const d = v.duration; bar.style.transform = `scaleX(${d ? Math.min(1, v.currentTime / d) : 0})`; if (over) raf = requestAnimationFrame(draw); };
    host.addEventListener('mouseenter', () => { over = true; place(); if (!raf) draw(); });
    host.addEventListener('mouseleave', () => { over = false; });
    v.addEventListener('timeupdate', () => { if (!raf) draw(); });
    const seek = e => { const r = v.getBoundingClientRect(), d = v.duration; if (!d) return;
      v.currentTime = Math.max(0, Math.min(d - .05, (e.clientX - r.left) / r.width * d)); draw(); };
    tl.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tl.setPointerCapture(e.pointerId); tl.classList.add('drag'); seek(e); });
    tl.addEventListener('pointermove', e => { if (tl.classList.contains('drag')) seek(e); });
    tl.addEventListener('pointerup', e => { tl.classList.remove('drag'); });
    tl.addEventListener('click', e => e.stopPropagation());
    if (matchMedia('(hover: none)').matches) { place(); addEventListener('resize', place); }
  }

  // Video nelle categorie (pagine progetto): autoplay in loop senza audio; passando col mouse compare l'interfaccia del player
  document.querySelectorAll('video').forEach(v => {
    if (v.closest('#pv')) return;
    v.muted = true; v.loop = true; v.playsInline = true;
    if (!v.closest('a.tile')) {
      v.removeAttribute('controls'); v.controls = false;                 // niente controlli del browser: play/pausa col clic sullo schermo (fx.js)
      if (v.matches('.clip video, .stack > div video')) timeline(v);       // passando sopra compare solo la timeline in basso
    }
    if (!v.closest('#wpre')) io.observe(v);     // il montaggio della home lo carica e lo avvia solo home.js (versione leggera su telefono)
  });
  const feed = document.querySelector('[data-feed]');
  if (!feed) return;
  const loop = feed.hasAttribute('data-loop');
  const tiles = [...feed.querySelectorAll('.tile')];
  const caps = feed.classList.contains('caps');


  // ---------- Personal ----------
  if (!loop) {
    const count = w => w >= 1500 ? 6 : w >= 1100 ? 5 : w >= 800 ? 4 : 2;
    const buttons = [...document.querySelectorAll('[data-level]')];
    let level = buttons.length && location.hash !== '#archive' ? 'selected' : 'archive';
    const visible = () => level === 'archive' ? tiles
      : tiles.filter(t => t.dataset.sel !== undefined).sort((a, b) => a.dataset.sel - b.dataset.sel);
    const setLevel = l => {
      level = l;
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.level === l));
      grid();
    };
    const grid = () => {
      const shown = visible();
      tiles.forEach(t => { t.hidden = !shown.includes(t); });
      const cs = getComputedStyle(feed), pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight), gap = 14;
      const W = feed.clientWidth - pl - pr, n = count(innerWidth), cw = (W - gap * (n - 1)) / n, hs = Array(n).fill(0);
      feed.classList.add('on');
      shown.forEach(t => {
        const ar = parseFloat(t.dataset.ar) || 1, h = cw / ar + (caps ? 26 : 0);
        let bs = 0; hs.forEach((v, k) => { if (v < hs[bs] - 0.5) bs = k; });
        t.style.cssText = `left:${pl + bs * (cw + gap)}px;top:${hs[bs]}px;width:${cw}px;height:${h}px`;
        hs[bs] += h + gap;
      });
      feed.style.height = Math.max(...hs) + 'px';
    };
    buttons.forEach(b => b.addEventListener('click', () => { history.replaceState(null, '', b.dataset.level === 'archive' ? '#archive' : location.pathname); setLevel(b.dataset.level); }));
    addEventListener('hashchange', () => buttons.length && setLevel(location.hash === '#archive' ? 'archive' : 'selected'));
    setLevel(level); let tm; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(grid, 100); });
    return;
  }

  // ---------- Home ----------
  const BASE = 400;                       // larghezza di base degli elementi; la scala si applica con transform (solo compositor)
  const ARS = tiles.map(t => parseFloat(t.dataset.ar) || 1);
  const isVid = tiles.map(t => !!t.querySelector('video'));
  tiles.forEach((t, i) => { t.style.cssText = `width:${BASE}px;height:${BASE / ARS[i]}px;visibility:hidden`; });
  const spacer = document.createElement('div'); spacer.style.cssText = 'height:30000px;pointer-events:none';
  document.querySelector('main').append(spacer);
  history.scrollRestoration = 'manual';

  let W, Hh, G, VG, strip, M, MX;
  const hash = i => { const x = Math.sin((i + 1) * 78.233) * 43758.5453; return x - Math.floor(x); };
  function build() {
    W = document.documentElement.clientWidth; Hh = innerHeight;
    const mob = W < 800;
    G = mob ? 4 : 5; VG = mob ? 26 : 44; MX = Math.round(W * (mob ? 0.04 : 0.045)); M = Math.max(320, Hh * 0.5);
    const wNat = W - 2 * MX, H0 = Math.max(70, Hh * (mob ? 0.1 : 0.135)), g0 = W * (mob ? 0.05 : 0.04);
    const stills = [], vids = [], smalls = [];
    tiles.forEach((t, i) => (t.hasAttribute('data-small') ? smalls : isVid[i] ? vids : stills).push(i));
    const total = stills.length + vids.length + smalls.length, nRows = Math.ceil(total / 4);
    let fill = Math.floor(stills.length / 2);                                                  // per completare l'ultima riga si riprendono immagini da metà elenco
    const take = c => { const o = []; while (o.length < c) o.push(stills.length ? stills.shift() : stills0[fill++ % stills0.length]); return o; };
    const stills0 = stills.slice();
    const vrows = vids.map((v, k) => { const a = take(3); return { ids: k % 2 ? [...a, v] : [v, ...a], big: true, vi: v }; });   // video + 3 still, video più grande
    const srow = smalls.map(sm => ({ ids: [sm, ...take(3)], small: sm }));                       // GIF piccola + 3 still
    const srows = []; const spec = vrows.length + srow.length;
    for (let i = 0; i < nRows - spec; i++) srows.push({ ids: take(4) });
    const rows = [], special = [...vrows, ...srow]; let vi = 0; const gapN = Math.max(1, Math.floor(srows.length / (special.length + 1)));
    srows.forEach((g, i) => { rows.push(g); if ((i + 1) % gapN === 0 && vi < special.length) rows.push(special[vi++]); });
    while (vi < special.length) rows.push(special[vi++]);
    const off = [0];
    rows.forEach((row, r) => {
      row.fs = row.ids.map(j => (row.small === j ? 0.34 : 1));                                 // la GIF dei cursori è molto più piccola
      const sum = row.ids.reduce((a, j, i) => a + ARS[j] * row.fs[i], 0), n = row.ids.length;
      let h = row.big ? H0 * 1.6 : H0 * (0.88 + 0.24 * hash(r));
      h = Math.min(h, (wNat - (n - 1) * g0) / sum);
      row.h = h; row.ws = row.ids.map((j, i) => h * row.fs[i] * ARS[j]);
      row.sumW = row.ws.reduce((a, b) => a + b, 0);
      const spaced = (wNat - row.sumW) / (n - 1);                                              // stato normale: 4 equidistanti, a tutta larghezza
      let x = MX; row.xs = row.ws.map(w => { const v = x; x += w + spaced; return v; });
      row.gw = row.sumW + (n - 1) * G; row.free = wNat - row.gw;                            // stato raggruppato
      off.push(off[r] + h + VG);
    });
    strip = { rows, off, P: off[rows.length] };
  }

  const smooth = u => u * u * (3 - 2 * u);
  let used = new Set(), s = 0, last = 0, mxT = null, myT = null, mx = 0, my = 0;
  function render() {
    const nowUsed = new Set(), st = strip, n = st.rows.length, t = s - M, q = Math.floor(t / st.P), within = t - q * st.P;
    const cx = W / 2, R = Hh * 0.32;
    const px = mxT === null ? cx : mx, py = myT === null ? Hh / 2 : my;      // senza mouse: il centro dello schermo (il menu)
    let lo = 0, hi = n - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (st.off[mid] <= within) lo = mid; else hi = mid - 1; }
    let r = q * n + lo, Y = q * st.P + st.off[lo] - s;
    for (let guard = 0; Y < Hh + 80 && guard < 80; guard++, r++) {
      const m = ((r % n) + n) % n, row = st.rows[m], h = row.h;
      const p = smooth(Math.max(0, 1 - Math.abs(Y + h / 2 - py) / R));         // vicinanza del mouse alla riga
      if (Y + h > -20) {
        const follow = -((px - cx) / cx) * 0.85, gx0 = MX + row.free / 2 + follow * row.free / 2;
        let gx = gx0;
        row.ids.forEach((j, i) => {
          const x = row.xs[i] + (gx - row.xs[i]) * p;
          gx += row.ws[i] + G;
          if (nowUsed.has(j)) return;
          const k = row.ws[i] / BASE, el = tiles[j];
          el.style.transform = `translate3d(${x.toFixed(1)}px,${(Y + (h - h * row.fs[i]) / 2).toFixed(1)}px,0) scale(${k.toFixed(4)})`;
          el.style.setProperty('--k', k.toFixed(3));
          if (!used.has(j)) el.style.visibility = '';
          nowUsed.add(j);
        });
        if (row.ids.length > 1) { /* le tile successive partono da gx aggiornato */ }
      }
      Y += h + VG - (VG - G) * p;                                              // anche in verticale le righe vicine al mouse si avvicinano
    }
    for (const j of used) if (!nowUsed.has(j)) { tiles[j].style.visibility = 'hidden'; tiles[j].style.transform = 'translate3d(-9999px,0,0)'; }
    used = nowUsed;
  }

  const MID = 15000;
  const onScroll = () => {
    const y = scrollY; s += y - last; last = y; render();
    if (y < 4000 || y > 25000) { scrollTo({ top: MID, behavior: 'instant' }); last = MID; render(); }
  };
  addEventListener('mousemove', e => { if (mxT === null) { mx = e.clientX; my = e.clientY; } mxT = e.clientX; myT = e.clientY; }, { passive: true });
  document.addEventListener('mouseleave', () => { mxT = null; myT = null; });
  (function loop() {                                                   // il mouse si muove con inerzia
    if (mxT !== null && (Math.abs(mxT - mx) > 0.4 || Math.abs(myT - my) > 0.4)) { mx += (mxT - mx) * 0.1; my += (myT - my) * 0.1; render(); }
    requestAnimationFrame(loop);
  })();
  build(); scrollTo({ top: MID, behavior: 'instant' }); last = MID; feed.classList.add('on'); render();
  addEventListener('scroll', onScroll, { passive: true });
  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { build(); render(); }, 100); });
})();




