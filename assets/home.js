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
    if (a.dataset.wpv) return;                                         // lista Work: niente cavo né riquadro, vedi lo sfondo di Work più sotto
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
    d.querySelectorAll('.ddl a[data-wpv]').forEach(a => { new Image().src = a.dataset.wpv; });
    d.querySelectorAll('.ddl a[data-pv]:not([data-wpv])').forEach(a => { if (a.dataset.poster) new Image().src = a.dataset.poster;
      if (a.dataset.video === '1') { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.dataset.pv; document.head.appendChild(l); } else new Image().src = a.dataset.pv; }); };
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
  // clauxdio e Contact sono interruttori (richiesta dell'utente): un clic apre le scritte sopra e sotto il menu, un altro le chiude. Nessuna pagina.
  // .chiusa: dopo il secondo clic restano chiuse anche se il mouse è ancora sulla voce, finché non ne esce
  const sw = [...document.querySelectorAll('.dd-pop')];
  const tel = matchMedia('(hover: none)').matches;
  // telefono: il tondo blu della voce segue le scritte, acceso finché sono aperte e spento quando si chiudono
  const tondo = (d, on) => { const q = d.querySelector(':scope > a').getBoundingClientRect(); d.dispatchEvent(new MouseEvent(on ? 'mouseenter' : 'mouseleave', { clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 })); };
  const stato = () => sw.forEach(d => { const on = d.classList.contains('open'); if (tel && d._on !== undefined && d._on !== on) tondo(d, on); d._on = on; d.querySelector(':scope > a').setAttribute('aria-expanded', on); });
  const apri = (d, on) => { closeAll(); sw.forEach(x => x.classList.remove('hold')); d.classList.toggle('open', on); d.classList.toggle('chiusa', !on);
    if (tel) sw.forEach(x => { if (x !== d) x.classList.add('chiusa'); }); };   // telefono: una sola aperta. Dopo il tocco il browser crede che il dito sia ancora sulla voce di prima e ne teneva aperte le scritte
  sw.forEach(d => { const a = d.querySelector(':scope > a'); a.setAttribute('role', 'button');
    a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); apri(d, !d.classList.contains('open')); if (e.detail) a.blur(); });
    d.addEventListener('mouseleave', () => { if (matchMedia('(hover: hover)').matches) setTimeout(() => d.classList.remove('chiusa')); });
    new MutationObserver(stato).observe(d, { attributes: true, attributeFilter: ['class'] }); });
  stato();
  if (matchMedia('(hover: hover)').matches) document.querySelectorAll('.hd > .dd').forEach(d => d.addEventListener('mouseenter', () => { if (!d.classList.contains('open')) closeAll(); }));   // passando su un'altra voce le scritte lasciano il posto
  // tasto "copy" sotto la mail: copia l'indirizzo e lo conferma per un attimo
  document.querySelectorAll('.copia').forEach(b => { let t = 0; b.addEventListener('click', async () => {
    const m = b.parentElement.querySelector('.pmail').getAttribute('href').replace('mailto:', ''); let ok = true;
    try { await navigator.clipboard.writeText(m); } catch (e) { const i = document.createElement('textarea'); i.value = m; i.readOnly = true; i.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(i); i.select(); i.setSelectionRange(0, 99); ok = document.execCommand('copy'); i.remove(); }
    if (!ok) return; b.textContent = 'copied'; b.classList.add('ok'); clearTimeout(t); t = setTimeout(() => { b.textContent = 'copy'; b.classList.remove('ok'); }, 1600); }); });
  // da Work e Atelier, "Contact" porta qui con le scritte già aperte
  const daFuori = () => { if (location.hash !== '#contact') return; const d = sw.find(x => /#contact/.test(x.querySelector(':scope > a').getAttribute('href')));
    history.replaceState(history.state, '', location.pathname); if (d) setTimeout(() => apri(d, true), 350); };
  daFuori(); addEventListener('hashchange', daFuori);
})();

/* Telefono: toccando e trascinando il dito, la home reagisce
   come al passaggio del mouse: le regole CSS :hover sono copiate su .thv (che si accende sotto il dito)
   e gli script ricevono mouseenter / mouseleave / mousemove nel punto del dito. */
(() => {
  if (!document.body.classList.contains('is-home') || !matchMedia('(hover: none)').matches) return;
  // 1) copia delle regole :hover su .thv (fuori dai blocchi (hover: hover), che sul telefono sarebbero spenti)
  const out = [];
  const walk = (rules, push) => {
    for (const r of rules) {
      if (r.selectorText && r.selectorText.includes(':hover')) push(`${r.selectorText.replace(/:hover/g, '.thv')}{${r.style.cssText}}`);
      else if (r.media && r.cssRules) {
        const inner = []; walk(r.cssRules, x => inner.push(x));
        if (inner.length) push(`@media ${r.conditionText.replace(/\(hover:\s*hover\)/g, '(min-width: 0px)')}{${inner.join('')}}`);
      }
    }
  };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules, x => out.push(x)); } catch (e) {} }
  const st = document.createElement('style'); st.textContent = out.join('\n'); document.head.appendChild(st);

  // 2) il dito
  let on = false, chain = [];
  const fire = (el, type, t, bubbles) => el.dispatchEvent(new MouseEvent(type, { bubbles, cancelable: true, clientX: t.clientX, clientY: t.clientY, view: window }));
  let last = null, start = null, moved = false, sticky = null;
  const update = t => {
    last = { clientX: t.clientX, clientY: t.clientY }; if (!start) start = last; else if (!moved && Math.hypot(last.clientX - start.clientX, last.clientY - start.clientY) > 10) moved = true;
    let el = document.elementFromPoint(t.clientX, t.clientY);
    // aggancio: fra il tasto e la sua lista c'è un piccolo spazio; finché il dito sta lì (o sulla lista) la lista resta aperta
    if (sticky && !(el && sticky.contains(el))) {
      const u = sticky.querySelector('.ddl'), ur = u && u.getBoundingClientRect(), ar = sticky.getBoundingClientRect();
      if (ur && ur.height && t.clientX >= Math.min(ur.left, ar.left) - 12 && t.clientX <= Math.max(ur.right, ar.right) + 12 && t.clientY >= ar.top - 12 && t.clientY <= ur.bottom + 16) el = u;
    }
    const next = []; for (let e = el; e && e !== document.documentElement; e = e.parentElement) next.push(e);
    for (const e of chain) if (!next.includes(e)) { e.classList.remove('thv'); fire(e, 'mouseleave', t, false); fire(e, 'mouseout', t, true); }
    for (const e of next.slice().reverse()) if (!chain.includes(e)) { e.classList.add('thv'); fire(e, 'mouseover', t, true); fire(e, 'mouseenter', t, false); }
    chain = next;
    sticky = next.find(e => e.matches && e.matches('.dd[data-list]')) || null;
    if (el) { fire(el, 'mousemove', t, true); el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: t.clientX, clientY: t.clientY, pointerType: 'mouse' })); }
  };
  const end = e => {
    if (!on) return; on = false;
    // rilasciando dopo un trascinamento, vale come un clic su ciò che sta sotto il dito (un tocco semplice ha già il suo clic)
    const scrolled = inList && !document.documentElement.classList.contains('th-on');
    if (moved && last && !scrolled && e.type === 'touchend') {
      const el = document.elementFromPoint(last.clientX, last.clientY), a = el && el.closest('a[href], button');
      if (a) setTimeout(() => a.click(), 0);
    }
    start = null; moved = false; sticky = null;
    const t = { clientX: -9999, clientY: -9999 };
    for (const el of chain) { el.classList.remove('thv'); fire(el, 'mouseleave', t, false); }
    chain = []; fire(document.body, 'mousemove', t, true);
    document.documentElement.classList.remove('th-on');
  };
  document.addEventListener('touchstart', e => { if (on || e.touches.length > 1) return; on = true; inList = !!(e.target.closest && e.target.closest('.ddl')); document.dispatchEvent(new Event('wpre-prime')); document.documentElement.classList.add('th-on'); update(e.touches[0]); }, { passive: true });
  let inList = false;
  let pend = null, rq = 0;                                         // al massimo un aggiornamento per fotogramma (i telefoni mandano fino a 120 tocchi/s)
  const flush = () => { rq = 0; if (pend && on) update(pend); pend = null; };
  addEventListener('touchmove', e => { if (!on) return; if (!(inList && !document.documentElement.classList.contains('th-on'))) e.preventDefault();
    const t = e.touches[0]; pend = { clientX: t.clientX, clientY: t.clientY }; if (!rq) rq = requestAnimationFrame(flush); }, { passive: false });
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  document.addEventListener('contextmenu', e => e.preventDefault());
})();


/* HOME, hover su Atelier: una sfera di quadrati blu (come quella della pagina Atelier) si apre intorno alla voce e gira piano,
   orientata dal mouse. I quadrati stanno sulla stessa griglia dei simboli del menu (11 x 12 px), così sfera e colonne di simboli
   si fondono; i simboli vicini si colorano di blu (fx.js). Davanti: quadrati pieni e grandi; dietro: piccoli, vuoti e chiari. */
(() => {
  if (!document.body.classList.contains('is-home')) return;
  document.querySelectorAll('.wlg > *').forEach((e, i) => e.style.setProperty('--i', i));   // loghi di Work: entrano uno dopo l'altro
  const dd = document.querySelector('.hd .dd .asf')?.parentElement, a = dd && dd.querySelector(':scope > a');
  if (!a || matchMedia('(hover: none)').matches) return;               // telefono: c'è la sfera piccola in fondo a questo file
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'); cv.id = 'asf'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const N = 150, GOLD = Math.PI * (3 - Math.sqrt(5)), CW = 11, CH = 12;
  const P = Array.from({ length: N }, (_, i) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = GOLD * i; return [Math.cos(t) * r, y, Math.sin(t) * r, Math.random()]; });
  let W = 0, H = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; };
  size(); addEventListener('resize', size);
  let open = 0, target = 0, ang = 0, mx = 0, my = 0, smx = 0, smy = 0, raf = 0, last = 0, col = '#316ac5';
  const frame = now => {
    const dt = Math.min(50, now - (last || now)); last = now;
    const f = dt / 16.7;
    open = reduce ? target : open + (target - open) * (target > open ? .075 : .16) * f;
    if (!reduce) ang += dt * .00055 * (.6 + open);
    smx += (mx - smx) * .06 * f; smy += (my - smy) * .06 * f;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (open < .004 && !target) { raf = 0; last = 0; return; }
    const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const R = Math.max(74, r.width / 2 + 52);
    const ry = ang + smx * .7, rx = -.32 + smy * .55;
    const c1 = Math.cos(ry), s1 = Math.sin(ry), c2 = Math.cos(rx), s2 = Math.sin(rx);
    const cells = new Map();
    for (const [x, y, z, s] of P) {
      const k = Math.max(0, Math.min(1, (open - s * .4) / .6)); if (!k) continue;          // ogni quadrato sboccia col suo ritardo
      const e = k * k * (3 - 2 * k);
      const x1 = x * c1 + z * s1, z1 = -x * s1 + z * c1;
      const y1 = y * c2 - z1 * s2, z2 = y * s2 + z1 * c2;                                  // z2 > 0: verso chi guarda
      const rr = R * (.3 + .7 * e), pf = 3.4 / (3.4 - z2);
      const gx = Math.round(x1 * rr * pf / CW), gy = Math.round(y1 * rr * pf / CH);
      const X = cx + gx * CW, Y = cy + gy * CH;
      if (Math.abs(X - cx) < r.width / 2 + CW * 1.2 && Math.abs(Y - cy) < r.height / 2 + CH * 1.2) continue;   // la voce resta leggibile
      const key = gx + ',' + gy, o = cells.get(key);
      if (!o || o.z < z2) cells.set(key, { X, Y, z: z2, e });
    }
    // dove c'è un simbolo del menu acceso il quadrato lascia il posto al simbolo: le colonne di simboli attraversano la sfera
    const gl = [];
    for (const g of document.querySelectorAll('.dgrow i:not(.hid)')) {
      const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(g.style.transform); if (m) gl.push([+m[1], +m[2] + H / 2]);
    }
    ctx.fillStyle = ctx.strokeStyle = col; ctx.lineWidth = 1;
    for (const c of cells.values()) {
      if (gl.some(([gx, gy]) => Math.abs(gx - c.X) < 8 && Math.abs(gy - c.Y) < 8)) continue;
      const d = (c.z + 1) / 2, sz = 2.5 + 4.5 * d;                                         // 0 dietro -> 1 davanti
      ctx.globalAlpha = (.2 + .8 * d) * c.e;
      if (d < .42) ctx.strokeRect(Math.round(c.X - sz / 2) + .5, Math.round(c.Y - sz / 2) + .5, Math.round(sz), Math.round(sz));
      else ctx.fillRect(Math.round(c.X - sz / 2), Math.round(c.Y - sz / 2), Math.round(sz), Math.round(sz));
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const on = () => { col = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || col; target = 1; go(); };
  const off = () => { target = 0; go(); };
  dd.addEventListener('mouseenter', on); dd.addEventListener('mouseleave', off);
  dd.addEventListener('focusin', on); dd.addEventListener('focusout', off);
  addEventListener('mousemove', e => {
    const r = a.getBoundingClientRect();
    mx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 260)); my = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / 200));
  }, { passive: true });
})();

/* HOME, hover su Work: il montaggio compare a tutto schermo in dissolvenza, fermo al suo posto (niente zoom, riquadri che si allargano, strisce o mosaico: richiesta dell'utente);
   uscendo sfuma via.
   Cliccando su Work, su computer, la lista si apre qui sopra senza cambiare pagina (apri, più sotto). Sotto i 900 px invece il menu sale in cima (fx.js) e l'anteprima con lui, fino al posto esatto che ha nella pagina Work;
   lì la pagina completa la transizione facendo entrare il resto (lang.js + work.js, html.w-from-home). */
(() => {
  if (!document.body.classList.contains('is-home')) return;
  const box = document.getElementById('wpre'), v = box && box.querySelector('video');
  const dd = document.querySelector('.hd .dd .wsc')?.parentElement;
  if (!box || !v || !dd) return;
  if (matchMedia('(hover: none) and (max-width: 900px)').matches) return;   // telefono: in home nessun video dietro; compare solo dentro Work, come sfondo (richiesta dell'utente)
  document.body.appendChild(box);                                       // fuori da <main>: non sfuma col resto durante la salita del menu
  const st = document.createElement('div'); st.className = 'wst'; v.before(st); st.appendChild(v);
  const small = matchMedia('(hover: none), (max-width: 900px)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const load = () => { if (v.getAttribute('src')) return; v.src = (small && v.dataset.msrc) || v.dataset.src; v.preload = 'auto'; v.load(); };
  const sbw = () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;top:-99px;width:60px;height:60px;overflow:scroll'; document.body.appendChild(d); const w = d.offsetWidth - d.clientWidth; d.remove(); return w; };
  let SB = null;
  // misure: quelle salvate dalla pagina Work per questa finestra (work.js); se mancano, le stesse regole del CSS di Work
  const geo = () => {
    const W = innerWidth, H = innerHeight, pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 18;
    let t = null; try { t = JSON.parse(localStorage.getItem('wbox7:' + W + 'x' + H)); } catch (e) {}
    if (SB === null) SB = sbw();
    const h = t ? t.h : W > 800 ? Math.min(H * .50, (W - 2 * pad) * .5) + 43 : (W - SB) * 9 / 16;
    return { pad, h, W, H, to: t || { x: 0, y: 0, w: W - SB, h } };
  };
  const place = () => { if (box.classList.contains('go')) return;
    Object.assign(box.style, { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px' }); };   // in hover: a tutto schermo
  place(); addEventListener('resize', place);
  /* dissolvenza: p = opacità, 0 spento e 1 pieno. Segue una molla senza rimbalzo: parte e arriva piano e, entrando e uscendo in fretta, torna indietro da dove si trova */
  const SU = 8.5, GIU = 11;                                             // velocità di apertura e chiusura (più alto = più veloce)
  let raf = 0, p = 0, vp = 0, verso = 0, prima = 0;
  const disegna = () => { st.style.opacity = p >= 1 ? '' : p.toFixed(4); };
  const chiuso = () => { box.classList.remove('sh'); v.pause(); try { v.currentTime = 0; } catch (e) {} };   // già pronto sul primo fotogramma per la prossima volta
  const passo = now => {
    let dt = Math.min(.05, Math.max(0, (now - prima) / 1000)); prima = now; const w = verso ? SU : GIU;
    for (; dt > 0; dt -= .004) { const d = Math.min(dt, .004); vp += (w * w * (verso - p) - 2 * w * vp) * d; p += vp * d; }
    p = Math.min(1, Math.max(0, p));
    const fine = calm || (Math.abs(verso - p) < .0008 && Math.abs(vp) < .02);
    if (fine) { p = verso; vp = 0; }
    disegna();
    if (!fine) raf = requestAnimationFrame(passo); else { raf = 0; if (!verso) chiuso(); }
  };
  const muovi = a => {
    if (verso === a) return; verso = a;
    if (a && !box.classList.contains('sh')) { p = vp = 0; disegna(); }
    if (a) box.classList.add('sh');
    if (!raf) { prima = performance.now(); raf = requestAnimationFrame(passo); }
  };
  document.addEventListener('wpre-prime', () => { load(); v.muted = true; const p = v.play(); if (p && p.then) p.then(() => { if (!box.classList.contains('on')) v.pause(); }).catch(() => {}); });   // telefono: un tocco abilita il play
  let aperta = false;                                                   // Work aperta da qui: da quel momento il video non si ferma più
  const on = () => { load(); if (!box.classList.contains('go')) place(); box.classList.add('on'); muovi(1); v.play().catch(() => {}); };
  const off = () => { if (aperta || box.classList.contains('go')) return; box.classList.remove('on'); muovi(0); };
  dd.addEventListener('mouseenter', on); dd.addEventListener('mouseleave', off);
  dd.addEventListener('focusin', on); dd.addEventListener('focusout', off);
  addEventListener('mousemove', load, { passive: true, once: true });     // al primo movimento del mouse: quando si arriva su Work il video è già pronto
  /* testi che invertono: dove il video passa dietro un testo (menu centrale e angoli) questo diventa bianco; la parte coperta dipende dal
     riquadro del video in quel momento (posizione, dimensione e apertura clip-path), calcolata a ogni fotogramma finché serve */
  const txt = [...document.querySelectorAll('.hd > a, .hd > .dd > a, .hd .langs button, .hud')]; txt.forEach(e => e.classList.add('ivx'));
  const vis = () => {
    if (!box.classList.contains('sh') && !box.classList.contains('go')) return null;
    const r = box.getBoundingClientRect(); let t = 0, b = 0, l = 0, rr = 0;
    const cp = getComputedStyle(box).clipPath, m = /inset\(([^)]*)\)/.exec(cp || '');
    if (m) { const u = m[1].trim().split(/\s+/).map((x, i) => parseFloat(x) / (/%/.test(x) ? 100 : 1) * (/%/.test(x) ? (i % 2 ? r.width : r.height) : 1) || 0);
      t = u[0]; rr = u.length > 1 ? u[1] : u[0]; b = u.length > 2 ? u[2] : u[0]; l = u.length > 3 ? u[3] : rr; }
    return { l: r.left + l, t: r.top + t, r: r.right - rr, b: r.bottom - b };
  };
  let ivRun = false;
  const ivTick = () => {
    const V = vis(); let any = false;
    for (const e of txt) {
      let c = 0;
      if (V) { const q = e.getBoundingClientRect();                      // quanto del testo è coperto dal video, per quanto il video si vede
        const w = Math.min(q.right, V.r) - Math.max(q.left, V.l), a = Math.min(q.bottom, V.b) - Math.max(q.top, V.t), ar = w > 0 && a > 0 ? w * a * p : 0;
        if (q.width * q.height > 0) c = Math.min(1, ar / (q.width * q.height) * 1.6); }
      const iv = +(e._iv || 0), n = iv + (c - iv) * (c > iv ? .5 : .3);
      e._iv = n < .01 ? 0 : n; e.style.setProperty('--iv', e._iv.toFixed(3)); if (e._iv) any = true;
    }
    if ((V || any) && document.body.classList.contains('is-home')) requestAnimationFrame(ivTick); else ivRun = false;
  };
  const ivStart = () => { if (!ivRun) { ivRun = true; requestAnimationFrame(ivTick); } };
  new MutationObserver(ivStart).observe(box, { attributes: true, attributeFilter: ['class'] });
  ivStart();
  // clic su Work: l'anteprima sale col menu fino al suo posto nella pagina Work
  document.addEventListener('hd-slide', e => {
    if (!/\/work\.html$/.test(e.detail.to)) return;
    on(); const g = geo(), r = box.getBoundingClientRect();
    box.classList.add('go');
    try { sessionStorage.setItem('wpre-t', JSON.stringify({ t: v.currentTime || 0, at: Date.now() })); } catch (err) {}   // il video di Work riprende da qui, senza ripartire da capo
    // Solo trasformazioni "leggere" (nessun ricalcolo del layout a ogni fotogramma): il riquadro resta a tutto schermo e si chiude con clip-path,
    // mentre il video si sposta e si riduce in modo uniforme (stessa inquadratura "cover" che avrà nella pagina Work, quindi nessuno scatto all'arrivo).
    const W = innerWidth, H = innerHeight, vw = v.videoWidth || 2560, vh = v.videoHeight || 1440, to = g.to;
    const s0 = Math.max(W / vw, H / vh), s1 = Math.max(to.w / vw, to.h / vh), k = s1 / s0;
    const dx = (to.x + to.w / 2) - W / 2, dy = (to.y + to.h / 2) - H / 2, opt = { duration: e.detail.ms || 850, easing: 'cubic-bezier(.65, 0, .3, 1)', fill: 'forwards' };
    Object.assign(box.style, { left: '0px', top: '0px', width: W + 'px', height: H + 'px' });
    // il video prende la sua misura intera (anche la parte fuori dallo schermo): se restasse largo quanto la finestra, rimpicciolendosi lascerebbe barre nere ai lati
    Object.assign(v.style, { position: 'absolute', maxWidth: 'none', width: vw * s0 + 'px', height: vh * s0 + 'px', left: (W - vw * s0) / 2 + 'px', top: (H - vh * s0) / 2 + 'px' });
    // l'ultimo fotogramma passa alla pagina Work, che lo tiene finché il suo video è pronto
    setTimeout(() => { try { if (v.readyState < 2) return; const c = document.createElement('canvas'), n = Math.min(1280, vw); c.width = n; c.height = Math.round(n * vh / vw);
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); sessionStorage.setItem('wpre-f', c.toDataURL('image/jpeg', .8)); } catch (err) {} }, (e.detail.ms || 850) - 20);
    v.style.willChange = 'transform'; box.style.willChange = 'clip-path';
    box.animate([{ clipPath: getComputedStyle(box).clipPath }, { clipPath: 'inset(' + to.y + 'px ' + (W - to.x - to.w) + 'px ' + (H - to.y - to.h) + 'px ' + to.x + 'px)' }], opt);
    v.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')' }], opt);
  });
  /* clic su Work (computer): il documento resta questo e diventa la pagina Work. Il video è sempre lo stesso elemento, mai ricaricato, quindi non si ferma (si sposta solo con transform):
     il menu sale in cima e il riquadro della lista gli scorre sopra da destra. L'indirizzo diventa work.html; "indietro" ricarica la home. */
  let docP = null;
  const prep = () => docP || (docP = fetch('work.html').then(r => r.ok ? r.text() : Promise.reject()).then(t => new DOMParser().parseFromString(t, 'text/html')).catch(() => { docP = null; return null; }));
  dd.addEventListener('mouseenter', prep); dd.addEventListener('focusin', prep);
  const apri = async (x, y) => {
    if (aperta) return; aperta = true; on();
    const d = await prep(); if (!d || !d.querySelector('main')) { location.href = 'work.html'; return; }
    const pil = dd.querySelector('.pil path[d]')?.parentNode;
    dd.dispatchEvent(new MouseEvent('mouseleave', { clientX: x, clientY: y }));
    const body = document.body, root = document.documentElement, p0 = p, y0 = document.querySelector('.hd').getBoundingClientRect().top;
    cancelAnimationFrame(raf); raf = 0; window.__svuota && window.__svuota(); window.__spa = true; window.__xy = { x, y };
    const row = document.querySelector('.dgrow');                       // i simboli attorno alla voce sfumano via
    if (row) { const r = row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); r.onfinish = () => row.remove(); }
    [...body.children].forEach(n => { if (n !== box && n !== row && n.tagName !== 'SCRIPT') n.remove(); });
    root.classList.remove('intro', 'intro-ok', 'th-on'); root.classList.add('w-apre'); body.className = 'is-work';
    box.className = 'wstage go'; box.removeAttribute('style'); box.removeAttribute('aria-hidden');
    st.className = 'wst wbox'; st.removeAttribute('style'); v.className = 'wmont';
    const ob = d.querySelector('.wbox'); if (ob) { ['role', 'tabindex', 'aria-label'].forEach(k => st.setAttribute(k, ob.getAttribute(k))); st.append(...ob.querySelectorAll('.wk')); }
    const hd = d.querySelector('.hd'), main = d.querySelector('main'), fd = d.querySelector('.fd');
    body.prepend(hd); box.after(main, fd); document.title = d.title; history.pushState({ spa: 1 }, '', 'work.html');
    addEventListener('popstate', () => { if (!/\/work\.html$/.test(location.pathname)) location.reload(); });
    root.style.setProperty('--hdh', hd.offsetHeight + 'px');
    const w = hd.children[1]; root.style.setProperty('--wl', w.offsetLeft + w.offsetWidth + (parseFloat(getComputedStyle(root).getPropertyValue('--pad')) || 18) + 'px');   // il taglio sta subito a destra di Work (come in work.js)
    if (pil) { pil.setAttribute('class', 'pil fix'); pil.style.animation = 'none'; w.querySelector('a').append(pil); }   // il contorno già pieno passa alla nuova voce, poi lo rifà fx.js
    // un solo movimento fluido, a cascata (richiesta dell'utente): le voci del menu salgono una dopo l'altra, intanto entra da destra il riquadro e le righe della lista arrivano in scala, rapide
    const E = 'cubic-bezier(.5, 0, .1, 1)', B = 'backwards', SU = 540, PS = 45, A = 130, T = 620, R0 = A + 290, PR = 22, TR = 480;   // SU/PS: salita del menu e scarto fra le voci; A/T: riquadro; R0/PR/TR: righe
    const righe = [...main.querySelectorAll('.work-head, .table > li'), ...fd.children], fine = calm ? 0 : Math.max(A + T, R0 + (righe.length - 1) * PR + TR, SU + PS * 3) + 30;
    if (!calm) {
      const voci = [...hd.querySelectorAll(':scope > .dd')], x0 = main.getBoundingClientRect().left;
      const quando = e => { for (let q = 0; q <= 1; q += .005) if (3 * q * q * (1 - q) + q * q * q >= e) return 1.5 * q * (1 - q) ** 2 + .3 * q * q * (1 - q) + q ** 3; return 1; };   // a che punto del tempo la curva E arriva a e
      voci.forEach((c, n) => c.animate([{ top: y0 + 'px' }, { top: '0px' }], { duration: SU, delay: n * PS, easing: E, fill: B }));   // "top" e non transform: il testo resta uguale (vedi fx.js)
      [main, fd].forEach(e => e.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: T, delay: A, easing: E, fill: B }));
      v.animate([{ transform: 'none' }, {}], { duration: T - 60, delay: A, easing: E, fill: B });   // il video si centra a sinistra, appena in anticipo sul riquadro della lista
      righe.forEach((r, n) => r.animate([{ opacity: 0, translate: '90px 0' }, { opacity: 1, translate: '0 0' }], { duration: TR, delay: R0 + n * PR, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: B }));
      voci.slice(2).forEach(c => { const a = c.querySelector('a'), r = a.getBoundingClientRect(), e = 1 - (r.left + r.width / 2 - x0) / (innerWidth - x0);   // bianche finché dietro c'è il video, scure appena il riquadro le raggiunge
        a.animate([{ color: '#fff' }, {}], { duration: 90, delay: Math.max(0, A + T * quando(e) - 45), fill: B }); });
      if (p0 < 1) st.animate([{ opacity: p0 }, { opacity: 1 }], 350);
    }
    // gli script della pagina Work partono a movimento finito, così non lo fanno scattare
    setTimeout(() => { root.classList.remove('w-apre');
      d.querySelectorAll('body script[src]').forEach(z => { const n = document.createElement('script'); if (/site\.js/.test(z.getAttribute('src'))) n.type = 'module'; n.async = false; n.src = z.getAttribute('src'); body.append(n); }); }, fine);
  };
  addEventListener('click', e => {                                      // prima di fx.js (window, in cattura)
    const a = e.target.closest && e.target.closest('.hd > .dd > a');
    if (!a || a.parentElement !== dd || innerWidth <= 900 || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); e.stopImmediatePropagation(); apri(e.clientX, e.clientY);
  }, true);
  addEventListener('pageshow', e => { if (e.persisted) { box.classList.remove('go', 'on'); box.getAnimations().forEach(a => a.cancel()); v.getAnimations().forEach(a => a.cancel()); v.removeAttribute('style'); place(); cancelAnimationFrame(raf); raf = verso = p = vp = 0; disegna(); chiuso(); } });
})();

/* TELEFONO, home: senza mouse il menu non ha hover, quindi intorno alle voci c'è sempre una piccola animazione a riposo (richiesta dell'utente, 30/12/2026).
   Riprende l'effetto che ogni voce ha su computer, molto più piccolo: Work una stellina di simboli in bianco e nero con qualche blu, clauxdio la stessa ma di sole stelline, Contact di sole freccette, Atelier una piccola sfera di pochi quadrati blu
   grande quanto la scritta. Ogni voce resta nel suo spazio, senza toccare le vicine (richiesta dell'utente, iPhone 13 mini).
   Un solo canvas, una striscia al centro dello schermo. Su telefono gli effetti grandi del computer (stella in fx.js, sfera qui sopra) sono spenti: toccando una voce si accende un po' di più questo. */
(() => {
  if (!document.body.classList.contains('is-home') || !matchMedia('(hover: none)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  const cv = document.createElement('canvas'); cv.id = 'riposo'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), CW = 9, CH = 10, HH = 140;
  const DG = Array.from('✶⋆→⥲⤦∴⊹⋙≒∷∶∎°⁛⁂'), pick = q => { const D = q || DG; return D[(Math.random() * D.length) | 0]; };
  // clauxdio solo stelline, Contact freccette orientate verso la scritta e quadratini (richiesta dell'utente, 31/12/2026; __frecce e __segno in fx.js); niente ↗ ↔ ✴ ✳: su iPhone diventano emoji
  const STELLINE = Array.from('✶⋆✦✧✷⋆'), FRECCE = (dx, dy) => window.__frecce(dx, dy);
  // raggi: [dx, dy, lunghezza in simboli]; forza: opacità
  const TIPI = {
    brand:   { forza: 1.2, raggi: [[0, -1, 2.8], [0, 1, 2.8], [1, -1, 1.1], [-1, -1, 1.1], [1, 1, 1.1], [-1, 1, 1.1]] },
    contact: { forza: 1.2, raggi: [[0, -1, 2.8], [0, 1, 2.8], [1, -1, 1.4], [-1, -1, 1.4], [1, 1, 1.4], [-1, 1, 1.4]] },   // frecce ferme al loro posto, solo orientate verso la scritta (richiesta dell'utente)
    work:    { forza: 1.2, raggi: [[0, -1, 2.8], [0, 1, 2.8], [1, -1, 1.1], [-1, -1, 1.1], [1, 1, 1.1], [-1, 1, 1.1]] },
    atelier: { forza: .8, raggi: [], sfera: 28 },
  };
  // clauxdio e Contact aperti: intorno al loro ovale blu c'è la stella, viva finché le scritte restano aperte (richiesta dell'utente)
  const STELLA = [[0, -1, 3.2], [0, 1, 3.2], [1, -1, 1.6], [-1, -1, 1.6], [1, 1, 1.6], [-1, 1, 1.6], [1, 0, 1.6], [-1, 0, 1.6]];
  const voci = [...document.querySelectorAll('.hd > a, .hd > .dd > a')].map((a, i) => {
    const h = a.getAttribute('href') || '', tipo = a.classList.contains('brand') ? 'brand' : /work/.test(h) ? 'work' : /personal|atelier/.test(h) ? 'atelier' : 'contact', T = TIPI[tipo];
    const fai = R => R.map(([dx, dy, n]) => ({ dx, dy, n, D: tipo === 'brand' ? STELLINE : tipo === 'contact' ? FRECCE(dx, dy) : null, f: Math.random() * 6.3, w: .5 + Math.random() * .6,
      c: Array.from({ length: Math.ceil(n * 1.2) }, () => ({ s: pick(tipo === 'brand' ? STELLINE : tipo === 'contact' ? FRECCE(dx, dy) : null), t: 0, b: Math.random() })) }));
    return { a, i, tipo, T, vis: T.sfera && root.classList.contains('arrive') ? 1 : 0, st: 0, raggi: fai(T.raggi), stella: tipo === 'brand' || tipo === 'contact' ? fai(STELLA) : [] };
  });
  let W = 0, dpr = 1, sym = '', acc = '', last = 0, giu = 1, t = reduce ? 3 : 0;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; cv.width = W * dpr; cv.height = HH * dpr;
    const s = getComputedStyle(root); sym = '400 9px ' + s.getPropertyValue('--sym'); acc = s.getPropertyValue('--acc').trim(); };
  size(); addEventListener('resize', size);
  const GIRO = 5, PASSO = .8, VEL = 13;                              // onda leggera che scurisce i simboli: ogni quanti secondi, ritardo fra una voce e l'altra, velocità (simboli al secondo)
  // Work e Atelier: ogni tanto la scritta cresce appena e diventa blu, poi torna nera, una dopo l'altra: si capisce che si toccano (richiesta dell'utente)
  const LAMPO = 1500;
  const lampo = v => { const d = v.a.closest('.hd > *'); if (v.vis < .8 || d.classList.contains('thv') || document.querySelector('.hd .dd.open')) return;
    v.a.classList.add('lampo'); setTimeout(() => v.a.classList.remove('lampo'), LAMPO * .55); };   // colore e grandezza: .lampo in style5.css
  const frame = now => {
    if (!document.body.classList.contains('is-home')) { cv.remove(); return; }   // aperto Work senza cambiare pagina
    requestAnimationFrame(frame);
    if (now - last < (reduce ? 400 : 32)) return;                       // 30 fotogrammi al secondo bastano
    const dt = Math.min(.1, (now - last) / 1000); last = now; if (!reduce) t += dt;
    const via = root.classList.contains('hd-slide'), aperto = !!document.querySelector('.hd .dd.open');
    giu += ((aperto ? 0 : 1) - giu) * Math.min(1, dt * 7);              // scritte aperte sopra e sotto il menu: le altre voci si calmano, resta la stella di quella aperta
    const o = cv.getBoundingClientRect(), RS = voci.map(v => v.a.getBoundingClientRect());
    const libero = (x, y) => !RS.some(r => x > r.left - 5 && x < r.right + 5 && y + o.top > r.top - 6 && y + o.top < r.bottom + 6);   // mai sopra una voce
    const TX = aperto ? [...document.querySelectorAll('.hd .dd.open .pl')].map(e => e.getBoundingClientRect()) : [];
    const fuori = (x, y) => libero(x, y) && !TX.some(r => x > r.left - 6 && x < r.right + 6 && y + o.top > r.top - 8 && y + o.top < r.bottom + 8);   // la stella non copre mai le scritte
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, HH); ctx.font = sym; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 1;
    voci.forEach((v, i) => {
      const r = RS[i], cx = r.left + r.width / 2, cy = r.top + r.height / 2 - o.top;
      const pronta = !via && Math.abs(cy - HH / 2) < 12 && (!root.classList.contains('intro') || root.classList.contains('intro-ok') || v.a.closest('.hd > *').classList.contains('vis'));
      v.vis += ((pronta ? 1 : 0) - v.vis) * Math.min(1, dt * (pronta ? 1.8 : 14)); if (v.vis < .01) return;
      if (!reduce && (v.tipo === 'work' || v.T.sfera)) { const giro = Math.floor((t - 1.5 - i * PASSO) / GIRO); if (giro !== v.giro) { if (giro >= 0) lampo(v); v.giro = giro; } }
      const onda = reduce ? -9 : ((t - 1.5 - i * PASSO + GIRO * 9) % GIRO) * VEL, F = v.T.forza * v.vis * (v.a.closest('.hd > *').classList.contains('thv') ? 1.4 : 1);
      if (v.T.sfera) {                                                  // Atelier: piccola sfera di quadrati (sferetta, in fx.js: è la stessa che resta intorno alla voce dentro Atelier)
        window.__sferaK = v.vis * giu; if (window.__sferetta && !(window.__sferaMia && __sferaMia())) __sferetta(ctx, cx, cy, r.width, reduce ? 3 : null, v.vis, v.vis * giu, acc);
      }
      v.st += ((v.a.parentElement.classList.contains('open') ? 1 : 0) - v.st) * Math.min(1, dt * 6);
      if (window.__stella && __stella(v.a) > .12) return;              // al tocco c'è la stella grande di fx.js: intanto questi simboli si fanno da parte
      if (v.st > .01) for (const g of v.stella) {
        const L = g.n * v.st * (.72 + .24 * Math.sin(t * (g.w + .5) + g.f) + .12 * Math.sin(t * g.w * 3 + g.f * 2));
        g.c.forEach((c, k) => {
          const a = Math.min(1, L - k); if (a <= 0) return;
          const x = g.dy ? cx + g.dx * (k + 2) * CW : (g.dx > 0 ? r.right + 5 : r.left - 5) + g.dx * (k + 1) * CW, y = cy + g.dy * (k + 2.2) * CH;   // l'ovale sporge un po' dalla scritta
          if (x < 7 || x > W - 7 || !fuori(x, y)) return;
          if (!reduce && t > c.t) { if (c.t) c.s = pick(g.D); c.t = t + .25 + Math.random() * .6; c.b = Math.random(); }
          ctx.fillStyle = __tono(c.b); ctx.globalAlpha = a * v.st * v.vis * (1 - .1 * k); __segno(ctx, c.s, x, y);
        });
      }
      const lato = cx;
      for (const g of v.raggi) {
        const m = Math.max(Math.abs(g.dx), Math.abs(g.dy)), L = g.n * (.62 + .26 * Math.sin(t * g.w + g.f) + .12 * Math.sin(t * g.w * 2.7 + g.f * 2)), da = v.T.sfera ? 4 : 0;   // il raggio respira; quelli di Atelier escono dalla sfera
        g.c.forEach((c, k) => {
          const a = Math.min(1, L - k); if (a <= 0) return;
          const n = k + 2 + da, x = g.dy ? lato + Math.round(n * g.dx / m) * CW : (g.dx > 0 ? r.right - 11 : r.left + 11) + g.dx * (k + 1) * CW, y = cy + Math.round(n * g.dy / m) * CH;   // orizzontali: di fianco alla scritta
          if (x < 7 || x > W - 7 || (g.dy && !libero(x, y))) return;
          if (!reduce && t > c.t) { if (c.t) c.s = pick(g.D); c.t = t + .3 + Math.random() * .7; c.b = Math.random(); }
          const d = onda - k, su = d > -.7 && d < 2.5;
          ctx.fillStyle = __tono(c.b); ctx.globalAlpha = a * Math.min(1, F * (1 - .5 * k / g.n) + (su ? .3 * v.vis : 0)) * giu;
          __segno(ctx, c.s, x, y);
        });
      }
    });
    ctx.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
})();

/* TELEFONO, home: il video di sfondo di Work si scarica già qui, con calma, così aprendo Work è pronto (richiesta dell'utente: ci metteva troppo). Stesso file e stesso indirizzo che chiede work.js (carica) */
(() => {
  const v = document.querySelector('#wpre video');
  if (!v || !v.dataset.v || !document.body.classList.contains('is-home') || !matchMedia('(hover: none) and (max-width: 900px) and (orientation: portrait)').matches || navigator.connection?.saveData) return;
  const u = v.canPlayType('video/mp4; codecs="hvc1.1.6.L120.90"') === 'probably' && v.dataset.vh || v.dataset.v;
  const via = () => setTimeout(() => fetch(u, { priority: 'low' }).then(r => r.blob()).catch(() => {}), 1500);
  if (document.readyState === 'complete') via(); else addEventListener('load', via, { once: true });
})();
