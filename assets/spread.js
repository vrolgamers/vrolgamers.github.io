// Work / Atelier: i nomi dei progetti si dispongono in cerchio attorno alla voce (centro sulla scritta), simmetrici.
// Restano finché non si passa su un'altra voce. Passando su un nome: anteprima di lato, cavo ed etichetta.
// Solo con mouse e schermo largo.
(() => {
  const mq = matchMedia('(hover: hover) and (min-width: 801px)');
  const pv = document.getElementById('pv'), lab = document.getElementById('pvlab'), wire = document.getElementById('wire');
  const dds = [...document.querySelectorAll('.dd[data-spread]')];
  if (!pv || !dds.length) return;
  const NS = 'http://www.w3.org/2000/svg';
  const layer = document.createElement('nav'); layer.id = 'spread'; document.body.append(layer);
  let active = null, cur = null, ring = null;

  const clearPreview = () => {
    cur = null; pv.classList.remove('on', 'show'); pv.replaceChildren(); pv.removeAttribute('style');
    if (lab) lab.classList.remove('on');
    wire.replaceChildren(); wire.style.display = 'none';
  };
  const close = () => {
    if (!active) return;
    active.classList.remove('spread-on'); active = null; layer.replaceChildren(); layer.classList.remove('on'); clearPreview();
  };

  // cerchio centrato sulla voce; nessun nome sulla riga del menu (a ore 3 e ore 9)
  const place = () => {
    const links = [...layer.children], n = links.length; if (!n || !active) return;
    const L = active.querySelector(':scope > a').getBoundingClientRect(), cx = L.left + L.width / 2, cy = L.top + L.height / 2;
    const wmax = Math.max(...links.map(a => a.offsetWidth));
    const R = Math.max(110, Math.min(cx - wmax - 8, innerWidth - cx - wmax - 8, cy - 30, innerHeight - cy - 30, Math.min(innerWidth, innerHeight) * 0.23));
    const start = -90 + (n % 4 === 0 ? 180 / n : 0);
    links.forEach((a, i) => {
      const t = (start + i * 360 / n) * Math.PI / 180;
      a.style.left = (cx + R * Math.cos(t)) + 'px'; a.style.top = (cy + R * Math.sin(t)) + 'px';
      const out = Math.max(-1, Math.min(1, Math.cos(t) * 2.2));                 // il testo si apre verso l'esterno del cerchio
      a.style.transform = `translate(${-(1 - out) * 50}%, -50%)`;
    });
    ring = { cx, cy, R, wmax };
  };

  // il cavo esce dal lato esterno del nome e raggiunge il lato dell'anteprima, senza attraversare il cerchio
  const cable = (a, P, right) => {
    const A = a.getBoundingClientRect(), ay = A.top + A.height / 2;
    const sx = right ? A.right + 4 : A.left - 4, edge = right ? P.left - 1 : P.right + 1;
    const ye = Math.max(P.top + 16, Math.min(P.bottom - 16, ay)), xm = right ? edge - 18 : edge + 18;
    const room = right ? xm - sx : sx - xm;
    let pts = Math.abs(ye - ay) < 1 || room < 8 ? [[sx, ay], [edge, ay]] : [[sx, ay], [xm, ay], [xm, ye], [edge, ye]];
    // nome dalla parte opposta all'anteprima: il cavo gira attorno al cerchio invece di attraversarlo
    const nameRight = A.left + A.width / 2 >= ring.cx - 2;
    if (nameRight !== right) {
      const up = ay < ring.cy, yo = up ? Math.max(8, ring.cy - ring.R - 28) : Math.min(innerHeight - 8, ring.cy + ring.R + 28);
      const between = [...layer.children].map(e => e.getBoundingClientRect()).filter(r => (right ? r.left + r.width / 2 < ring.cx : r.left + r.width / 2 > ring.cx) && (up ? r.top <= A.top + 1 : r.bottom >= A.bottom - 1));
      const x = right ? Math.max(6, Math.min(A.left, ...between.map(r => r.left)) - 18) : Math.min(innerWidth - 6, Math.max(A.right, ...between.map(r => r.right)) + 18);
      pts = [[right ? A.left - 4 : A.right + 4, ay], [x, ay], [x, yo], [xm, yo], [xm, ye], [edge, ye]];
    }
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    const c = 4;
    for (let i = 1; i < pts.length - 1; i++) {
      const [p0, p1, p2] = [pts[i - 1], pts[i], pts[i + 1]];
      const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const k1 = Math.min(c, l1 / 2), k2 = Math.min(c, l2 / 2);
      d += `L${p1[0] - (p1[0] - p0[0]) / l1 * k1} ${p1[1] - (p1[1] - p0[1]) / l1 * k1}L${p1[0] + (p2[0] - p1[0]) / l2 * k2} ${p1[1] + (p2[1] - p1[1]) / l2 * k2}`;
    }
    d += `L${pts[pts.length - 1][0]} ${pts[pts.length - 1][1]}`;
    wire.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
    const path = document.createElementNS(NS, 'path'); path.setAttribute('d', d); path.setAttribute('pathLength', '1');
    const pad = ([x, y]) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pad'); g.innerHTML = `<circle cx="${x}" cy="${y}" r="2.7"/><circle cx="${x}" cy="${y}" r="0.9" class="hole"/>`; return g; };
    const end = pad(pts[pts.length - 1]); end.style.visibility = 'hidden';
    wire.replaceChildren(path, pad(pts[0]), end); wire.style.display = 'block';
    return { path, end };
  };

  const preview = a => {
    clearPreview();
    const src = a.dataset.pv; if (!src) return;
    cur = a;
    // anteprima oltre il cerchio: a destra se c'è più spazio o il nome è a destra, altrimenti a sinistra
    const w0 = +a.dataset.w || 1000, h0 = +a.dataset.h || 1000, A = a.getBoundingClientRect();
    const out = ring.R + ring.wmax + 22, roomR = innerWidth - (ring.cx + out) - 14, roomL = ring.cx - out - 14;
    const nameRight = A.left + A.width / 2 >= ring.cx - 2;
    const right = (nameRight ? roomR : roomL) >= 180 ? nameRight : roomR >= roomL;     // di norma dallo stesso lato del nome
    const room = Math.max(240, right ? roomR : roomL);
    const k = Math.min(1, Math.min(room, 560) / w0, innerHeight * 0.6 / h0), w = w0 * k, h = h0 * k;
    const left = right ? Math.min(ring.cx + out, innerWidth - 14 - w) : Math.max(14, ring.cx - out - w);
    const top = Math.max(60, Math.min(innerHeight - h - 14, ring.cy - h / 2)), P = { left, top, right: left + w, bottom: top + h };
    let el;
    if (a.dataset.video === '1') { el = document.createElement('video'); el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto'; el.src = src; }
    else { el = new Image(); el.alt = ''; el.src = src; }
    el.style.cssText = `width:${w}px;height:${h}px;max-width:none;max-height:none`;
    pv.replaceChildren(el); pv.style.cssText = `left:${left}px;top:${top}px;transform:none`; pv.classList.add('on');
    const line = cable(a, P, right), ease = 'cubic-bezier(.2, .8, .2, 1)';
    const done = () => {
      if (cur !== a) return;
      line.end.style.visibility = 'visible'; pv.classList.add('show');
      const txt = (document.documentElement.getAttribute('data-lang') === 'it' ? a.dataset.labit : a.dataset.lab) || a.dataset.lab;
      if (lab && txt) {
        lab.replaceChildren(...txt.split('\n').map((l, i) => { const e = document.createElement('span'); e.textContent = l; if (!i) e.className = 'n'; return e; }));
        lab.classList.add('on'); lab.style.left = (left - 2) + 'px'; lab.style.top = Math.max(4, top - lab.offsetHeight - 2) + 'px';
      }
      el.animate([{ scale: 0 }, { scale: 1 }], { duration: 240, easing: ease });
      if (el.tagName === 'VIDEO') el.play().catch(() => {});
    };
    line.path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 240, easing: ease, fill: 'forwards' }).finished.then(done).catch(() => {});
  };

  const open = dd => {
    if (!mq.matches || active === dd) return;
    close(); active = dd; dd.classList.add('spread-on');
    const label = dd.querySelector(':scope > a');
    const sources = [...dd.querySelectorAll('.ddl li a')];
    const extra = document.createElement('a');       // voce in più: porta alla pagina e rende pari (quindi simmetrico) il numero di nomi
    extra.href = label.getAttribute('href'); extra.innerHTML = dd.dataset.spread;
    (sources.length % 2 ? [...sources, extra] : sources).forEach(src => {     // la voce in più serve solo se i nomi sono dispari
      const a = document.createElement('a'); a.className = 'sp-i'; a.href = src.getAttribute('href'); a.innerHTML = src.innerHTML;
      Object.assign(a.dataset, src.dataset);
      a.addEventListener('mouseenter', () => preview(a)); a.addEventListener('focus', () => preview(a));
      a.addEventListener('mouseleave', clearPreview); a.addEventListener('blur', clearPreview);
      layer.append(a);
    });
    layer.classList.add('on'); place();
  };

  dds.forEach(dd => {
    const a = dd.querySelector(':scope > a');
    a.addEventListener('mouseenter', () => open(dd));
    a.addEventListener('focus', () => open(dd));
  });
  // si chiude solo passando su un'altra voce del menu (o con Esc)
  document.querySelectorAll('.hd > a, .hd > .dd:not([data-spread]) > a, .hd .langs button').forEach(el => {
    el.addEventListener('mouseenter', close); el.addEventListener('focus', close);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('resize', () => { if (!mq.matches) close(); else { clearPreview(); place(); } });
})();
