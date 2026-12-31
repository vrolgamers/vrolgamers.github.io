/* v5 — piccoli effetti: comparse, testo che si decodifica, HUD della home, cursore, transizione fra pagine. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const home = document.body.classList.contains('is-home');
  const GLYPHS = '▚▞▖▗▘▝#%&/\\<>_=+*01';

  /* ---- testo che si decodifica (solo i nodi di testo: le versioni EN/IT restano intatte) ---- */
  function scramble(el, dur = 700) {
    if (reduce || el._scr) return;
    el._scr = true;
    const nodes = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.nodeValue.trim()) nodes.push([w.currentNode, w.currentNode.nodeValue]);
    const t0 = performance.now();
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      for (const [n, s] of nodes) {
        const k = Math.floor(s.length * p);
        let out = s.slice(0, k);
        for (let i = k; i < s.length; i++) out += s[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        n.nodeValue = out;
      }
      if (p < 1) requestAnimationFrame(step);
      else { for (const [n, s] of nodes) n.nodeValue = s; el._scr = false; }
    })(t0);
  }
  document.querySelectorAll('[data-scramble]').forEach((el, i) => setTimeout(() => scramble(el, 900), 120 + i * 80));

  /* ---- tendine di Work e Atelier: le righe entrano come forme e i caratteri si assestano da monospazio a sans ---- */
  const MX = 'ABCDEFGHKMNRSTXZ0123456789#%&*+=<>/';
  // il testo originale di ogni nodo viene salvato una volta sola (_o) e ripristinato SEMPRE: anche se l'effetto
  // riparte a metà (mouse che esce e rientra) nessuna riga può restare vuota
  const restore = a => { clearTimeout(a._mt); clearInterval(a._mr); if (a._nodes) for (const [n, s] of a._nodes) n.nodeValue = s; };
  function matrix(a, delay) {
    if (reduce) return;
    restore(a);
    if (!a._nodes) {
      a._nodes = [];
      const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (w.currentNode.nodeValue.trim()) a._nodes.push([w.currentNode, w.currentNode.nodeValue]);
    }
    const nodes = a._nodes;
    for (const [n, s] of nodes) n.nodeValue = s.replace(/\S/g, ' ');
    a._mt = setTimeout(() => {
      const t0 = performance.now(), dur = 700;
      a._mr = setInterval(() => {                       // timer normale (non requestAnimationFrame): finisce anche se la scheda rallenta
        const q = Math.min(1, (performance.now() - t0) / dur);
        if (q >= 1) { restore(a); return; }
        const p = 1 - Math.pow(1 - q, 3);              // veloce all'inizio, rallenta verso la fine
        for (const [n, s] of nodes) {
          const k = Math.floor(s.length * p);
          let out = s.slice(0, k);
          for (let i = k; i < s.length; i++) out += s[i] === ' ' ? ' ' : (i < k + 6 ? MX[(Math.random() * MX.length) | 0] : ' ');
          n.nodeValue = out;
        }
      }, 30);
    }, delay);
  }
  document.querySelectorAll('.hd .dd[data-list]').forEach(dd => {
    const run = () => {
      if (dd._on) return; dd._on = true;
      dd.querySelectorAll('.ddl li').forEach((li, i) => li.style.setProperty('--i', i));   // niente effetto matrix: solo l'apertura dei riquadri
    };
    dd.addEventListener('mouseenter', run); dd.addEventListener('focusin', run);
    dd.addEventListener('mouseleave', () => { dd._on = false; dd.querySelectorAll('.ddl li a, .ddl li span').forEach(restore); });   // uscendo, tutto torna leggibile
  });

  /* ---- comparse a sipario ---- */
  document.querySelectorAll('.pp .stack > *, .masonry > a, .formats .row > .clip').forEach((el, i) => {
    el.setAttribute('data-rv', '');
    el.style.setProperty('--d', `${(i % 3) * 0.08}s`);
  });
  const rv = document.querySelectorAll('[data-rv]');
  // controllo diretto della posizione (non IntersectionObserver: dentro le gallerie a volte non segnalava mai l'ingresso
  // e i blocchi restavano invisibili). Tutto ciò che è sopra il 94% dello schermo, o già passato, si apre.
  if (!reduce) {
    const pend = new Set(rv);
    let queued = false;
    const check = () => {
      queued = false;
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;   // in fondo alla pagina: si apre tutto ciò che è a schermo
      const lim = end ? innerHeight : innerHeight * .94;
      for (const el of pend) if (el.getBoundingClientRect().top < lim) { el.classList.add('in'); pend.delete(el); }
      if (!pend.size) { removeEventListener('scroll', ask); removeEventListener('resize', ask); }
    };
    const ask = () => { if (!queued) { queued = true; setTimeout(check, 16); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    addEventListener('load', ask); addEventListener('pageshow', ask);
    [0, 250, 800, 2000].forEach(t => setTimeout(check, t));            // anche dopo il ripristino dello scroll al ricaricamento
  } else rv.forEach(el => el.classList.add('in'));

  /* ---- numeri accanto alle voci del menu ---- */
  document.querySelectorAll('.hd > .dd[data-list]').forEach(dd => {
    const n = dd.querySelectorAll('.ddl li a[href]:not([href$="#archive"])').length;
    const a = dd.querySelector(':scope > a');
    if (n && a && !/personal|atelier/.test(a.getAttribute('href')) && !a.querySelector('sup')) a.insertAdjacentHTML('beforeend', `<sup class="n">${String(n).padStart(2, '0')}</sup>`);
  });

  /* ---- HOME: HUD agli angoli + linea sottile all'altezza del menu ---- */
  if (home) {
    const add = (cls, html) => { const d = document.createElement('div'); d.className = 'hud ' + cls; d.setAttribute('aria-hidden', 'true'); d.innerHTML = html; document.body.appendChild(d); return d; };
    const DG = Array.from('✶⋆🟄𓋈𓄷𓂂→⥲⤦🀐🀧Ⓞ∴⊹⋙≒∷∶∎°⁛⁂⁇');
    // simboli sulla riga del menu: partono dalla voce su cui passi e si allargano verso l'esterno,
    // cambiando carattere (effetto matrix) sempre più lentamente finché si fermano
    const row = document.createElement('div'); row.className = 'dgrow'; row.setAttribute('aria-hidden', 'true');
    document.body.appendChild(row);
    const pick = () => DG[(Math.random() * DG.length) | 0];
    // ogni voce ha la sua "stella" di raggi. Avvicinandosi col mouse la stella si "carica" piano verso il mouse
    // (canalizzazione); entrando nel tasto c'è una piccola esplosione in tutte le direzioni, che poi si calma
    // in un'animazione a riposo continua e discreta, sempre orientata dalla posizione del mouse.
    const MOB = matchMedia('(hover: none)').matches;                       // telefono: meno colonne, meno simboli, aggiornamenti più radi
    const RANGE = MOB ? 210 : 130;   // telefono: il dito copre di più, il tasto reagisce da più lontano                                                             // distanza (px) a cui il tasto inizia a reagire
    let cur = null, mx = 0, my = 0;
    const fade = st => {
      clearInterval(st.tick); clearInterval(st.reseed);
      st.rays.forEach(ray => {
        const per = 20 + Math.random() * 24;
        ray.cells.forEach(([k, e]) => {
          const d = Math.max(0, ray.L - k) * per + Math.random() * 40;              // si spegne dalla punta verso il centro
          setTimeout(() => e.classList.add('out'), d);
          setTimeout(() => e.remove(), d + 560);
        });
      });
    };
    const make = it => {
      const r = it.getBoundingClientRect(), cx = r.left + r.width / 2;
      const CW = 11, CH = 12, cy = r.top + r.height / 2 - innerHeight / 2;
      const RIGHT = [[1, 0], [1, -1], [1, 1], [0, -1], [0, 1], [2, -1], [2, 1], [1, -2], [1, 2]];
      // clauxdio verso destra (e in verticale), Contact verso sinistra (e in verticale), Work/Atelier ai lati e in alto
      const DIRS = it.classList.contains('brand') ? RIGHT
        : /#contact/.test(it.getAttribute('href') || '') ? RIGHT.map(([a, b]) => [-a, b])
        : it.closest('.dd[data-list]') ? [[1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [2, -1], [-2, -1], [1, -2], [-1, -2],
                                          [0, 1], [1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2]]   // quelli in basso solo in avvicinamento
        : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      // margine: una colonna e una riga vuote attorno al rettangolo evidenziato del tasto
      const clear = ([px, py]) => Math.abs(px - cx) >= r.width / 2 + CW * 1.5 || Math.abs(py - cy) >= r.height / 2 + CH * 1.5;
      const rays = (MOB ? DIRS.filter(([a, b]) => b <= 0 && Math.abs(a) <= 1 && true).slice(0, 3) : DIRS).map(([dx, dy]) => {
        const m = Math.max(Math.abs(dx), Math.abs(dy)), ux = dx / m, uy = dy / m, len = Math.hypot(dx, dy);
        // clauxdio e Contact: la colonna verticale sta sulla prima lettera di clauxdio / l'ultima di Contact (verso il bordo dello schermo)
        // ed è più lunga delle altre; i raggi obliqui partono da lì, così restano attaccati alla colonna
        const isB = it.classList.contains('brand'), side = isB || /#contact/.test(it.getAttribute('href') || '');
        const vx = isB ? r.left + 11 + CW / 2 : side ? r.right - 11 - CW / 2 : cx;
        const base = dy === 0 ? 20 : dx === 0 ? (side ? 15 : 9) : 12;
        const offX = !dx ? 0 : Math.abs(dx) >= Math.abs(dy) * 2 ? r.width / 2 - CW / 2 + 6 : side ? 0 : r.width / 4;
        // ventaglio regolare: i diagonali (45°) stanno a metà fra i raggi ripidi e quelli bassi, i bassi (2:1) a metà fra i diagonali e l'orizzontale
        const ox = !side ? cx : Math.abs(dx) === Math.abs(dy) ? vx + Math.sign(dx) * 2.5 * CW : Math.abs(dx) < Math.abs(dy) * 2 ? vx + Math.sign(dx) * CW : dy ? cx - Math.sign(dx) * 4 * CW : cx;
        const roll = () => Math.max(3, Math.round(base * (.5 + Math.random() * 1.1)));   // forte divario fra raggi lunghi e corti
        const n = roll();
        const nmax = Math.round(base * 1.6 * 1.35 * (MOB ? .5 : 1));                                 // celle pronte per la lunghezza massima possibile (+ esplosione)
        const seen = new Set(), cells = [];
        let k0 = 0;
        for (let k = 1; k0 < nmax && k < nmax + 12; k++) {
          const gx = Math.round(k * ux), gy = Math.round(k * uy);
          if (seen.has(gx + ',' + gy)) continue; seen.add(gx + ',' + gy);
          const x = ox + Math.sign(dx) * offX + gx * CW, y = cy + gy * CH + (dx ? 0 : Math.sign(dy) * 6);
          if (x < 8 || x > innerWidth - 8 || Math.abs(y) > innerHeight / 2 - 10) break;
          if (!clear([x, y])) continue;
          k0++;
          const pts = [[x, y]];
          if (k0 <= 3 && Math.random() < .45 * (1 - k0 / 4)) pts.push(dy === 0 ? [x, y + (Math.random() < .5 ? -CH : CH)] : [x + (Math.random() < .5 ? -CW : CW), y]);
          pts.filter(clear).forEach(([px, py], ci) => {
            const e = document.createElement('i'); e.textContent = pick();
            e.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translateX(-50%)`;
            e.classList.add('hid'); if (ci) e.classList.add('tail');
            e._pb = .95 * Math.exp(-k0 / 9); if (Math.random() < e._pb) e.classList.add('bl');   // simboli blu vicino alla voce, come su Atelier (richiesta dell'utente per tutte le voci)
            row.appendChild(e); cells.push([k0, e, true, '']);
          });
        }
        return { dx: dx / len, dy: dy / len, down: false,   // niente più tendine sotto Work e Atelier: anche i raggi in basso restano accesi
                n, roll, cells, s: 0, p: .85 + Math.random() * .15, L: 0 };
      });
      const st = { it, rays, r, q: 0, inside: false, boom: 0, kick: 0, vx: 0, vy: 0, onda: -1 };
      // ogni secondo cambia il "seed" delle lunghezze: ogni raggio riceve una nuova lunghezza di base
      st.reseed = setInterval(() => rays.forEach(ray => { ray.n = ray.roll(); }), 1000);
      const step = () => {
        if (st.onda >= 0) {                                                       // entrando nel tasto: un'onda blu corre sui simboli dalla voce verso fuori
          st.onda += 1.3; for (const ray of rays) for (const c of ray.cells) { const d = st.onda - c[0]; if (d > -.7 && d < 2) c[1].classList.add('bl'); else if (d >= 2 && d < 3.4) c[1].classList.toggle('bl', Math.random() < c[1]._pb); }
          if (st.onda > 34) st.onda = -1;
        }
        if (st.rise) { st.boom += (1 - st.boom) * .7; if (st.boom > .9) st.rise = false; }     // l'esplosione sale in fretta ma per gradi (~0,1 s)
        else st.boom *= .8;                                                       // e si spegne in ~0,35 s
        st.kick *= .85;                                                           // esplosione e spinta del movimento si smorzano
        for (const ray of rays) {
          const dot = ray.dx * mx + ray.dy * my;                                    // quanto il mouse "spinge" verso questo raggio
          const dir = Math.max(.04, Math.min(1.15, .45 + .95 * dot));
          const push = st.kick * Math.max(0, ray.dx * st.vx + ray.dy * st.vy);   // il movimento del mouse allunga i raggi nella sua direzione
          let target;
          if (st.inside) target = .62 * dir + st.boom * (1.35 - .62 * dir) + push;         // a riposo + esplosione in tutte le direzioni
          else target = Math.sqrt(st.q) * .58 * Math.max(.1, Math.min(1, .3 + .9 * dot)) + push * st.q;  // carica verso il mouse, mentre ci si avvicina
          if (ray.down && st.inside) target = 0;                                   // sul tasto: sotto c'è la tendina, i raggi in basso si ritirano
          target = Math.min(1.35, target);
          ray.s += (target - ray.s) * (target > ray.s ? .6 : (st.boom > .05 ? .32 : .21));
          ray.p = Math.max(.4, Math.min(1, ray.p + (Math.random() - .5) * .45));    // sbalzi di lunghezza più marcati   // respiro organico della lunghezza
          const want = Math.round(ray.n * ray.s * ray.p);
          ray.L = want > ray.L ? Math.min(want, ray.L + (st.boom > .2 ? 5 : 2)) : want;                // cresce dal centro verso fuori, due simboli alla volta
          const op = Math.min(1, .12 + .7 * ray.s).toFixed(2);
          for (const c of ray.cells) { const h = c[0] > ray.L; if (c[2] !== h) { c[1].classList.toggle('hid', h); c[2] = h; } if (!h && c[3] !== op) { c[1].style.opacity = op; c[3] = op; } }   // scrive nel DOM solo ciò che cambia
        }
      };
      st.tick = setInterval(step, MOB ? 110 : 50);
      return st;
    };
    // quale tasto è più vicino al mouse, e quanto
    const items = [...document.querySelectorAll('.hd > a, .hd > .dd > a')];
    let rects = null;                                                               // posizioni dei tasti in cache: rilette solo se cambia la finestra
    const rectsOf = () => rects || (rects = items.map(it => it.getBoundingClientRect()));
    addEventListener('resize', () => { rects = null; }); addEventListener('scroll', () => { rects = null; }, { passive: true });
    if (document.fonts) document.fonts.ready.then(() => { rects = null; });
    document.addEventListener('click', () => { rects = null; });                    // cambio lingua / tema: i testi cambiano larghezza
    const track = e => {
      let best = null, bq = 0, br = null, bin = false;
      const RS = rectsOf();
      for (let ii = 0; ii < items.length; ii++) {
        const it = items[ii], r = RS[ii];
        const ddx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), ddy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
        const q = Math.max(0, 1 - Math.hypot(ddx, ddy * 1.6) / RANGE);
        if (q > bq) { bq = q; best = it; br = r; bin = !ddx && !ddy; }
      }
      const t = performance.now(), dt = Math.max(8, t - (track.t || 0)), vx = e.clientX - (track.x ?? e.clientX), vy = e.clientY - (track.y ?? e.clientY);
      track.t = t; track.x = e.clientX; track.y = e.clientY;
      if (!best) { if (cur) { fade(cur); cur = null; } return; }
      if (!cur || cur.it !== best) { if (cur) fade(cur); cur = make(best); }
      mx = Math.max(-1.3, Math.min(1.3, (e.clientX - (br.left + br.width / 2)) / (br.width / 2 + 20)));
      my = Math.max(-1.3, Math.min(1.3, (e.clientY - (br.top + br.height / 2)) / (br.height / 2 + 20)));
      const sp = Math.hypot(vx, vy) / dt;                                            // velocità (px/ms)
      if (sp > .05) { cur.vx = vx / Math.hypot(vx, vy); cur.vy = vy / Math.hypot(vx, vy); cur.kick = Math.min(.9, cur.kick + sp * .35); }
      if (bin && !cur.inside) { cur.rise = true; cur.onda = 0; }                                          // entrata nel tasto: piccola esplosione
      cur.inside = bin; cur.q = bq;
    };
    // effetto matrix continuo: i caratteri cambiano a ritmo costante, anche durante l'esplosione e mentre sfumano
    if (!reduce) setInterval(() => { for (const e of row.children) if (!e.classList.contains('hid')) { e.textContent = pick(); if (e._pb && Math.random() < .25) e.classList.toggle('bl', Math.random() < e._pb); } }, MOB ? 280 : 105);   // solo quelli visibili   // ritmo fisso: ~9,5 cambi al secondo per ogni simbolo, sempre uguale
    if (!reduce) {
      if (!MOB) addEventListener('mousemove', track, { passive: true });   // telefono: niente stella grande, ci sono i simboli piccoli sempre accesi (fine di home.js)
      document.documentElement.addEventListener('mouseleave', () => { if (cur) { fade(cur); cur = null; } });
    }

    // hover su Contact: la mail compare "decriptandosi". Prima solo simboli in ordine casuale (che cambiano a ritmo fisso),
    // poi le lettere vere si rivelano da sinistra a destra, veloci all'inizio e più lente alla fine.
    const mail = document.querySelector('.pop .pmail');
    if (mail && !reduce) {
      const txt = mail.textContent;
      let cells = null, timer = null;
      const prep = () => {
        if (cells) return;
        mail.textContent = '';
        cells = Array.from(txt).map(ch => { const s = document.createElement('span'); s.className = 'mc'; s.textContent = ch; mail.appendChild(s); return { s, ch }; });
        mail.setAttribute('aria-label', txt);
        // ogni casella tiene la larghezza della sua lettera: i simboli non fanno "ballare" la riga
        cells.forEach(c => { c.w = c.s.getBoundingClientRect().width; });
      };
      const run = () => {
        prep(); clearInterval(timer);
        const n = cells.length, t0 = performance.now(), dur = 420;
        // momento in cui ogni lettera si rivela: sparso e casuale, a ritmo costante (lineare)
        cells.forEach((c, i) => {
          const q = Math.random();                                           // ordine casuale: le lettere affiorano sparse, non da sinistra a destra
          c.at = 60 + q * dur;                                                 // ritmo lineare: le lettere affiorano a velocità costante
          c.s.classList.add('sym'); c.s.style.width = c.w + 'px'; c.s.textContent = pick(); c.lc = 0;
        });
        const tick = () => {
          const t = performance.now() - t0;
          let left = 0;
          for (const c of cells) {
            if (t >= c.at) { if (c.s.classList.contains('sym')) { c.s.classList.remove('sym'); c.s.style.width = ''; c.s.textContent = c.ch; } }
            else { left++; if (!(t - (c.lc || -999) < 105)) { c.lc = t; c.s.textContent = pick(); } }   // simboli sempre a ~9,5 cambi al secondo
          }
          if (!left) clearInterval(timer);
        };
        tick(); timer = setInterval(tick, 40);                               // passo fine, così ogni lettera si rivela puntuale
      };
      const dd = mail.closest('.dd-pop');
      if (dd) dd.addEventListener('mouseenter', () => { if (!dd.classList.contains('hold')) run(); });   // se è ancora a schermo (hold) la mail resta ferma e cliccabile
    }

    // hover su Contact: uscendo, le scritte restano 5 secondi (.hold, style5.css) per poter raggiungere mail e Instagram.
    // Sopra le scritte il tempo si ferma; passando su un'altra voce del menu lasciano subito il posto alle nuove.
    const cdd = mail && mail.closest('.dd-pop');
    if (cdd) {
      let th = 0;
      const drop = () => { clearTimeout(th); cdd.classList.remove('hold');
        const f = document.activeElement; if (f && cdd.contains(f) && !f.matches(':focus-visible')) f.blur(); };   // dopo un clic il link resta a fuoco e terrebbe aperte le scritte
      cdd.addEventListener('mouseleave', () => { clearTimeout(th); if (cdd.classList.contains('chiusa') || matchMedia('(hover: none)').matches) return; cdd.classList.add('hold'); th = setTimeout(drop, 5000); });
      cdd.addEventListener('mouseenter', () => { clearTimeout(th); cdd.classList.remove('hold'); });
      document.querySelectorAll('.hd > a, .hd > .dd').forEach(x => { if (x !== cdd) { x.addEventListener('mouseenter', drop); x.addEventListener('focusin', drop); } });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') drop(); });
    }

    // prima apertura del sito: le quattro voci si formano una dopo l'altra, ogni lettera nasce da un simbolo blu
    const H = document.documentElement;
    if (H.classList.contains('intro')) {
      const voci = [...document.querySelectorAll('.hd > a, .hd > .dd > a')];
      const via = () => voci.forEach((a, n) => {
        const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), nodi = []; while (w.nextNode()) if (w.currentNode.nodeValue.trim() && !w.currentNode.parentElement.closest('sup')) nodi.push(w.currentNode);
        const let_ = [];
        const fine_ = nodi.map(t => {
          const testo = t.nodeValue, box = document.createElement('span'), rg = document.createRange();
          [...testo].forEach((c, i) => { const s = document.createElement('span'); rg.setStart(t, i); rg.setEnd(t, i + 1); s.className = 'let'; s.style.width = rg.getBoundingClientRect().width + 'px'; s.textContent = c; s._c = c; box.appendChild(s); let_.push(s); });
          t.replaceWith(box); return () => box.replaceWith(t);
        });
        const voce = a.closest('.hd > *'), t0 = performance.now() + 250 + n * 420;
        const tm = setInterval(() => {
          const t = performance.now() - t0; if (t < 0) return; voce.classList.add('vis'); let ok = true;
          let_.forEach((s, i) => { const k = t - i * 70; if (k < 0) { ok = false; return; } s.classList.add('su');
            if (k < 330) { ok = false; s.classList.add('sy'); s.textContent = pick(); } else if (s.classList.contains('sy')) { s.classList.remove('sy'); s.textContent = s._c; } });
          if (ok && t > let_.length * 70 + 700) { clearInterval(tm); fine_.forEach(x => x()); rects = null; if (n === voci.length - 1) H.classList.add('intro-ok'); }
        }, 60);
      });
      (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]) : Promise.resolve()).then(via);
    }
  }

  /* ---- cursore: mirino con etichetta sui media ---- */
  if ((fine || (home && matchMedia('(hover: none)').matches)) && !reduce) {     // sul telefono: mentre si tocca
    const c = document.createElement('div'); c.className = 'cur'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<i></i><span></span>';
    document.body.appendChild(c);
    const lab = c.querySelector('span');
    let x = window.__xy ? window.__xy.x : innerWidth / 2, y = window.__xy ? window.__xy.y : innerHeight / 2, cx = x, cy = y;
    // sopra il player di YouTube (o fuori dalla finestra) il browser non dice più dov'è il mouse: il mirino sparisce e torna quando si esce
    const via = () => c.classList.add('via');
    // computer: il quadratino c'è solo sopra qualcosa di cliccabile (richiesta dell'utente, 31/12/2026); sul vuoto resta il cursore normale
    const sopra = e => !!(e && e.closest && (e.closest('a, button, [role="button"], input, label, summary, .sf-c, .sf-big, [data-open], .clip, .stack > div, .wbox') || /pointer|zoom/.test(getComputedStyle(e).cursor)));
    let sotto = null; if (fine) via();
    document.addEventListener('pointerover', e => { if (e.target.tagName === 'IFRAME') via(); });
    if (fine) document.documentElement.addEventListener('mouseleave', via);
    // entrando nel player a volte non arriva nessun segnale: con il film aperto il mirino sparisce appena smette di ricevere movimenti
    let fermo = 0;
    addEventListener('blur', () => { if (document.activeElement && document.activeElement.tagName === 'IFRAME') via(); });
    addEventListener('pointermove', e => {
      clearTimeout(fermo);
      if (e.target.tagName === 'IFRAME') { via(); return; }
      if (document.querySelector('.yt iframe')) fermo = setTimeout(via, 200);
      x = e.clientX; y = e.clientY;
      if (fine) { if (e.target !== sotto) { sotto = e.target; c._su = sopra(sotto); } if (!c._su) { via(); c.classList.remove('on'); return; } }
      if (c.classList.contains('via')) { c.classList.remove('via'); cx = x; cy = y; }
      const t = e.target.closest && e.target.closest('[data-open], .clip, .stack > div, .cs-next, .table a, .table .wt, .px');
      let word = '';
      if (t) {
        const v = t.matches('.clip, .stack > div') && t.querySelector('video');
        word = v ? (v.paused ? 'Play' : 'Pause') : t.matches('[data-open]') ? 'View' : t.matches('.cs-next') ? 'Next →' : 'Open';
      }
      c.classList.toggle('on', !!word);
      if (word) lab.textContent = word;
    }, { passive: true });
    let ux = null, uy = null;
    (function loop() { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; if (Math.abs(cx - ux) > .02 || Math.abs(cy - uy) > .02 || ux === null) c.style.transform = `translate3d(${ux = cx}px,${uy = cy}px,0)`; requestAnimationFrame(loop); })();
  }

  /* ---- clic sul video: play / pausa ---- */
  document.querySelectorAll('.clip video, .stack > div video').forEach(v => {
    v.style.cursor = 'pointer';
    v.addEventListener('click', () => {
      if (v.controls) { setTimeout(() => { const lab = document.querySelector('.cur span'); if (lab) lab.textContent = v.paused ? 'Play' : 'Pause'; }, 0); return; }   // con i controlli visibili il clic lo gestisce già il browser: un secondo cambio lo farebbe ripartire
      if (v.paused) v.play().catch(() => {}); else v.pause();
      const lab = document.querySelector('.cur span'); if (lab) lab.textContent = v.paused ? 'Play' : 'Pause';
    });
  });

  /* ---- pagina Work: uscita degli elementi (style5.css, html.w-out) verso qualunque pagina del sito.
     Verso la home parte insieme alla discesa del menu (gestita qui sotto); verso le altre pagine sostituisce
     scorrimento e tendina, e la pagina nuova entra dal lato giusto (arrive-x). ---- */
  if (!reduce && document.body.classList.contains('is-work')) {
    const de = document.documentElement;
    document.querySelectorAll('.table > li').forEach((li, i, all) => { li.style.setProperty('--wi', Math.min(i, 14)); li.style.setProperty('--wo', all.length - 1 - i); });
    addEventListener('pageshow', e => { if (e.persisted) de.classList.remove('w-out'); });
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('data-open') || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname) || u.pathname === location.pathname) return;
      de.classList.remove('w-in'); de.classList.add('w-out');
      if (/\/(index\.html)?$/.test(u.pathname)) return;                     // verso la home: il menu scende (gestore qui sotto)
      e.preventDefault(); e.stopImmediatePropagation();
      const at = p => /\/(personal|atelier)(\.html$|\/)/.test(p) ? 1 : /\/contact\.html$/.test(p) ? 2 : -1;
      if (at(u.pathname) > 0) try { sessionStorage.setItem('slidein', '1'); } catch (err) {}
      setTimeout(() => { location.href = a.href; }, 560);
    }, true);
  }

  /* ---- transizione col menu: dalla home a una pagina il menu sale in cima (dove sta, con le stesse posizioni, nelle pagine interne),
     da una pagina alla home scende al centro; tutto il resto sfuma. Poi la pagina nuova entra piano (lang.js + html.arrive).
     Tra due pagine interne resta la tendina qui sotto. ---- */
  if (!reduce) {
    const hd = document.querySelector('.hd'), home = document.body.classList.contains('is-home'), de = document.documentElement; let esce = false;
    addEventListener('pageshow', e => { if (e.persisted && hd) { de.classList.remove('hd-slide', 'slide-out'); [...hd.children].forEach(c => { c.style.position = ''; c.getAnimations().forEach(n => n.cancel()); }); } });
    if (hd) document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('data-open') || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname)) return;
      const toHome = /\/(index\.html)?$/.test(u.pathname);
      // tra due pagine della barra (Work · Atelier · Contact): la barra resta ferma, i contenuti scorrono verso il lato opposto
      // a quello in cui si va (nell'ordine della barra), e la pagina nuova entra dall'altro lato (lang.js + html.arrive-x)
      const at = p => /\/work\.html$/.test(p) ? 0 : /\/(personal|atelier)(\.html$|\/)/.test(p) ? 1 : /\/contact\.html$/.test(p) ? 2 : -1;
      if (!home && !toHome) {
        const i0 = at(location.pathname), i1 = at(u.pathname);
        if (i0 < 0 || i1 < 0 || i0 === i1) return;                       // altre pagine: resta la tendina
        e.preventDefault(); e.stopImmediatePropagation();
        const d = i1 > i0 ? 1 : -1;
        if (i1 === 0 && window.__sferaVia && matchMedia('(hover: none) and (max-width: 900px)').matches) {   // telefono, da Atelier a Work: la sfera si richiude su se stessa (sfera.js), poi compare Work
          de.classList.add('sf-via'); setTimeout(() => { location.href = a.href; }, window.__sferaVia() + 40); return; }
        de.style.setProperty('--sd', d); de.classList.add('slide-out');
        try { sessionStorage.setItem('slidein', String(d)); } catch (err) {}
        setTimeout(() => { location.href = a.href; }, 460);
        return;
      }
      if (home === toHome) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (esce) return;
      const vai = () => {
      const r = hd.getBoundingClientRect(), voci = [...hd.children].filter(c => c.offsetWidth), SU = 540, PS = 45;   // stessi tempi del passaggio a Work (home.js, apri)
      const diviso = toHome && innerWidth > 900 && /\/work\.html$/.test(location.pathname), ms = Math.max(diviso ? 750 : 0, SU + PS * (voci.length - 1));   // da Work a schermo diviso: il riquadro della lista esce a destra intanto che il menu scende (style5.css)
      const dy = toHome ? innerHeight / 2 - r.height / 2 - r.top : matchMedia('(hover: none) and (max-width: 900px)').matches ? innerHeight - r.bottom - 16 : -r.top;   // su telefono il menu scende in fondo allo schermo
        // nella home il menu sta a metà altezza
      // si sposta cambiando "top", non con transform: con transform il browser lo disegna come livello a parte e il testo sembra in grassetto
      // a cascata: salendo da sinistra a destra, scendendo verso la home al contrario (richiesta dell'utente)
      de.classList.add('hd-slide');
      voci.forEach((c, n) => { if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
        c.animate([{ top: '0px' }, { top: dy.toFixed(1) + 'px' }], { duration: SU, delay: (toHome ? voci.length - 1 - n : n) * PS, easing: 'cubic-bezier(.5, 0, .1, 1)', fill: 'both' }); });
      try { sessionStorage.setItem('hdslide', '1'); } catch (err) {}
      document.dispatchEvent(new CustomEvent('hd-slide', { detail: { to: u.pathname, ms, voce: toHome ? null : a } }));   // home.js: l'anteprima di Work sale insieme al menu
      setTimeout(() => { location.href = a.href; }, ms + 50);
      };
      // telefono, con le scritte di clauxdio o Contact aperte: prima escono i testi, poi il menu scende, poi arriva la pagina (richiesta dell'utente, 31/12/2026)
      const aperte = home && matchMedia('(hover: none) and (max-width: 900px)').matches ? hd.querySelectorAll('.dd-pop.open') : [];
      if (!aperte.length) { vai(); return; }
      esce = true; aperte.forEach(d => { d.classList.remove('open', 'hold'); d.classList.add('chiusa'); });
      setTimeout(() => { esce = false; vai(); }, 460);
    }, true);
  }

  /* ---- transizione fra pagine (solo link interni): i contenuti si richiudono a tendina verso l'alto, senza colore ---- */
  if (!reduce) {
    const root = document.documentElement;
    addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leaving', 'sf-via'); });   // tornando indietro la pagina è di nuovo intera
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('data-open') || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname) || (u.pathname === location.pathname && u.hash)) return;
      e.preventDefault();
      // la tendina si misura sulla parte visibile della pagina (il body può essere molto più alto dello schermo)
      const b = document.body, below = Math.max(0, b.offsetHeight - scrollY - innerHeight);
      b.style.setProperty('--cb0', below + 'px'); b.style.setProperty('--cb1', (b.offsetHeight - scrollY) + 'px');
      root.classList.add('leaving');
      setTimeout(() => { location.href = a.href; }, 420);
    });
  }
})();

/* Menu: contorno stondato delle voci, che reagisce al mouse (richiesta dell'utente). Il bordo è una corda chiusa: il movimento del mouse la spinge nel punto più vicino,
   nella sua direzione e in base alla velocità; da lì l'onda corre lungo il bordo, larga e morbida, si smorza e resta il riquadro pulito. Niente scatti. */
document.querySelectorAll('.hd:not(.hd-inv) > a, .hd:not(.hd-inv) > .dd > a, .hd:not(.hd-inv) .langs button').forEach(a => {
  a.querySelector('.pil')?.remove();                                   // quello portato qui dalla home (home.js, apri)
  a.insertAdjacentHTML('beforeend', '<svg class="pil" aria-hidden="true"><path/></svg>');
  const svg = a.querySelector('.pil'), path = svg.querySelector('path'), sola = a.parentElement.classList.contains('dd-pop') && matchMedia('(hover: hover)').matches,   // clauxdio e Contact su computer: si accendono solo col mouse sulla voce, non sulle scritte (mail, loghi)
    zona = a.parentElement.classList.contains('dd') && !sola ? a.parentElement : a;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fisso = a.matches('[aria-current="page"]') && !document.body.classList.contains('is-home');   // la sezione in cui siamo: stesso contorno, sempre visibile e pieno di blu (style5.css)
  const ONDA = 190, RITORNO = 90, SMORZA = 4.6, LARGA = 24, FORZA = 4.5, MAX = 3.5;   // velocità dell'onda (px/s), richiamo, smorzamento, larghezza della spinta (px), forza, deformazione massima (px)
  let chiave = '', W = 0, H = 0, N = 0, ds = 0, X, Y, NX, NY, U, V, raf = 0, prima = 0, dentro = false, lx = 0, ly = 0, lt = 0;
  // il contorno nasce nel punto in cui entra il mouse e allarga il proprio perimetro, netto, fino a circondare il testo; uscendo si richiude nel punto di uscita (dif 0..1, meta: dove va)
  let dif = fisso ? 1 : 0, meta = dif, cx = 0, cy = 0, D = null, raggio = 0;
  const resta = () => fisso || svg.classList.contains('fix');            // 'fix' lo mette anche home.js quando la voce passa alla pagina Work
  const nasce = (x, y) => {                                              // centro tenuto dentro il riquadro, così il bordo resta tondo anche entrando dal margine
    const R = H / 2, ax = Math.max(.5 + R, Math.min(.5 + W - R, x)), ay = .5 + R, m = Math.hypot(x - ax, y - ay), k = m > R * .5 ? R * .5 / m : 1;
    cx = ax + (x - ax) * k; cy = ay + (y - ay) * k; D = X.map((q, i) => Math.hypot(q - cx, Y[i] - cy)); raggio = Math.max(...D) + 5; };
  const pulito = () => { const R = H / 2, cy = .5 + R, x0 = .5 + R, x1 = .5 + W - R; path.setAttribute('d', `M${x0} ${cy - R}H${x1}A${R} ${R} 0 0 1 ${x1} ${cy + R}H${x0}A${R} ${R} 0 0 1 ${x0} ${cy - R}Z`); };
  const misura = () => {
    const w = a.offsetWidth + 1, h = a.offsetHeight + 5, k = w + ',' + h; if (k === chiave) return; chiave = k; W = w; H = h;
    const R = H / 2, cy = .5 + R, x0 = .5 + R, L = Math.max(0, W - 2 * R), x1 = x0 + L, C = Math.PI * R, P = 2 * (L + C);
    N = Math.max(40, Math.round(P / 2.5)); ds = P / N; X = []; Y = []; NX = []; NY = []; U = new Float64Array(N); V = new Float64Array(N);
    for (let i = 0; i < N; i++) { const s = i * ds; let x, y, nx = 0, ny;
      if (s < L) { x = x0 + s; y = cy - R; ny = -1; }
      else if (s < L + C) { const g = (s - L) / R - Math.PI / 2; nx = Math.cos(g); ny = Math.sin(g); x = x1 + R * nx; y = cy + R * ny; }
      else if (s < 2 * L + C) { x = x1 - (s - L - C); y = cy + R; ny = 1; }
      else { const g = (s - 2 * L - C) / R + Math.PI / 2; nx = Math.cos(g); ny = Math.sin(g); x = x0 + R * nx; y = cy + R * ny; }
      X.push(x); Y.push(y); NX.push(nx); NY.push(ny); }
  };
  // spinta: (px, py) punto del mouse nel riquadro, (vx, vy) spostamento in px dall'ultimo evento
  const spingi = (px, py, vx, vy) => {
    const m = Math.hypot(vx, vy); if (!m) return; const k = Math.min(1, 16 / m) * FORZA;
    for (let i = 0; i < N; i++) { const q = Math.hypot(X[i] - px, Y[i] - py) / LARGA; if (q < 3) V[i] += (vx * NX[i] + vy * NY[i]) * k * Math.exp(-q * q); }
    avvia();
  };
  const avvia = () => { if (!raf) { prima = performance.now(); raf = requestAnimationFrame(passo); } };
  const passo = now => {
    let dt = Math.min(.04, Math.max(0, (now - prima) / 1000)), e = 0; prima = now;
    if (resta()) meta = 1;
    if (dif < meta) dif = Math.min(1, dif + dt / .46); else if (dif > meta) dif = Math.max(0, dif - dt / .3);
    const r = dif < 1 ? (1 - (1 - dif) ** 2) * raggio : 0;                // quanto è largo il tondo che cresce
    const c = ONDA * ONDA / (ds * ds);
    for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004);
      for (let i = 0; i < N; i++) V[i] += (c * (U[(i + 1) % N] - 2 * U[i] + U[(i + N - 1) % N]) - RITORNO * U[i] - SMORZA * V[i]) * h;
      for (let i = 0; i < N; i++) U[i] += V[i] * h; }
    const p = []; for (let i = 0; i < N; i++) { const u = MAX * Math.tanh(U[i] / MAX); e = Math.max(e, Math.abs(u), Math.abs(V[i]) / 12);
      let x = X[i], y = Y[i], f = 1;
      if (dif < 1) { const d = D[i], h = Math.max(4 - Math.abs(r - d), 0) / 4; f = Math.max(0, Math.min(r, d) - h * h) / d; x = cx + (x - cx) * f; y = cy + (y - cy) * f; }   // il bordo avanza finché tocca la forma finale, con un raccordo morbido
      p.push((x + NX[i] * u * f).toFixed(2) + ' ' + (y + NY[i] * u * f).toFixed(2)); }
    if (dif <= 0 && !meta) { U.fill(0); V.fill(0); path.removeAttribute('d'); svg.classList.remove('esce'); raf = 0; return; }
    if (e < .06 && dif >= 1 && meta) { U.fill(0); V.fill(0); pulito(); raf = 0; return; }
    path.setAttribute('d', 'M' + p.join('L') + 'Z'); raf = requestAnimationFrame(passo);
  };
  const muove = e => { if (!dentro) return; const r = a.getBoundingClientRect(), x = e.clientX - r.left + 1, y = e.clientY - r.top + 3; if (!calmo) spingi(x, y, e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; };
  zona.addEventListener('mouseenter', e => {
    dentro = true; misura();
    const b = a.getBoundingClientRect();
    if (calmo) { dif = meta = 1; pulito(); }
    else if (!resta()) { if (dif <= 0 || !D) nasce(e.clientX - b.left + 1, e.clientY - b.top + 3); meta = 1; }   // rientrando subito riprende da dov'era
    svg.classList.remove('esce'); svg.classList.add('on'); if (calmo) return;
    // entrando: spinta nella direzione da cui arriva il mouse; se non c'è movimento, dal bordo più vicino verso il centro
    const r = a.getBoundingClientRect(); let vx = e.movementX || 0, vy = e.movementY || 0;
    if (Math.hypot(vx, vy) < 1) { vx = Math.sign(r.left + r.width / 2 - e.clientX) || 1; vy = Math.sign(r.top + r.height / 2 - e.clientY) || 1; }
    const m = Math.hypot(vx, vy), k = Math.max(9, Math.min(16, m)) / m; lx = e.clientX; ly = e.clientY; spingi(e.clientX - r.left + 1, e.clientY - r.top + 3, vx * k, vy * k);
  });
  // il menu sale o scende: la voce cliccata resta nel tondo pieno di blu per tutto il tragitto, le altre lo richiudono
  document.addEventListener('hd-slide', e => {
    misura();
    if (e.detail.voce === a) { if (dif <= 0 || !D) nasce(W / 2, H / 2); svg.style.animation = 'none'; svg.classList.add('fix'); meta = 1; avvia(); }
    else if (dif > 0) { if (resta()) svg.classList.add('pien'); fisso = dentro = false; svg.classList.remove('fix', 'on'); svg.classList.add('esce'); if (dif >= 1 || !D) nasce(W / 2, H / 2); meta = 0; avvia(); }
  });
  zona.addEventListener('mousemove', muove, { passive: true });
  zona.addEventListener('mouseleave', e => { if (!calmo && dentro) muove(e); dentro = false; svg.classList.remove('on');
    if (resta() || !meta) return; if (calmo) { dif = meta = 0; path.removeAttribute('d'); return; }
    const b = a.getBoundingClientRect(); if (dif >= 1) nasce(e.clientX - b.left + 1, e.clientY - b.top + 3); meta = 0; svg.classList.add('esce'); avvia(); });
  if (fisso) { svg.classList.add('fix'); if (window.__spa) svg.style.animation = 'none'; const m = () => { misura(); if (!raf) pulito(); }; m(); new ResizeObserver(m).observe(a); }
});

/* TELEFONO, Contact: frecce che puntano verso la scritta e, in mezzo, quadratini (▪, disegnati a mano: come carattere cambierebbero da un telefono all'altro) */
window.__frecce = (dx, dy) => Array.from((!dx ? (dy < 0 ? '↓⇣' : '↑⇡') : dx > 0 ? '←⇠' : '→⇢') + '▪▪');
// simboli del menu su telefono: solo dal nero al grigio dello sfondo, mai bianchi né blu (richiesta dell'utente, 31/12/2026). Sul video scuro di Work prevalgono i grigi, altrimenti non si vedrebbero
window.__tono = (b, scuro) => (scuro ? ['#cbcbc8', '#acaca9', '#8e8e8b', '#70706e'] : ['#000', '#000', '#3a3a39', '#747472'])[Math.min(3, (b * 4) | 0)];
window.__segno = (ctx, s, x, y) => { if (s === '▪') ctx.fillRect(x - 2.25, y - 2.25, 4.5, 4.5); else {   // ogni simbolo si disegna una volta sola e poi si riusa come immagine: scriverlo ogni volta, con i caratteri di riserva, è lento
    const d = Math.min(2, devicePixelRatio || 1), k = ctx.fillStyle + s + d; let g = __segni.get(k);
    if (!g) { g = document.createElement('canvas'); g.width = g.height = 18 * d; const q = g.getContext('2d'); q.scale(d, d); q.font = ctx.font; q.fillStyle = ctx.fillStyle; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, 9, 9); __segni.set(k, g); }
    ctx.drawImage(g, Math.round((x - 9) * d) / d, Math.round((y - 9) * d) / d, 18, 18); } };
window.__segni = new Map();

/* TELEFONO: la piccola sfera blu intorno ad "Atelier". La disegnano home.js nel menu iniziale e la stella qui sotto, durante la discesa del menu e dentro Atelier: stesso disegno e stesso orologio,
   così passando da una pagina all'altra è sempre la stessa sfera, senza stacchi (richiesta dell'utente, 31/12/2026). Quadrati pieni davanti e vuoti dietro. */
window.__sferetta = (() => {
  const NP = 38, RG = 28, GOLD = Math.PI * (3 - Math.sqrt(5)), P = Array.from({ length: NP }, (_, i) => { const y = 1 - 2 * (i + .5) / NP, r = Math.sqrt(1 - y * y); return [Math.cos(GOLD * i) * r, y, Math.sin(GOLD * i) * r]; });
  return (ctx, cx, cy, w, t, vis, alfa, acc) => {
    if (t === null) t = Date.now() / 1000 % 86400;                      // l'ora vera: uguale in tutte le pagine
    const ry = t * .42, rx = -.32 + Math.sin(t * .3) * .12, c1 = Math.cos(ry), s1 = Math.sin(ry), c2 = Math.cos(rx), s2 = Math.sin(rx), R = RG * (.55 + .45 * vis) * (1 + .04 * Math.sin(t * .9)), q = new Map();
    for (const [x, y, z] of P) { const x1 = x * c1 + z * s1, z1 = z * c1 - x * s1, y1 = y * c2 - z1 * s2, z2 = y * s2 + z1 * c2, pf = 3.4 / (3.4 - z2);
      const X = cx + x1 * R * pf, Y = cy + y1 * R * pf, k = Math.round((X - cx) / 6) + ',' + Math.round((Y - cy) / 6), p = q.get(k); if (!p || p[2] < z2) q.set(k, [X, Y, z2]); }
    ctx.fillStyle = ctx.strokeStyle = acc; ctx.lineWidth = 1;
    for (const [X, Y, z] of q.values()) { if (Math.abs(Y - cy) < 9 && Math.abs(X - cx) < w / 2 - 6) continue;   // passa vicino alla scritta senza coprirla
      const d = (z + 1) / 2, s = 1.6 + 2.2 * d;
      ctx.globalAlpha = (.25 + .75 * d) * alfa;
      if (d < .4) ctx.strokeRect(X - s / 2, Y - s / 2, s, s); else ctx.fillRect(X - s / 2, Y - s / 2, s, s); }
    ctx.globalAlpha = 1;
  };
})();

/* TELEFONO, tutte le pagine: stella di simboli intorno alle voci del menu (richiesta dell'utente, 31/12/2026).
   Al tocco di una voce si apre in fretta e si ritrae, come al clic su computer; dentro una sezione resta piccola e viva intorno alla voce aperta.
   Un canvas solo, fuori dal body: così il passaggio fra le pagine non lo trascina via. home.js chiede a __stella quanto è aperta, per spegnere intanto i suoi simboli. */
(() => {
  if (!matchMedia('(hover: none) and (max-width: 900px)').matches || window.__stella) return;
  const root = document.documentElement, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'); cv.id = 'stella'; cv.setAttribute('aria-hidden', 'true'); root.appendChild(cv);   // una striscia alta 300 px (style5.css) intorno al menu, che lo segue: a tutto schermo era pesante
  const ctx = cv.getContext('2d'), CW = 9, CH = 10, DG = Array.from('✶⋆→⥲⤦∴⊹⋙≒∷∶∎°⁛⁂'), pick = q => { const D = q || DG; return D[(Math.random() * D.length) | 0]; };
  const segni = (a, dx, dy) => a.classList.contains('brand') ? Array.from('✶⋆✦✧✷⋆') : a.parentElement.classList.contains('dd-pop') ? window.__frecce(dx, dy) : null;   // clauxdio stelline, Contact freccette e quadratini, come nella home (home.js)
  // [dx, dy, simboli da ferma, simboli in più al tocco]
  const RAGGI = [[0, -1, 3, 5], [0, 1, 1.6, 5], [1, -1, 1.6, 3], [-1, -1, 1.6, 3], [1, 1, .8, 3], [-1, 1, .8, 3], [1, 0, 1.2, 2.5], [-1, 0, 1.2, 2.5]];
  const SALE = 120, FERMA = 90, SCENDE = 560;                          // tempi del tocco, in ms
  const stelle = new Map();
  const di = a => { let v = stelle.get(a); if (!v) stelle.set(a, v = { t0: -1e9, q: 0, b: 0,
    g: RAGGI.map(([dx, dy, n, m]) => ({ dx, dy, n, m, D: segni(a, dx, dy), f: Math.random() * 6.3, w: .5 + Math.random() * .6, k: 1, c: Array.from({ length: Math.ceil((n + m) * 1.3) }, () => ({ s: pick(segni(a, dx, dy)), t: 0, b: 0 })) })) }); return v; };
  const colpo = t => { const d = t - SALE - FERMA; return t < 0 ? 0 : t < SALE ? Math.sin(t / SALE * Math.PI / 2) : d < 0 ? 1 : d < SCENDE ? Math.pow(1 - d / SCENDE, 2) : 0; };
  let cima = -1, geo = null, geoT = 0, vivo = performance.now() + 2500;   // geo: posti di voci e scritte; si rimisurano di continuo solo mentre qualcosa si muove, altrimenti ogni tanto
  const sveglia = () => { vivo = performance.now() + 1600; };
  const misuraGeo = now => { if (geo && now > vivo && now - geoT < 500) return geo; geoT = now;
    const voci = [...document.querySelectorAll('.hd:not(.hd-inv) > a, .hd:not(.hd-inv) > .dd > a')].filter(a => a.offsetWidth), posti = new Map(voci.map(a => [a, a.getBoundingClientRect()])), f = document.querySelector('.wly.on');
    return geo = { posti, scritte: [...document.querySelectorAll('.hd .dd.open .pl')].map(e => e.getBoundingClientRect()), fin: f && f.getBoundingClientRect() }; };
  const postoDi = a => geo.posti.get(a) || a.getBoundingClientRect();
  let vh = innerHeight, W = 0, H = 0, dpr = 1, sym = '', acc = '', gira = false, ultimo = 0, sporco = null;
  // vh: innerHeight letto solo quando cambia lo schermo; leggerlo a ogni fotogramma costringeva a ricalcolare la pagina (40 ms con la sfera)
  const misura = () => { vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    const s = getComputedStyle(root); sym = '400 9px ' + s.getPropertyValue('--sym'); acc = s.getPropertyValue('--acc').trim(); };
  // sfera di Atelier: qui mentre il menu scende dalla home e dentro Atelier; arrivando dalla home c'è già, altrimenti cresce
  const casa = document.body.classList.contains('is-home'), daCasa = root.classList.contains('arrive');
  let palla = casa ? null : [...document.querySelectorAll('.hd:not(.hd-inv) a[aria-current="page"]')].find(a => /personal|atelier/.test(a.getAttribute('href') || '')) || null, pk = palla && daCasa ? 1 : 0;
  if (casa) document.addEventListener('hd-slide', e => { const a = e.detail.voce; if (a && /personal|atelier/.test(a.getAttribute('href') || '')) { palla = a; pk = window.__sferaK || 0; via(); } sveglia(); });
  window.__sferaMia = () => !!palla;
  addEventListener('pageshow', e => { if (e.persisted && casa) palla = null; });
  const aperta = () => document.body.classList.contains('is-home') ? null : document.querySelector('.hd:not(.hd-inv) a[aria-current="page"]');
  const frame = now => {
    const sez = aperta(); if (sez) di(sez);
    if (!stelle.size && !palla) { gira = false; return; }                         // niente da disegnare: il ciclo si ferma
    requestAnimationFrame(frame);
    const mosso = [...stelle.values()].some(v => now - v.t0 < SALE + FERMA + SCENDE);
    if (now - ultimo < (mosso ? 15 : calmo ? 400 : palla ? 30 : 48)) return;         // da ferma bastano 20 fotogrammi al secondo
    const dt = Math.min(.1, (now - ultimo) / 1000), t = calmo ? 3 : now / 1000; ultimo = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (sporco) ctx.clearRect(...sporco); sporco = null;
    misuraGeo(now); const rif = [...geo.posti.values()][0], alto = rif ? Math.round(Math.max(0, Math.min(vh - H, rif.top + rif.height / 2 - H / 2))) : 0;
    if (alto !== cima) { cima = alto; cv.style.transform = `translateY(${alto}px)`; }
    const o = { top: alto }, piu = (r, x, y) => ({ l: r.left - x, r: r.right + x, t: r.top - o.top - y, b: r.bottom - o.top + y });
    const vie = [...geo.posti.values()].map(r => piu(r, 6, 5));
    geo.scritte.forEach(r => vie.push(piu(r, 6, 8)));   // mai sopra le altre voci o le scritte aperte
    if (geo.fin) vie.push(piu(geo.fin, 0, 3));       // né sopra la finestra di un progetto
    const scuro = document.body.classList.contains('w-pieno');   // Work su telefono, quando dietro c'è il video
    ctx.font = sym; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    if (palla) { const r = postoDi(palla), cx = r.left + r.width / 2, cy = r.top + r.height / 2 - o.top, esce = root.classList.contains('sf-via') || root.classList.contains('slide-out');
      pk += ((esce ? 0 : 1) - pk) * Math.min(1, dt * (esce ? 7 : 5)); window.__sferetta(ctx, cx, cy, r.width, calmo ? 3 : null, pk, pk, acc);
      x0 = cx - 46; x1 = cx + 46; y0 = cy - 46; y1 = cy + 46; }
    for (const [a, v] of stelle) {
      v.b = calmo ? 0 : colpo(now - v.t0); v.q += ((a === sez ? 1 : 0) - v.q) * (calmo ? 1 : Math.min(1, dt * 4));
      if (!a.isConnected || (a !== sez && v.q < .02 && now - v.t0 > SALE + FERMA + SCENDE)) { stelle.delete(a); continue; }
      const r = postoDi(a), cx = r.left + r.width / 2, cy = r.top + r.height / 2 - o.top;
      for (const g of v.g) {
        const L = g.n * v.q * (.74 + .22 * Math.sin(t * (g.w + .5) + g.f) + .12 * Math.sin(t * g.w * 3 + g.f * 2)) + g.m * g.k * v.b;
        for (let k = 0; k < g.c.length && k < L; k++) {
          const c = g.c[k], x = g.dy ? cx + g.dx * (k + (a === palla ? 4 : 2)) * CW : (g.dx > 0 ? r.right + 7 : r.left - 7) + g.dx * (k + 1) * CW, y = cy + g.dy * (k + (a === palla ? 4 : 2.2)) * CH;   // intorno ad Atelier parte da fuori la sfera
          if (x < 6 || x > W - 6 || y < 6 || y > H - 5 || vie.some(z => x > z.l && x < z.r && y > z.t && y < z.b)) continue;
          if (now > c.t) { if (c.t && !calmo) c.s = pick(g.D); c.t = now + (v.b > .05 ? 70 + Math.random() * 90 : 250 + Math.random() * 600); c.b = Math.random(); }
          ctx.fillStyle = __tono(c.b, scuro);
          ctx.globalAlpha = Math.min(1, L - k) * Math.max(.35, 1 - .08 * k); __segno(ctx, c.s, x, y);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
    }
    ctx.globalAlpha = 1; if (x1 > -1) sporco = [x0 - 12, y0 - 12, x1 - x0 + 24, y1 - y0 + 24];
  };
  const via = () => { if (!gira) { gira = true; requestAnimationFrame(frame); } };
  const tocca = e => {
    const a = e.target.closest?.('.hd:not(.hd-inv) > a, .hd:not(.hd-inv) > .dd > a'); if (!a || calmo) return;
    const v = di(a), n = performance.now(); if (n - v.t0 < 500) return;  // il dito e poi il clic: un colpo solo
    sveglia(); v.t0 = n; v.g.forEach(g => { g.k = .65 + Math.random() * .6; }); via();
  };
  window.__stella = a => stelle.get(a)?.b || 0;
  misura(); addEventListener('resize', () => { misura(); sporco = null; sveglia(); });
  addEventListener('pointerdown', tocca, { capture: true, passive: true }); addEventListener('click', tocca, true);
  document.addEventListener('visibilitychange', via); addEventListener('pageshow', () => { sveglia(); via(); });
  new MutationObserver(sveglia).observe(root, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => { sveglia(); setTimeout(via, 60); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });   // da casa a Work la pagina può cambiare senza ricaricarsi
  via();
})();
