// Atelier come un programma a nodi: ogni lavoro è un nodo quadrato con un attacco a sinistra e uno a destra; i testi
// sono nodi con gli stessi attacchi. I cavi uniscono un attacco a un altro (testo -> immagini, immagine -> immagine...).
// La disposizione (posizioni, testi, cavi) sta in atelier_layout.json; se manca si parte dalle file per anno.
// Aperto dal PC (localhost / pannello) compaiono i tasti «Modifica» e «Crea nodo di testo»: si sposta tutto, si collegano
// gli attacchi con due clic (destro -> sinistro) e si salva. Sul sito pubblico i tasti non ci sono.
(() => {
  const root = document.querySelector('[data-an]');
  if (!root) return;
  const NS = 'http://www.w3.org/2000/svg';
  const stage = root.querySelector('.an-stage'), svg = root.querySelector('.an-wire'), rowsBox = root.querySelector('.an-rows');
  const pop = root.querySelector('.an-pop'), lab = root.querySelector('.an-lab');
  const rows = [...root.querySelectorAll('.an-row')];
  const nodes = [...root.querySelectorAll('.an-n')];
  const bySlug = Object.fromEntries(nodes.map(n => [n.dataset.slug, n]));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAN = /[?&]edit\b/.test(location.search) || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  let EDIT = false;                                               // modalità modifica accesa col tasto «Modifica»
  const DRAFT = 'an-layout-draft';
  let L = null, narrow = false, first = true, sel = null, selEdge = -1, ghost = null, pend = null;   // pend: cavo volante in attesa
  const tags = new Map();                                          // id del testo -> elemento
  const ports = el => { for (const s of ['l', 'r']) { const p = document.createElement('i'); p.className = 'an-p ' + s; p.dataset.side = s; el.appendChild(p); } };
  nodes.forEach(n => { n.dataset.key = 'n:' + n.dataset.slug; ports(n); });
  const elOf = key => key.startsWith('n:') ? bySlug[key.slice(2)] : tags.get(key.slice(2));

  /* ---------- disposizione automatica (file per anno): punto di partenza, e vista su telefono ---------- */
  const VH = () => (L && L.vh) || 1;                               // altezza del palco in schermate (si scorre in verticale)
  function rowsLayout() {
    root.classList.add('rows'); root.classList.remove('free'); root.style.setProperty('--vh', 1);
    nodes.forEach(n => { n.style.left = n.style.top = ''; });
    const W = rowsBox.clientWidth, H = rowsBox.clientHeight;
    const g = Math.max(8, Math.min(24, W * 0.012));
    const pad = narrow ? 0 : 150;
    let h = Math.min(200, H / rows.length - (narrow ? 12 : 22));
    rows.forEach(r => { const k = r.children.length; h = Math.min(h, (W - pad - g * (k - 1) - 4) / k); });
    h = Math.max(18, Math.floor(h));
    let g2 = 64;
    rows.forEach(r => { const k = r.children.length; if (k > 1) g2 = Math.min(g2, (W - pad - h * k - 4) / (k - 1)); });
    root.style.setProperty('--h', h + 'px'); root.style.setProperty('--g', Math.max(g, Math.floor(g2)) + 'px');
    root.style.setProperty('--padl', pad + 'px');
  }
  function fromRows(def) {                                         // misura le file e le trasforma in posizioni libere
    rowsLayout();
    const S = stage.getBoundingClientRect();
    const out = { size: nodes[0].getBoundingClientRect().height / S.height, nodes: {}, labels: [], edges: [] };
    nodes.forEach(n => { const b = n.getBoundingClientRect(); out.nodes[n.dataset.slug] = [(b.left + b.width / 2 - S.left) / S.width, (b.top + b.height / 2 - S.top) / S.height]; });
    (def.labels || []).forEach(l => {
      const ps = l.links.map(s => out.nodes[s]).filter(Boolean);
      const y = ps.length ? ps.reduce((a, p) => a + p[1], 0) / ps.length : .5;
      out.labels.push({ id: l.id, text: l.text, x: 0.005, y });
      l.links.forEach(s => out.edges.push(['t:' + l.id, 'r', 'n:' + s, 'l']));
    });
    return out;
  }
  function normalize(d) {                                          // disposizioni salvate con la versione precedente (links)
    d.labels = d.labels || []; d.edges = d.edges || [];
    d.labels.forEach(l => { (l.links || []).forEach(s => d.edges.push(['t:' + l.id, 'r', 'n:' + s, 'l'])); delete l.links; });
    return d;
  }

  /* ---------- disposizione libera ---------- */
  function place() {
    root.classList.remove('rows'); root.classList.add('free');
    root.style.setProperty('--vh', VH());
    const S = stage.getBoundingClientRect(), s = Math.round(L.size * S.height / VH());   // grandezza riferita a una schermata
    root.style.setProperty('--h', s + 'px');
    nodes.forEach(n => {
      const p = L.nodes[n.dataset.slug] || [.5, .5];
      n.style.left = Math.round(p[0] * S.width - s / 2) + 'px'; n.style.top = Math.round(p[1] * S.height - s / 2) + 'px';
    });
    for (const [id, t] of tags) if (!L.labels.find(l => l.id === id)) { t.remove(); tags.delete(id); }
    L.labels.forEach(l => {
      let t = tags.get(l.id);
      if (!t) { t = document.createElement('span'); t.className = 'an-tag'; t.dataset.id = l.id; t.dataset.key = 't:' + l.id;
        t.appendChild(document.createElement('b')); ports(t); stage.appendChild(t); tags.set(l.id, t); bindTag(t); }
      const b = t.querySelector('b'); if (b.textContent !== l.text) b.textContent = l.text;
      t.classList.toggle('sel', sel === l.id);
      t.style.left = Math.round(l.x * S.width) + 'px'; t.style.top = Math.round(l.y * S.height - t.offsetHeight / 2) + 'px';
    });
  }

  /* ---------- cavi: tracce ortogonali con angoli smussati, da un attacco all'altro ---------- */
  const trace = pts => {
    const c = 5; let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [p0, p1, p2] = [pts[i - 1], pts[i], pts[i + 1]];
      const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
      const k1 = Math.min(c, l1 / 2), k2 = Math.min(c, l2 / 2);
      d += `L${p1[0] - (p1[0] - p0[0]) / l1 * k1} ${p1[1] - (p1[1] - p0[1]) / l1 * k1}L${p1[0] + (p2[0] - p1[0]) / l2 * k2} ${p1[1] + (p2[1] - p1[1]) / l2 * k2}`;
    }
    const e = pts[pts.length - 1]; return d + `L${e[0]} ${e[1]}`;
  };
  function route(a, da, b, db, k) {                                // a, b: punti; da, db: verso di uscita (-1 sinistra, +1 destra)
    const o = 16, ax = a[0] + da * o, bx = b[0] + db * o;            // k (facoltativo): gomito a k px prima dell'arrivo (cavo «a lisca»)
    if (da !== db && (bx - ax) * da > 0) {                           // uno davanti all'altro: un solo gomito a metà strada
      const mx = typeof k === 'number' ? (da > 0 ? Math.max(ax, bx - k) : Math.min(ax, bx + k)) : (ax + bx) / 2;
      return [a, [mx, a[1]], [mx, b[1]], b];
    }
    if (da === db) {                                                 // stesso lato: si esce entrambi da quella parte
      const x = da > 0 ? Math.max(ax, bx) : Math.min(ax, bx); return [a, [x, a[1]], [x, b[1]], b];
    }
    const my = (a[1] + b[1]) / 2;                                    // l'uno dietro l'altro: si gira intorno
    return [a, [ax, a[1]], [ax, my], [bx, my], [bx, b[1]], b];
  }
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const portXY = (key, side, S) => {
    const e = elOf(key); if (!e) return null;
    const p = e.querySelector('.an-p.' + side).getBoundingClientRect();
    return [p.left + p.width / 2 - S.left, p.top + p.height / 2 - S.top];
  };
  function draw() {
    const S = stage.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${S.width} ${S.height}`);
    svg.replaceChildren();
    if (!L || root.classList.contains('rows')) return;
    const anims = [];
    L.edges.forEach((e, i) => {
      const a = portXY(e[0], e[1], S), b = portXY(e[2], e[3], S); if (!a || !b) return;
      const d = trace(route(a, e[1] === 'r' ? 1 : -1, b, e[3] === 'r' ? 1 : -1, e[4]));
      const G = mk('g', { class: 'grp' + (i === selEdge ? ' hot' : '') }, svg); G.dataset.a = e[0]; G.dataset.b = e[2];
      const p = mk('path', { d, pathLength: 1 }, G);
      if (EDIT) { const hit = mk('path', { d, class: 'hit' }, G); hit.addEventListener('pointerdown', ev => { ev.stopPropagation(); selEdge = i; sel = null; redraw(); status(); }); }
      if (first && !calm) anims.push([p, i]);
    });
    if (ghost) { const G = mk('g', { class: 'grp hot fly' }, svg); mk('path', { d: trace(ghost) }, G); const e = ghost[ghost.length - 1];
      const g = mk('g', { class: 'pad' }, G); mk('circle', { cx: e[0], cy: e[1], r: 2.7 }, g); mk('circle', { cx: e[0], cy: e[1], r: .9, class: 'hole' }, g); }
    anims.forEach(([p, i]) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 520, delay: 260 + i * 40, easing: 'cubic-bezier(.3, .05, .2, 1)', fill: 'backwards' }));
    if (first && !calm) nodes.forEach((n, i) => n.animate([{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: 320, delay: 80 + i * 18, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }));
    first = false;
  }

  function fit() {
    narrow = innerWidth < 720;
    root.classList.toggle('narrow', narrow);
    tags.forEach(t => { t.hidden = narrow && !EDIT; });
    if (narrow && !EDIT) { rowsLayout(); draw(); return; }          // su telefono: file per anno
    place(); draw();
  }

  /* ---------- passaggio del mouse: l'anteprima si apre grande, nel suo formato vero ---------- */
  const hideInfo = () => { pop.classList.remove('on'); pop.replaceChildren(); lab.classList.remove('on'); root.classList.remove('hov'); nodes.forEach(n => n.classList.remove('on')); svg.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')); };
  function showInfo(n) {
    hideInfo(); root.classList.add('hov'); n.classList.add('on');
    svg.querySelectorAll('.grp').forEach(g => { if (g.dataset.a === n.dataset.key || g.dataset.b === n.dataset.key) g.classList.add('lit'); });
    const B = n.getBoundingClientRect(), R = root.getBoundingClientRect();
    lab.textContent = `${n.dataset.n} · ${n.dataset.title} — ${n.dataset.year}`;
    lab.classList.add('on');
    const sy = root.scrollTop;                                       // il palco scorre: le coordinate sono nel contenuto
    if (EDIT || narrow) { lab.style.left = Math.max(4, B.left - R.left) + 'px'; lab.style.top = (B.bottom - R.top + 4 + sy) + 'px'; return; }
    const ar = (+n.dataset.w || 1) / (+n.dataset.h || 1);
    let hh = Math.min(innerHeight * 0.52, 560), pw = hh * ar;
    if (pw > innerWidth * 0.42) { pw = innerWidth * 0.42; hh = pw / ar; }
    let m;
    if (n.dataset.video === '1') { m = document.createElement('video'); m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = true; m.poster = n.querySelector('img').src; m.src = n.dataset.full; }
    else { m = new Image(); m.src = n.querySelector('img').src; const big = new Image(); big.onload = () => { if (m.isConnected) m.src = big.src; }; big.src = n.dataset.full; }
    pop.replaceChildren(m);
    pop.style.width = pw + 'px'; pop.style.height = hh + 'px';
    let x = B.right - R.left + 18, y = B.top + B.height / 2 - R.top - hh / 2;
    const leftSide = x + pw > R.width - 8;
    if (leftSide) x = B.left - R.left - 18 - pw;                                   // a destra se c'è posto, altrimenti a sinistra
    y = Math.max(70, Math.min(R.height - hh - 30, y));
    pop.style.transformOrigin = `${leftSide ? pw : 0}px ${B.top + B.height / 2 - R.top - y}px`;
    y += sy;
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
    pop.classList.add('on');
    lab.style.left = x + 'px'; lab.style.top = (y + hh + 6) + 'px';
  }

  /* ---------- vista grande al clic ---------- */
  const lb = root.querySelector('.aw-lb'), lbm = lb.querySelector('.aw-lb-m'), lbc = lb.querySelector('.aw-lb-c'), lba = lb.querySelector('.aw-lb-a');
  const N = nodes.length; let cur = -1;
  const show = i => {
    cur = (i + N) % N; const c = nodes[cur]; let m;
    if (c.dataset.video === '1') { m = document.createElement('video'); m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = true; m.src = c.dataset.full; }
    else { m = new Image(); m.src = c.dataset.full; m.alt = c.dataset.title; }
    lbm.replaceChildren(m);
    lbc.textContent = `${c.dataset.n} / ${String(N).padStart(2, '0')} · ${c.dataset.title} — ${c.dataset.year}`;
    lba.href = c.getAttribute('href');
  };
  const open = i => { hideInfo(); show(i); lb.hidden = false; requestAnimationFrame(() => lb.classList.add('on')); };
  const close = () => { lb.classList.remove('on'); setTimeout(() => { if (!lb.classList.contains('on')) { lb.hidden = true; lbm.replaceChildren(); } }, 420); };
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.aw-lb-x')) close(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });

  /* ---------- modifica: spostare i nodi e tirare i cavi ---------- */
  let rq = 0;
  const redraw = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => { place(); draw(); }); };
  const saveDraft = () => { if (EDIT) localStorage.setItem(DRAFT, JSON.stringify(L)); };
  let status = () => {};
  function dragger(elm, get, set, onClick) {
    elm.addEventListener('pointerdown', e => {
      if (!EDIT || e.button !== 0 || e.target.closest('.an-p')) return;
      e.preventDefault(); elm.setPointerCapture(e.pointerId);
      const S = stage.getBoundingClientRect(), p0 = get(), x0 = e.clientX, y0 = e.clientY; let moved = false;
      hideInfo();
      const mv = ev => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true; elm.classList.add('drag');
        set([Math.min(.995, Math.max(.005, p0[0] + dx / S.width)), Math.min(.995, Math.max(.005, p0[1] + dy / S.height))]);
        redraw();
      };
      const up = () => { elm.removeEventListener('pointermove', mv); elm.removeEventListener('pointerup', up); elm.classList.remove('drag');
        if (moved) saveDraft(); else onClick(); };
      elm.addEventListener('pointermove', mv); elm.addEventListener('pointerup', up);
    });
  }
  // cavo con due clic, come la cordicella del menu: clic su un attacco (di solito il destro) -> il cavo resta volante e
  // segue il mouse; clic sull'attacco dell'altro lato di un altro nodo -> collegati. Esc o clic nel vuoto annulla.
  const portKey = p => [p.parentElement.dataset.key, p.dataset.side];
  function cancelPend() { pend = null; ghost = null; root.classList.remove('wiring'); root.querySelectorAll('.an-p.near, .an-p.from').forEach(x => x.classList.remove('near', 'from')); draw(); }
  function wireFrom(p) {
    p.addEventListener('pointerdown', e => { if (EDIT && e.button === 0) { e.preventDefault(); e.stopPropagation(); } });
    p.addEventListener('click', e => {
      if (!EDIT) return;
      e.preventDefault(); e.stopPropagation(); hideInfo();
      const [key, side] = portKey(p);
      if (!pend) { pend = { key, side, el: p }; p.classList.add('from'); root.classList.add('wiring'); status('Ora clicca l\'attacco ' + (side === 'r' ? 'sinistro' : 'destro') + ' di un altro nodo (Esc per annullare)'); return; }
      if (pend.el === p) return cancelPend();
      if (pend.key === key) return status('Scegli un attacco di un altro nodo');
      const same = L.edges.some(x => (x[0] === pend.key && x[1] === pend.side && x[2] === key && x[3] === side) || (x[2] === pend.key && x[3] === pend.side && x[0] === key && x[1] === side));
      if (!same) { L.edges.push([pend.key, pend.side, key, side]); saveDraft(); }
      cancelPend(); redraw(); status(same ? 'Erano già collegati' : 'Collegati ✓');
    });
  }
  addEventListener('pointermove', ev => {
    if (!pend) return;
    const S = stage.getBoundingClientRect(), a = portXY(pend.key, pend.side, S), b = [ev.clientX - S.left, ev.clientY - S.top];
    const tgt = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.an-p');
    root.querySelectorAll('.an-p.near').forEach(x => x.classList.remove('near'));
    let end = b, dEnd = b[0] > a[0] ? -1 : 1;
    if (tgt && tgt !== pend.el && tgt.parentElement.dataset.key !== pend.key) {       // vicino a un attacco: il cavo ci si aggancia
      tgt.classList.add('near'); end = portXY(tgt.parentElement.dataset.key, tgt.dataset.side, S); dEnd = tgt.dataset.side === 'r' ? 1 : -1;
    }
    ghost = route(a, pend.side === 'r' ? 1 : -1, end, dEnd); draw();
  }, { passive: true });

  function bindTag(t) {
    const l = () => L.labels.find(x => x.id === t.dataset.id);
    dragger(t, () => [l().x, l().y], p => { l().x = p[0]; l().y = p[1]; }, () => { sel = sel === t.dataset.id ? null : t.dataset.id; selEdge = -1; redraw(); status(); });
    t.addEventListener('dblclick', e => { if (!EDIT || e.target.closest('.an-p')) return; const v = prompt('Testo del nodo', l().text); if (v !== null && v.trim()) { l().text = v.trim(); saveDraft(); redraw(); status(); } });
    t.querySelectorAll('.an-p').forEach(wireFrom);
  }
  nodes.forEach((n, i) => {
    n.addEventListener('mouseenter', () => { if (!root.querySelector('.drag') && !root.classList.contains('wiring')) showInfo(n); });
    n.addEventListener('focus', () => showInfo(n));
    n.addEventListener('mouseleave', hideInfo); n.addEventListener('blur', hideInfo);
    n.addEventListener('click', e => { e.preventDefault(); if (!EDIT) open(i); });
    n.addEventListener('dragstart', e => e.preventDefault());
    dragger(n, () => L.nodes[n.dataset.slug], p => { L.nodes[n.dataset.slug] = p; }, () => {});
    n.querySelectorAll('.an-p').forEach(wireFrom);
  });

  /* ---------- barra della modalità modifica ---------- */
  function removeSelected() {
    if (selEdge >= 0) { L.edges.splice(selEdge, 1); selEdge = -1; }
    else if (sel) { if (!confirm('Eliminare il testo scelto e i suoi cavi? Le immagini restano.')) return;
      L.labels = L.labels.filter(x => x.id !== sel); L.edges = L.edges.filter(e => e[0] !== 't:' + sel && e[2] !== 't:' + sel); sel = null; }
    else return status('Prima clicca un testo o un cavo');
    saveDraft(); redraw(); status();
  }
  function setEdit(on) {
    EDIT = on; cancelPend(); sel = null; selEdge = -1; hideInfo();
    root.classList.toggle('edit', on);
    if (on) { try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); if (d && d.nodes) L = normalize(d); } catch (_) {} }
    bar.querySelector('[data-a="edit"]').textContent = on ? 'Fine modifica' : 'Modifica';
    fit(); status(on ? 'Trascina le immagini · clic su un attacco ● destro e poi sul sinistro di un\'altra immagine per collegarle' : '');
  }
  let bar;
  function toolbar() {
    bar = document.createElement('div'); bar.className = 'an-bar';
    bar.innerHTML = `<button data-a="edit" class="pr">Modifica</button><button data-a="add">Crea nodo di testo</button>
      <span class="ed"><button data-a="del">Elimina</button>
      <button data-a="minus">− Immagini</button><button data-a="plus">+ Immagini</button>
      <button data-a="vless">− Spazio</button><button data-a="vmore">+ Spazio</button>
      <button data-a="reset">Ricomincia</button><button data-a="save" class="pr">Salva</button></span>
      <span class="st"></span>
      <small class="ed">Trascina immagini e testi per spostarli · clic su un attacco ● e poi su quello di un altro nodo per collegarli · clic su un cavo o un testo e «Elimina» (o Canc) per toglierlo · doppio clic sul testo per cambiarlo</small>`;
    root.appendChild(bar);
    const st = bar.querySelector('.st');
    status = m => { const c = sel && L.labels.find(x => x.id === sel);
      st.textContent = m || (selEdge >= 0 ? 'Cavo scelto — «Elimina» per toglierlo' : c ? `Testo scelto: «${c.text}»` : ''); };
    bar.addEventListener('click', async e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      if (a === 'edit') return setEdit(!EDIT);
      if (a === 'add') { if (!EDIT) setEdit(true);
        const v = prompt('Testo del nuovo nodo', ''); if (!v || !v.trim()) return;
        const id = 't' + Date.now().toString(36); L.labels.push({ id, text: v.trim(), x: .42, y: .45 }); sel = id; selEdge = -1;
        saveDraft(); redraw(); return status('Nodo creato al centro: trascinalo dove vuoi e collegalo'); }
      if (a === 'del') return removeSelected();
      if (a === 'minus') L.size = Math.max(.03, L.size * .9);
      if (a === 'plus') L.size = Math.min(.4, L.size * 1.1);
      if (a === 'vmore' || a === 'vless') {                          // palco più lungo o più corto: i nodi restano dove sono
        const o = VH(), n = Math.max(1, Math.min(6, o + (a === 'vmore' ? .25 : -.25)));
        const k = o / n; Object.values(L.nodes).forEach(p => { p[1] = Math.min(.995, p[1] * k); }); L.labels.forEach(l => { l.y = Math.min(.99, l.y * k); }); L.vh = n;
        status(`Altezza: ${n} schermate`);
      }
      if (a === 'reset') { if (!confirm('Rimettere tutto in file per anno? Le modifiche non salvate si perdono.')) return;
        localStorage.removeItem(DRAFT); sel = null; selEdge = -1; L = fromRows(JSON.parse(document.getElementById('an-default').textContent)); }
      if (a === 'save') {
        const body = JSON.stringify(L, null, 1);
        // dal pannello si salva sullo stesso indirizzo; dall'anteprima (localhost:8765) si chiede al pannello acceso sul PC
        const urls = location.port === '8770' ? ['/api/atelier'] : ['/api/atelier', 'http://127.0.0.1:8770/api/atelier'];
        for (const u of urls) {
          try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); if (r.ok) { localStorage.removeItem(DRAFT); return status('Salvato ✓ — va online con «Pubblica»'); } } catch (_) {}
        }
        const u = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
        Object.assign(document.createElement('a'), { href: u, download: 'atelier_layout.json' }).click();
        return status('Il pannello è spento: ho scaricato atelier_layout.json. Accendi il pannello e premi di nuovo Salva.');
      }
      saveDraft(); redraw(); status();
    });
    stage.addEventListener('pointerdown', e => { if (!EDIT) return; if (e.target === stage || e.target === svg || e.target === rowsBox) { if (pend) return cancelPend(); sel = null; selEdge = -1; redraw(); status(); } });
    addEventListener('keydown', e => {
      if (!EDIT || (e.target.closest && e.target.closest('input, textarea'))) return;
      if (e.key === 'Escape') { if (pend) return cancelPend(); sel = null; selEdge = -1; redraw(); status(); }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelected(); }
    });
  }

  /* ---------- avvio ---------- */
  // miniature video: partono da sole e ripartono se il browser le ferma mentre sono visibili
  const minis = [...root.querySelectorAll('.an-n video')], seen = new Set();
  const kick = v => { if (seen.has(v) && !document.hidden && v.paused) { v.muted = true; v.play().catch(() => {}); } };
  if (minis.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.add(e.target); kick(e.target); } else seen.delete(e.target); }), { root });
    minis.forEach(v => { io.observe(v); v.addEventListener('pause', () => setTimeout(() => kick(v), 250)); });
    document.addEventListener('visibilitychange', () => minis.forEach(kick));
  }

  async function start() {
    const def = JSON.parse(document.getElementById('an-default').textContent);
    let saved = null;
    try { const r = await fetch('atelier_layout.json', { cache: 'no-store' }); if (r.ok) saved = await r.json(); } catch (_) {}
    narrow = innerWidth < 720;
    L = saved && saved.nodes ? normalize(saved) : fromRows(def);
    for (const n of nodes) if (!L.nodes[n.dataset.slug]) L.nodes[n.dataset.slug] = [.5, .5];   // lavori nuovi: al centro
    if (CAN) toolbar();
    fit();
    if (/[?&]edit\b/.test(location.search)) setEdit(true);
    addEventListener('resize', () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(fit); });
  }
  if (document.fonts) document.fonts.ready.then(start); else start();
})();
