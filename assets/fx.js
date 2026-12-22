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
    if (n && a && !/personal/.test(a.getAttribute('href')) && !a.querySelector('sup')) a.insertAdjacentHTML('beforeend', `<sup class="n">${String(n).padStart(2, '0')}</sup>`);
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
      const isA = /personal\.html/.test(it.getAttribute('href') || '');   // Atelier: i simboli si contaminano del blu della sfera (home.js)
      const CW = 11, CH = 12, cy = r.top + r.height / 2 - innerHeight / 2;
      const RIGHT = [[1, 0], [1, -1], [1, 1], [0, -1], [0, 1], [2, -1], [2, 1], [1, -2], [1, 2]];
      // clauxdio verso destra (e in verticale), Contact verso sinistra (e in verticale), Work/Atelier ai lati e in alto
      const DIRS = it.classList.contains('brand') ? RIGHT
        : /contact\.html/.test(it.getAttribute('href') || '') ? RIGHT.map(([a, b]) => [-a, b])
        : it.closest('.dd[data-list]') ? [[1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [2, -1], [-2, -1], [1, -2], [-1, -2],
                                          [0, 1], [1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2]]   // quelli in basso solo in avvicinamento
        : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      // margine: una colonna e una riga vuote attorno al rettangolo evidenziato del tasto
      const clear = ([px, py]) => Math.abs(px - cx) >= r.width / 2 + CW * 1.5 || Math.abs(py - cy) >= r.height / 2 + CH * 1.5;
      const rays = (MOB ? DIRS.filter(([a, b]) => b <= 0 && Math.abs(a) <= 1 && true).slice(0, 3) : DIRS).map(([dx, dy]) => {
        const m = Math.max(Math.abs(dx), Math.abs(dy)), ux = dx / m, uy = dy / m, len = Math.hypot(dx, dy);
        // clauxdio e Contact: la colonna verticale sta sulla prima lettera di clauxdio / l'ultima di Contact (verso il bordo dello schermo)
        // ed è più lunga delle altre; i raggi obliqui partono da lì, così restano attaccati alla colonna
        const isB = it.classList.contains('brand'), side = isB || /contact\.html/.test(it.getAttribute('href') || '');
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
            if (isA) { e._pb = .95 * Math.exp(-k0 / 9); if (Math.random() < e._pb) e.classList.add('bl'); }   // più blu vicino alla sfera
            row.appendChild(e); cells.push([k0, e, true, '']);
          });
        }
        return { dx: dx / len, dy: dy / len, down: false,   // niente più tendine sotto Work e Atelier: anche i raggi in basso restano accesi
                n, roll, cells, s: 0, p: .85 + Math.random() * .15, L: 0 };
      });
      const st = { it, rays, r, q: 0, inside: false, boom: 0, kick: 0, vx: 0, vy: 0 };
      // ogni secondo cambia il "seed" delle lunghezze: ogni raggio riceve una nuova lunghezza di base
      st.reseed = setInterval(() => rays.forEach(ray => { ray.n = ray.roll(); }), 1000);
      const step = () => {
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
      if (bin && !cur.inside) cur.rise = true;                                          // entrata nel tasto: piccola esplosione
      cur.inside = bin; cur.q = bq;
    };
    // effetto matrix continuo: i caratteri cambiano a ritmo costante, anche durante l'esplosione e mentre sfumano
    if (!reduce) setInterval(() => { for (const e of row.children) if (!e.classList.contains('hid')) { e.textContent = pick(); if (e._pb && Math.random() < .25) e.classList.toggle('bl', Math.random() < e._pb); } }, MOB ? 280 : 105);   // solo quelli visibili   // ritmo fisso: ~9,5 cambi al secondo per ogni simbolo, sempre uguale
    if (!reduce) {
      addEventListener('mousemove', track, { passive: true });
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
      cdd.addEventListener('mouseleave', () => { clearTimeout(th); cdd.classList.add('hold'); th = setTimeout(drop, 5000); });
      cdd.addEventListener('mouseenter', () => { clearTimeout(th); cdd.classList.remove('hold'); });
      document.querySelectorAll('.hd > a, .hd > .dd').forEach(x => { if (x !== cdd) { x.addEventListener('mouseenter', drop); x.addEventListener('focusin', drop); } });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') drop(); });
    }

    // giorno / notte, in basso a sinistra
    const tg = add('bl', '<button type="button" aria-label="Switch light / dark">☼</button>');
    tg.classList.add('theme');
    const btn = tg.querySelector('button');
    const setTh = th => {
      document.documentElement.dataset.theme = th;
      try { localStorage.setItem('theme', th); } catch (e) {}
      btn.setAttribute('aria-pressed', String(th === 'dark'));
    };
    btn.addEventListener('click', () => setTh(document.documentElement.dataset.theme === 'dark' ? 'day' : 'dark'));
    setTh(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'day');
    add('tl', '<b>Digital design studio</b>');
    const tc = add('tr', 'UTC <b>00:00:00</b>');
    const av = document.querySelector('.fd .av');
    add('br', `<span class="dot"></span>${av ? av.innerHTML : 'Available'}`);
    // orario UTC reale, aggiornato ogni secondo
    const b = tc.querySelector('b'), p2 = n => String(n).padStart(2, '0');
    const clock = () => { const d = new Date(); b.textContent = `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`; };
    clock(); setInterval(clock, 1000);
  }

  /* ---- cursore: mirino con etichetta sui media ---- */
  if ((fine || (home && matchMedia('(hover: none)').matches)) && !reduce) {     // sul telefono: col "tap and hold"
    const c = document.createElement('div'); c.className = 'cur'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<i></i><span></span>';
    document.body.appendChild(c);
    const lab = c.querySelector('span');
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      const t = e.target.closest && e.target.closest('[data-open], .clip, .stack > div, .cs-next, .table a, .px');
      let word = '';
      if (t) {
        const v = t.matches('.clip, .stack > div') && t.querySelector('video');
        word = v ? (v.paused ? 'Play' : 'Pause') : t.matches('[data-open]') ? 'View' : t.matches('.cs-next') ? 'Next →' : 'Open';
      }
      c.classList.toggle('on', !!word);
      if (word) lab.textContent = word;
    }, { passive: true });
    (function loop() { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); })();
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
      const at = p => /\/personal(\.html$|\/)/.test(p) ? 1 : /\/contact\.html$/.test(p) ? 2 : -1;
      if (at(u.pathname) > 0) try { sessionStorage.setItem('slidein', '1'); } catch (err) {}
      setTimeout(() => { location.href = a.href; }, 560);
    }, true);
  }

  /* ---- transizione col menu: dalla home a una pagina il menu sale in cima (dove sta, con le stesse posizioni, nelle pagine interne),
     da una pagina alla home scende al centro; tutto il resto sfuma. Poi la pagina nuova entra piano (lang.js + html.arrive).
     Tra due pagine interne resta la tendina qui sotto. ---- */
  if (!reduce) {
    const hd = document.querySelector('.hd'), home = document.body.classList.contains('is-home'), de = document.documentElement;
    addEventListener('pageshow', e => { if (e.persisted && hd) { de.classList.remove('hd-slide', 'slide-out'); hd.style.transition = hd.style.transform = hd.style.top = ''; } });
    if (hd) document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('data-open') || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname)) return;
      const toHome = /\/(index\.html)?$/.test(u.pathname);
      // tra due pagine della barra (Work · Atelier · Contact): la barra resta ferma, i contenuti scorrono verso il lato opposto
      // a quello in cui si va (nell'ordine della barra), e la pagina nuova entra dall'altro lato (lang.js + html.arrive-x)
      const at = p => /\/work\.html$/.test(p) ? 0 : /\/personal(\.html$|\/)/.test(p) ? 1 : /\/contact\.html$/.test(p) ? 2 : -1;
      if (!home && !toHome) {
        const i0 = at(location.pathname), i1 = at(u.pathname);
        if (i0 < 0 || i1 < 0 || i0 === i1) return;                       // altre pagine: resta la tendina
        e.preventDefault(); e.stopImmediatePropagation();
        const d = i1 > i0 ? 1 : -1;
        de.style.setProperty('--sd', d); de.classList.add('slide-out');
        try { sessionStorage.setItem('slidein', String(d)); } catch (err) {}
        setTimeout(() => { location.href = a.href; }, 460);
        return;
      }
      if (home === toHome) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const r = hd.getBoundingClientRect(), t0 = parseFloat(getComputedStyle(hd).top) || 0;
      const dy = toHome ? innerHeight / 2 - r.height / 2 - r.top : -r.top;   // nella home il menu sta a metà altezza
      // si sposta cambiando "top", non con transform: con transform il browser lo disegna come livello a parte e il testo sembra in grassetto
      hd.style.transition = 'none'; hd.style.top = t0 + 'px'; hd.offsetWidth;
      de.classList.add('hd-slide');
      hd.style.transition = 'top .85s cubic-bezier(.65, 0, .3, 1), background-color .4s, border-color .4s';
      hd.style.top = (t0 + dy).toFixed(1) + 'px';
      try { sessionStorage.setItem('hdslide', '1'); } catch (err) {}
      document.dispatchEvent(new CustomEvent('hd-slide', { detail: { to: u.pathname, ms: 850 } }));   // home.js: l'anteprima di Work sale insieme al menu
      setTimeout(() => { location.href = a.href; }, 900);
    }, true);
  }

  /* ---- transizione fra pagine (solo link interni): i contenuti si richiudono a tendina verso l'alto, senza colore ---- */
  if (!reduce) {
    const root = document.documentElement;
    addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leaving'); });   // tornando indietro la pagina è di nuovo intera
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
