(() => {
  const pv = document.getElementById('pv');
  if (!pv) return;
  let cur = '';
  let tShow = 0;
  const lab = document.getElementById('pvlab');
  const hide = () => { clearTimeout(tShow); if (lab) lab.classList.remove('on'); pv.classList.remove('on', 'show'); pv.replaceChildren(); cur = ''; clearWire(); };
  // cavo "da scheda madre": traccia ortogonale con curve a 45° e pad di saldatura, dal nome del progetto alla sua anteprima
  const wire = document.getElementById('wire'), NS = 'http://www.w3.org/2000/svg';
  function clearWire() { if (wire) { wire.replaceChildren(); wire.style.display = 'none'; } } const _unused = () => { if (wire) { wire.replaceChildren(); wire.style.display = 'none'; } };
  const drawWire = (a, P) => {
    if (!wire) return null;
    const A = a.getBoundingClientRect();
    const W = innerWidth, H = innerHeight;
    const bars = [...document.querySelectorAll('.hd > a, .hd > .dd > a, .hd > .langs')].map(e => e.getBoundingClientRect()).sort((x, y) => x.left - y.left);
    // etichetta + progetti sono un blocco unico, quindi il cavo esce di lato dalla colonna del titolo (a sinistra o a destra),
    // sale dritto lungo un varco libero (che non tocchi le voci del menu) e si attacca al punto più vicino del bordo inferiore dell'anteprima
    const ul = a.closest('.ddl');
    const colRight = Math.max(...[...ul.querySelectorAll('li a')].map(e => e.getBoundingClientRect()).filter(r => Math.abs(r.left - A.left) < 3).map(r => r.right));
    const free = x => bars.every(r => x < r.left - 8 || x > r.right + 8);
    const attach = x => Math.min(P.right - 14, Math.max(P.left + 14, x));
    const opts = [{ x: Math.max(8, A.left - 19), sx: A.left - 4 }, { x: colRight + 19, sx: A.right + 4 }];
    const okOpts = opts.filter(o => free(o.x));
    const pick = (okOpts.length ? okOpts : [opts[0]]).sort((p, q) => Math.abs(p.x - attach(p.x)) - Math.abs(q.x - attach(q.x)))[0];
    const yS = A.top + A.height / 2, yE = P.bottom + 16, xe = attach(pick.x);
    let pts = [[pick.sx, yS], [pick.x, yS], [pick.x, yE], [xe, yE], [xe, P.bottom + 1]];
    pts = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.5);
    pts = pts.filter((p, i) => i === 0 || i === pts.length - 1 || !((pts[i - 1][0] === p[0] && p[0] === pts[i + 1][0]) || (pts[i - 1][1] === p[1] && p[1] === pts[i + 1][1])));
    const c = 4; let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [p0, p1, p2] = [pts[i - 1], pts[i], pts[i + 1]];
      const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const k1 = Math.min(c, l1 / 2), k2 = Math.min(c, l2 / 2);
      d += `L${p1[0] - (p1[0] - p0[0]) / l1 * k1} ${p1[1] - (p1[1] - p0[1]) / l1 * k1}L${p1[0] + (p2[0] - p1[0]) / l2 * k2} ${p1[1] + (p2[1] - p1[1]) / l2 * k2}`;
    }
    d += `L${pts[pts.length - 1][0]} ${pts[pts.length - 1][1]}`;
    wire.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const path = document.createElementNS(NS, 'path'); path.setAttribute('d', d); path.setAttribute('pathLength', '1');
    const pad = (x, y) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pad');
      g.innerHTML = `<circle cx="${x}" cy="${y}" r="2.7"/><circle cx="${x}" cy="${y}" r="0.9" class="hole"/>`; return g; };
    const endPad = pad(pts[pts.length - 1][0], pts[pts.length - 1][1]); endPad.style.visibility = 'hidden';
    wire.replaceChildren(path, pad(pts[0][0], pts[0][1]), endPad);
    wire.style.display = 'block';
    return { path, endPad, xe: pts[pts.length - 1][0] };
  };  document.querySelectorAll('.ddl a[data-pv]').forEach(a => {
    a.addEventListener('mouseenter', () => {
      const src = a.dataset.pv; if (src === cur) return; cur = src;
      clearTimeout(tShow); pv.classList.remove('show');
      let el;
      if (a.dataset.video === '1') { el = document.createElement('video'); el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto'; if (a.dataset.poster) el.poster = a.dataset.poster; el.src = src; }   // la copertina compare subito, la clip leggera parte appena pronta
      else { el = new Image(); el.src = src; }
      pv.replaceChildren(el); pv.classList.add('on');                      // l'anteprima è già in posizione ma resta invisibile
      // rettangolo dell'anteprima calcolato dalle dimensioni note: il cavo parte subito, senza aspettare il caricamento
      const w0 = +a.dataset.w || 1000, h0 = +a.dataset.h || 1000, mob = innerWidth < 800;
      const k = Math.min(1, (mob ? innerWidth * 0.8 : Math.min(innerWidth * 0.46, 640)) / w0, (innerHeight * 0.5 - 40) / h0);
      const pw = w0 * k, ph = h0 * k, cx = innerWidth / 2, cy = innerHeight * 0.25;
      const w = drawWire(a, { left: cx - pw / 2, right: cx + pw / 2, top: cy - ph / 2, bottom: cy + ph / 2, width: pw, height: ph });
      // 1) il cavo si allunga dal testo all'anteprima (rapido, bezier)  2) a fine animazione l'immagine si ingrandisce da 0 a 100
      const ease = 'cubic-bezier(.2, .8, .2, 1)';
      const done = () => {
        if (cur !== src) return;
        if (w) w.endPad.style.visibility = 'visible';
        el.style.transformOrigin = `${(w ? w.xe : cx) - (cx - pw / 2)}px 100%`;                // l'immagine cresce dal punto in cui è attaccato il cavo
        pv.classList.add('show');
        const txt = (document.documentElement.getAttribute('data-lang') === 'it' ? a.dataset.labit : a.dataset.lab) || a.dataset.lab;
        if (lab && txt) {                                                                          // etichetta: cliente · anno · tipologia
          lab.replaceChildren(...txt.split('\n').map((l, i) => { const e = document.createElement('span'); e.textContent = l; if (!i) e.className = 'n'; return e; }));   // nome / data / tipo
          lab.classList.add('on');
          const lw = lab.offsetWidth, lh = lab.offsetHeight, L = cx - pw / 2, T = cy - ph / 2;    // in alto a sinistra, sempre ESTERNA all'immagine
          let x, y;
          if (L - lw - 2 >= 4) { x = L - lw - 2; y = T; }                                              // a sinistra dell'immagine, allineata al bordo superiore
          else if (T - lh - 2 >= 2) { x = L - 2; y = T - lh - 2; }                                    // altrimenti sopra, a sinistra
          else { x = L - 2; y = T + ph + 4; }                                                          // altrimenti sotto
          lab.style.left = Math.max(4, x) + 'px'; lab.style.top = y + 'px';
        }
        el.animate([{ scale: 0 }, { scale: 1 }], { duration: 240, easing: ease });
        if (el.tagName === 'VIDEO') el.play().catch(() => {});
      };
      if (w && w.path.animate) {
        w.path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 240, easing: ease, fill: 'forwards' }).finished.then(done).catch(() => {});
      } else { if (w) w.path.style.strokeDashoffset = '0'; done(); }
    });
    a.addEventListener('mouseleave', hide);
    a.addEventListener('focus', () => { if (matchMedia('(hover: hover)').matches) a.dispatchEvent(new MouseEvent('mouseenter')); });
    a.addEventListener('blur', hide);
  });
  document.querySelectorAll('.ddl').forEach(u => u.addEventListener('mouseleave', hide));
  // la lista si evidenzia tutta insieme: una pillola nera per riga, fuse da un filtro che ne ammorbidisce il contorno
  const gooBuild = d => requestAnimationFrame(() => {
    const u = d.querySelector('.ddl'); if (!u) return;
    const lab = d.querySelector(':scope > a'); if (lab) u.style.setProperty('--lw', lab.offsetWidth + 'px');   // l'apertura parte dalla larghezza del titolo
    u.style.maxHeight = ''; u.style.left = '0px';                                              // se la lista esce dallo schermo a destra, si sposta a sinistra
    let ur = u.getBoundingClientRect();
    for (let k = 0; k < 10 && Math.max(u.scrollWidth, ur.width) > innerWidth - 40; k++) {          // troppo larga: più righe per colonna
      u.style.maxHeight = (parseFloat(getComputedStyle(u).maxHeight) + 21) + 'px'; ur = u.getBoundingClientRect();
    }
    const over = ur.left + Math.max(u.scrollWidth, ur.width) - (innerWidth - 18);
    if (over > 0) { u.style.left = -Math.min(over, Math.max(0, ur.left - 18)) + 'px'; ur = u.getBoundingClientRect(); }
    let g = u.querySelector('.goo'); if (!g) { g = document.createElement('div'); g.className = 'goo'; u.prepend(g); }
    g.replaceChildren();
    u.querySelectorAll('li').forEach((li, n) => {
      li.style.setProperty('--i', n);
      const r = li.getBoundingClientRect(), i = document.createElement('i');
      i.style.setProperty('--i', n);
      i.style.cssText = `left:${r.left - ur.left - 6}px;top:${r.top - ur.top - 1}px;width:${r.width + 12}px;height:${r.height + 2}px`;
      g.append(i);
    });
  });
  // appena si apre un elenco, scarica in anticipo copertine e clip leggere delle sue voci (pochi KB ciascuna)
  const warm = d => { if (d._warm) return; d._warm = true;
    d.querySelectorAll('.ddl a[data-pv]').forEach(a => { if (a.dataset.poster) new Image().src = a.dataset.poster;
      if (a.dataset.video === '1') { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.dataset.pv; document.head.appendChild(l); } else new Image().src = a.dataset.pv; }); };
  // ogni voce del menu tiene il suo spazio anche quando il titolo raddoppia (le altre non si spostano)
  const lockMenu = () => {
    const items = [...document.querySelectorAll('.hd > .dd')];
    items.forEach(d => { d.style.width = ''; d.style.flex = ''; });
    items.forEach(d => { const a = d.querySelector(':scope > a'); a._w0 = a.offsetWidth; a._h0 = a.offsetHeight; d.style.width = d.offsetWidth + 'px'; d.style.flex = 'none'; });
    const last = items[items.length - 1]; if (last) last.classList.add('end');
  };
  if (document.body.classList.contains('is-home')) { lockMenu(); let lt; addEventListener('resize', () => { clearTimeout(lt); lt = setTimeout(lockMenu, 150); }); }
  const setLw = () => document.querySelectorAll('.dd').forEach(d => { const u = d.querySelector('.ddl'), l = d.querySelector(':scope > a'); if (u && l) u.style.setProperty('--lw', l.offsetWidth + 'px'); });
  setLw(); addEventListener('load', setLw); addEventListener('resize', setLw);
  document.querySelectorAll('.dd').forEach(d => { d.addEventListener('mouseenter', () => { gooBuild(d); warm(d); }); d.addEventListener('focusin', () => { gooBuild(d); warm(d); }); });
  // e quando il mouse si avvicina al menu, prima ancora dell'hover
  const near = e => { if (Math.abs(e.clientY - innerHeight / 2) < 160) { document.querySelectorAll('.dd').forEach(warm); removeEventListener('mousemove', near); } };
  addEventListener('mousemove', near, { passive: true });
  // un tocco fuori dal menu o Esc chiude l'elenco
  const closeAll = () => document.querySelectorAll('.dd.open').forEach(x => x.classList.remove('open'));
  document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeAll(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeAll(); hide(); if (document.activeElement) document.activeElement.blur(); } });
  // touch: il primo tocco apre l'elenco, il secondo segue il link
  document.querySelectorAll('.dd > a').forEach(a => a.addEventListener('click', e => {
    if (!matchMedia('(hover: none)').matches) return;
    const d = a.parentElement;
    if (!d.classList.contains('open')) { e.preventDefault(); document.querySelectorAll('.dd.open').forEach(x => x.classList.remove('open')); d.classList.add('open'); gooBuild(d); }
  }));
})();










