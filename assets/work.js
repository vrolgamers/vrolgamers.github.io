/* Work: passando su un progetto si apre il video sotto la lista (croppato, dall'alto verso il basso).
   Fra la lista e l'anteprima c'è una riga di simboli, cugina della stella della home: segue il mouse in orizzontale,
   ha raggi a sinistra e a destra di lunghezza organica (nuovo "seed" ogni secondo), una piccola esplosione quando
   si passa a un nuovo progetto, i caratteri che cambiano a ritmo fisso (~9,5 al secondo) e sfuma quando si esce. */
(() => {
  const stage = document.querySelector('.wstage'), wv = stage && stage.querySelector('.wv');
  if (!stage || !wv || !matchMedia('(hover: hover)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = null, token = 0;

  /* ---- riga di simboli ---- */
  const line = document.querySelector('.wsym');
  const DG = Array.from('✶⋆🟄𓋈𓄷𓂂→⥲⤦🀐🀧Ⓞ∴⊹⋙≒∷∶∎°⁛⁂⁇');
  const pick = () => DG[(Math.random() * DG.length) | 0];
  const CW = 11, CH = 12;
  let cols = [], C = 0;
  const build = () => {                                   // una griglia di celle: riga centrale + una sopra e una sotto
    if (!line) return;
    C = Math.max(10, Math.floor(line.clientWidth / CW));
    const off = (line.clientWidth - (C - 1) * CW) / 2;
    line.replaceChildren(); cols = [];
    for (let c = 0; c < C; c++) {
      const col = [-1, 0, 1].map(r => {
        const e = document.createElement('i'); e.textContent = pick(); e.className = 'hid' + (r ? ' tail' : '');
        e.style.transform = `translate(${(off + c * CW).toFixed(1)}px, ${CH + r * CH}px) translateX(-50%)`;
        line.appendChild(e); return e;
      });
      cols.push(col);
    }
  };
  build();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });

  // stato della "stella" orizzontale
  const roll = () => Math.round(22 * (.5 + Math.random() * 1.1));      // forte divario fra lati lunghi e corti
  const st = { on: false, sx: -1, tx: 0, A: 0, boom: 0, rise: false, kick: 0, vx: 0,
               R: { n: roll(), s: 0, p: .9 }, L: { n: roll(), s: 0, p: .9 } };
  setInterval(() => { st.R.n = roll(); st.L.n = roll(); }, 1000);     // ogni secondo nuove lunghezze di base
  const step = () => {
    if (!cols.length) return;
    if (st.rise) { st.boom += (1 - st.boom) * .7; if (st.boom > .9) st.rise = false; } else st.boom *= .8;
    st.kick *= .85;
    st.A += ((st.on ? .55 : 0) - st.A) * (st.on ? .35 : .2);
    if (st.sx < 0) st.sx = st.tx; else st.sx += (st.tx - st.sx) * .35;  // la sorgente scivola verso il mouse
    for (const [side, sg] of [[st.R, 1], [st.L, -1]]) {
      const push = st.kick * Math.max(0, sg * st.vx);                   // il movimento allunga il lato verso cui vai
      const target = Math.min(1.4, st.A + st.boom * .85 + push);
      side.s += (target - side.s) * (target > side.s ? .6 : .25);
      side.p = Math.max(.4, Math.min(1, side.p + (Math.random() - .5) * .45));
      side.len = side.n * side.s * side.p;
    }
    const fan = (st.A + st.boom) * 4;                                    // le righe sopra e sotto: un piccolo ventaglio vicino alla sorgente
    const sc = Math.round(st.sx);
    for (let c = 0; c < C; c++) {
      const d = c - sc, side = d >= 0 ? st.R : st.L, ad = Math.abs(d), len = side.len || 0;
      const [up, mid, dn] = cols[c];
      const onMid = ad >= 1 && ad <= len;
      mid.classList.toggle('hid', !onMid);
      if (onMid) mid.style.opacity = Math.max(.15, Math.min(1, (1 - ad / (len + 1)) * 1.4)).toFixed(2);
      const onFan = ad >= 1 && ad <= fan && (ad % 2 === 1 || ad < 2);
      up.classList.toggle('hid', !(onFan && (c + Math.round(st.sx * 3)) % 3 !== 0));
      dn.classList.toggle('hid', !(onFan && (c + Math.round(st.sx * 3)) % 3 !== 1));
    }
  };
  if (line && !reduce) {
    setInterval(step, 50);
    setInterval(() => { for (const col of cols) for (const e of col) if (!e.classList.contains('hid')) e.textContent = pick(); }, 105);
  }
  const table = document.querySelector('.table');
  let lx = null, lt = 0;
  table.addEventListener('mousemove', e => {
    if (!line) return;
    const b = line.getBoundingClientRect();
    st.tx = Math.max(0, Math.min(C - 1, (e.clientX - b.left) / CW));
    const t = performance.now();
    if (lx !== null) { const v = (e.clientX - lx) / Math.max(8, t - lt); if (Math.abs(v) > .05) { st.vx = Math.sign(v); st.kick = Math.min(.9, st.kick + Math.abs(v) * .35); } }
    lx = e.clientX; lt = t; st.on = true;
  });

  /* ---- area dell'anteprima senza video: stella di simboli che segue il mouse ---- */
  // stessa logica della stella della home: raggi su griglia di caratteri (orizzontali, verticali, diagonali e a ~22,5°),
  // lunghezze organiche con nuovo "seed" ogni secondo, spinta nella direzione del movimento, caratteri a ~9,5 cambi al secondo.
  // Quando parte un video la stella si spegne; uscendo dalla lista ritorna.
  const field = document.createElement('div'); field.className = 'wfield'; field.setAttribute('aria-hidden', 'true');
  const star = document.createElement('div'); star.className = 'wstar'; field.appendChild(star); stage.prepend(field);
  const SDIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
  const core = document.createElement('i'); core.textContent = '✶'; star.appendChild(core);
  const sr = SDIRS.map(([dx, dy]) => {
    const m = Math.max(Math.abs(dx), Math.abs(dy)), ux = dx / m, uy = dy / m, len = Math.hypot(dx, dy);
    const base = dy === 0 ? 24 : dx === 0 ? 11 : Math.abs(dx) === Math.abs(dy) ? 14 : 17;
    const roll = () => Math.max(3, Math.round(base * (.5 + Math.random() * 1.1)));
    const nmax = Math.round(base * 1.6), seen = new Set(), cells = [];
    for (let k = 1, k0 = 0; k0 < nmax && k < nmax + 12; k++) {
      const gx = Math.round(k * ux), gy = Math.round(k * uy);
      if (seen.has(gx + ',' + gy)) continue; seen.add(gx + ',' + gy); k0++;
      const e = document.createElement('i'); e.textContent = pick(); e.className = 'hid' + (k0 > base ? ' tail' : '');
      e.style.transform = `translate(${gx * CW}px, ${gy * CH}px)`;
      star.appendChild(e); cells.push([k0, e]);
    }
    return { dx: dx / len, dy: dy / len, n: roll(), roll, cells, s: 0, p: .9 };
  });
  setInterval(() => sr.forEach(r => { r.n = r.roll(); }), 1000);
  const fs = { mx: null, my: null, x: null, y: null, A: 0, kick: 0, vx: 0, vy: 0, lt: 0 };
  addEventListener('mousemove', e => {
    const t = performance.now();
    if (fs.mx !== null) {
      const dx = e.clientX - fs.mx, dy = e.clientY - fs.my, d = Math.hypot(dx, dy), sp = d / Math.max(8, t - fs.lt);
      if (sp > .05) { fs.vx = dx / d; fs.vy = dy / d; fs.kick = Math.min(.9, fs.kick + sp * .3); }
    }
    fs.mx = e.clientX; fs.my = e.clientY; fs.lt = t;
  }, { passive: true });
  const fstep = () => {
    const b = field.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight) return;                     // area fuori schermo: niente lavoro
    const live = stage.classList.contains('live');
    const tx = fs.mx === null ? b.width / 2 : Math.max(0, Math.min(b.width, fs.mx - b.left));
    const ty = fs.my === null ? b.height / 2 : Math.max(0, Math.min(b.height, fs.my - b.top));
    if (fs.x === null) { fs.x = tx; fs.y = ty; } else { fs.x += (tx - fs.x) * .35; fs.y += (ty - fs.y) * .35; }
    star.style.transform = `translate(${Math.round(fs.x / CW) * CW}px, ${Math.round(fs.y / CH) * CH}px)`;   // a scatti sulla griglia, come ASCII art
    const inside = fs.mx !== null && fs.mx >= b.left && fs.mx <= b.right && fs.my >= b.top && fs.my <= b.bottom;
    const aim = live ? 0 : inside ? .8 : .45;
    fs.A += (aim - fs.A) * (aim > fs.A ? .3 : .35);
    fs.kick *= .85;
    core.style.opacity = Math.min(1, fs.A * 1.4).toFixed(2);
    for (const r of sr) {
      const target = Math.min(1.35, fs.A + fs.kick * Math.max(0, r.dx * fs.vx + r.dy * fs.vy));
      r.s += (target - r.s) * (target > r.s ? .55 : .25);
      r.p = Math.max(.4, Math.min(1, r.p + (Math.random() - .5) * .45));
      const L = Math.round(r.n * r.s * r.p), op = Math.min(1, .12 + .75 * r.s).toFixed(2);
      for (const [k, e] of r.cells) { e.classList.toggle('hid', k > L); e.style.opacity = op; }
    }
  };
  if (!reduce) {
    setInterval(fstep, 50);
    setInterval(() => { for (const r of sr) for (const [, e] of r.cells) if (!e.classList.contains('hid')) e.textContent = pick(); core.textContent = pick(); }, 105);
  }

  /* ---- anteprima ---- */
  const clear = () => {
    token++; cur = null; st.on = false; lx = null;
    stage.classList.remove('live'); wv.classList.remove('on'); wv.replaceChildren();
  };
  document.querySelectorAll('.table a[data-wpv]').forEach(a => {
    a.addEventListener('mouseenter', e => {
      if (cur === a) return;
      cur = a; const my = ++token;
      st.on = true; st.rise = true;                                      // nuovo progetto: piccola esplosione sulla riga
      if (line && e.clientX) { const b = line.getBoundingClientRect(); const x = Math.max(0, Math.min(C - 1, (e.clientX - b.left) / CW)); st.tx = x; if (st.A < .05) st.sx = x; }
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      if (a.dataset.poster) v.poster = a.dataset.poster;
      v.src = a.dataset.wpv;
      wv.classList.remove('on'); wv.replaceChildren(v);
      setTimeout(() => {
        if (my !== token) return;
        stage.classList.add('live');
        setTimeout(() => wv.classList.add('on'), 20);
        v.play().catch(() => {});
      }, 90);
    });
  });
  table.addEventListener('mouseleave', clear);
  // copertine e clip leggere scaricate in anticipo, a pagina caricata
  const warm = () => document.querySelectorAll('.table a[data-wpv]').forEach(a => {
    if (a.dataset.poster) new Image().src = a.dataset.poster;
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.dataset.wpv; document.head.appendChild(l);
  });
  if (document.readyState === 'complete') setTimeout(warm, 300); else addEventListener('load', () => setTimeout(warm, 300));
  addEventListener('scroll', () => { if (cur) { const a = cur; cur = null; a.dispatchEvent(new MouseEvent('mouseenter')); } }, { passive: true });
})();
