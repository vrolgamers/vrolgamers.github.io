/* Work, lista dei progetti.
   1) Passando su una riga si apre sotto, a tendina, un riquadro con il video del lavoro come sfondo (data-wpm; l'immagine se non c'è) e sopra, in bianco, logo, dati e descrizione (.wt). Una riga alla volta: quella che si chiude e quella che si apre
      hanno la stessa durata e la stessa curva (style5.css), così la riga sotto il mouse non scappa.
   2) Cliccando, il progetto si apre in una finestra (.wly) sopra la lista e il video, che restano visibili dietro; sotto i 900 px prende tutta la pagina. Nella barra blu, sempre visibile,
      ci sono "Back" e "Next project" (il successivo della lista; dopo l'ultimo si riparte dal primo). La chiudono anche Esc, un clic fuori, "indietro" del browser o "Work" nel menu. L'indirizzo prende #slug: i link work.html#slug lo aprono subito. */
(() => {
  const table = document.querySelector('.table'), items = [...document.querySelectorAll('.table li.wp')];
  if (!table || !items.length) return;
  const root = document.documentElement, main = document.querySelector('main');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.querySelector('.wstage'), mont = stage && stage.querySelector('.wmont');

  /* ---- 1) miniatura a tendina ---- */
  // il video della tendina va solo mentre la riga è aperta, e mai dietro la finestra del progetto
  const gioca = () => items.forEach(li => { const v = li._v; if (!v) return;
    if (li.classList.contains('hov') && !cur) { if (!v.src) v.src = v.dataset.film; v.play().catch(() => {}); } else if (!v.paused) v.pause(); });
  if (matchMedia('(hover: hover)').matches) {
    table.classList.add('mini');
    const hov = li => { items.forEach(o => o.classList.toggle('hov', o === li)); gioca(); };
    const pics = () => items.forEach(li => { const i = li.querySelector('.wt img'); if (!i.src) i.src = i.dataset.src; });
    items.forEach(li => {
      const a = li.querySelector(':scope > a'), w = li.querySelector('.wt'), im = new Image();
      im.alt = ''; im.decoding = 'async'; im.dataset.src = a.dataset.wpv;
      if (a.dataset.wpm && !reduce) {
        const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.dataset.film = a.dataset.wpm; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
        v.addEventListener('playing', () => v.classList.add('va')); w.prepend(v); li._v = v;
      }
      w.prepend(im);          // descrizione, dati e logo sono già nella pagina (work_tip in build.py)
      w.addEventListener('click', () => open(li));
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { pics(); hov(li); } });
    });
    // la miniatura si apre solo quando il mouse si muove davvero, non perché era fermo lì durante il caricamento o la transizione
    const t0 = performance.now();
    table.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || cur || performance.now() - t0 < (window.__spa ? 100 : 1000)) return;
      const li = e.target.closest('li.wp'); if (li && !li.classList.contains('hov')) { pics(); hov(li); }
    }, { passive: true });
    table.addEventListener('mouseleave', () => { if (!cur) hov(null); });
    table.addEventListener('focusout', e => { if (!cur && !table.contains(e.relatedTarget) && !table.matches(':hover')) hov(null); });
    addEventListener('load', () => setTimeout(pics, 1500));            // pronte prima che servano
  }

  /* ---- 2) il progetto a tutta pagina ---- */
  const lay = document.createElement('div');
  lay.className = 'wly'; lay.inert = true;
  lay.setAttribute('role', 'dialog'); lay.setAttribute('aria-modal', 'true');
  lay.innerHTML = '<div class="wly-b"><button type="button" class="wly-x"><i aria-hidden="true">←</i><span lang="en">Back</span><span lang="it">Indietro</span></button><div class="wly-t"></div><button type="button" class="wly-n"><span lang="en">Next project</span><span lang="it">Progetto successivo</span><i aria-hidden="true">→</i></button></div><div class="wly-c"></div>';
  const vel = document.createElement('div'); vel.className = 'wly-v'; vel.setAttribute('aria-hidden', 'true');   // clic fuori dalla finestra
  document.body.append(vel, lay);
  lay.querySelector('.wly-x').setAttribute('aria-label', 'Back to the list');
  const giu = matchMedia('(hover: none) and (max-width: 900px)').matches;   // telefono: menu in basso, lista e progetti in una finestra sopra il video
  const fin = () => giu || innerWidth > 900;                           // finestra (computer e telefono) o tutta pagina (finestre strette del computer)
  if (giu) items.forEach(li => { const q = c => li.querySelector('.' + c).textContent.trim(); li.classList.toggle('uguale', q('c1') === q('c2')); });
  const bar = lay.querySelector('.wly-b'), back = lay.querySelector('.wly-x'), tit = lay.querySelector('.wly-t'), box = lay.querySelector('.wly-c');
  if (giu) lay.prepend(tit);                                           // telefono: titolo in alto, tasti nella barra in basso (style5.css)
  const EASE = 'cubic-bezier(.76, 0, .18, 1)';
  /* comparse, SOLO TELEFONO (richiesta dell'utente, 31/12/2026): al tocco il rettangolo della riga si riempie di blu; la finestra del progetto si allarga dalla sua riga, i testi arrivano parola per parola, i dati riga per riga, video e immagini si scoprono quando entrano nella vista. */
  const vive = () => giu && !reduce, LISCIA = 'cubic-bezier(.16, 1, .3, 1)';
  let attesa = [], dentro = [], chiesto = 0, cambia = false, tocco = false;
  const fuori = () => { attesa.forEach(e => e.classList.remove('wa')); attesa = []; dentro.forEach(a => a.cancel()); dentro = []; clearInterval(chiesto); chiesto = 0; };
  const entra = (e, da, durata, ritardo) => { e.classList.remove('wa'); dentro.push(e.animate([da, {}], { duration: durata, delay: ritardo, easing: LISCIA, fill: 'backwards' })); };
  const parole = p => { if (!p._p) { p._p = [...p.querySelectorAll(':scope > span')].map(l => { const w = l.textContent.trim().split(/\s+/);
      l.replaceChildren(...w.flatMap((x, i) => { const b = document.createElement('span'); b.className = 'pa'; b.textContent = x; return i ? [' ', b] : [b]; })); return [...l.children]; }); } return p._p.find(w => w[0] && w[0].offsetWidth) || []; };
  const guarda = () => {                                               // video e immagini: si aprono dall'alto quando entrano nella vista, uno dopo l'altro
    if (!attesa.length) { clearInterval(chiesto); chiesto = 0; return; }
    const V = box.getBoundingClientRect(), ora = [];
    attesa = attesa.filter(e => { const q = e.getBoundingClientRect(); if (q.top > V.bottom - Math.min(60, q.height * .2)) return true; ora.push([q.top, q.left, e]); return false; });
    ora.sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([, , e], i) => {
      const n = Math.min(i, 8) * 130; entra(e, { clipPath: 'inset(0 0 100% 0)', translate: '0 30px' }, 1100, n);
      const m = e.querySelector('img, video'); if (m) dentro.push(m.animate([{ scale: '1.18' }, {}], { duration: 1500, delay: n, easing: LISCIA, fill: 'backwards' })); });
  };
  const comparse = da => {                                             // da: quanto aspettare che la finestra sia abbastanza aperta
    fuori(); if (!vive()) return;
    [...tit.children].filter(e => e.offsetWidth).forEach((e, i) => entra(e, { opacity: 0, translate: '0 12px' }, 700, da + i * 60));
    box.querySelectorAll('.cs-text .lab').forEach(e => entra(e, { opacity: 0, translate: '-14px 0' }, 700, da + 60));
    let t = da + 120;
    box.querySelectorAll('.cs-text .big').forEach(p => { const w = parole(p), passo = Math.min(22, 620 / (w.length || 1)); w.forEach((b, i) => entra(b, { opacity: 0, translate: '0 .7em' }, 760, t + i * passo)); t += Math.min(620, w.length * 22) * .55; });
    box.querySelectorAll('.pinfo > div').forEach((e, i) => entra(e, { opacity: 0, clipPath: 'inset(0 100% 0 0)', translate: '0 14px' }, 900, t + i * 90)); t += box.querySelectorAll('.pinfo > div').length * 90;
    attesa = [...box.querySelectorAll('.board > *, .cs-lead > .clip')]; attesa.forEach(e => e.classList.add('wa'));
    const c = cur; setTimeout(() => { if (cur === c && !closing && !chiesto) { guarda(); chiesto = setInterval(guarda, 300); } }, t);
  };
  box.addEventListener('scroll', () => { if (chiesto) guarda(); }, { passive: true });
  const riga = li => { const q = row(li), t = new DOMMatrix(getComputedStyle(li).transform), L = lay.getBoundingClientRect();   // dov'è la riga, vista dalla finestra (senza lo scorrimento in corso)
    return `inset(${Math.max(0, q.top - t.m42 - L.top)}px ${Math.max(0, L.right - q.right + t.m41)}px ${Math.max(0, L.bottom - q.bottom + t.m42)}px ${Math.max(0, q.left - t.m41 - L.left)}px)`; };
  const INTERA = 'inset(-70px -70px -70px -70px)';                     // oltre i bordi: lascia vedere l'ombra
  /* lista di Work, SOLO TELEFONO (richiesta dell'utente, 31/12/2026): la lista resta FERMA e scorrendo si sposta il blu (.su), uno ogni PS px, senza ingrandire niente: si parte da "Selected work", poi i progetti. Dietro si vede l'anteprima di quello scelto (sfondo). Tasselli piatti, frontali e attaccati,
     senza spessore e senza rotazioni (deformavano i riquadri in obliquo): Titoli "brand - titolo". */
  const scala = giu && (() => {
    const N = items.length + 1, PS = 46, H = 24, testa = document.querySelector('.work-head'), A = items.map(li => li.querySelector(':scope > a')); let top = 0, chi = -1, raf = 0;
    A.forEach(a => { const t = a.querySelector('.c1'), b = a.querySelector('.c2').textContent.trim(); if (b && !t.textContent.includes(b)) t.prepend(b + ' - '); });   // non se il titolo è già il brand
    for (let i = 0; i < N; i++) { const s = document.createElement('i'); s.className = 'wsn'; s.style.top = i * PS + 'px'; s.setAttribute('aria-hidden', 'true'); table.append(s); }
    // sfondo: fermandosi su un progetto compare la sua anteprima, prima l'immagine nitida e poi, scaricato tutto, il video; su "Selected work" torna il montaggio
    const box = stage.querySelector('.wbox') || stage, film = new Map(); let strato = null, ora = 0, tm = 0;
    const scarica = u => { if (!film.has(u)) film.set(u, fetch(u).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => { film.delete(u); return null; })); return film.get(u); };
    const via = s => { if (!s) return; s.classList.remove('on'); setTimeout(() => { const v = s.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } s.remove(); }, 700); };
    const sfondo = i => { if (i === ora) return; ora = i; const prima = strato; strato = null;
      if (!i) { stage.classList.remove('coperto'); if (mont && mont.src) mont.play().catch(() => {}); via(prima); return; }
      const d = A[i - 1].dataset, s = strato = document.createElement('div'), im = new Image(); s.className = 'wap'; im.alt = ''; s.append(im); box.append(s);
      const mostra = () => { if (strato !== s) { s.remove(); via(prima); return; } s.offsetWidth; s.classList.add('on'); setTimeout(() => { via(prima); if (strato === s) { stage.classList.add('coperto'); if (mont) mont.pause(); } }, 600); };   // il montaggio si ferma quando non si vede più
      im.onload = im.onerror = () => { document.body.classList.add('w-pieno'); mostra(); }; im.src = d.altoi;
      if (d.alto && !reduce) scarica(d.alto).then(u => { if (!u || strato !== s) return; const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.addEventListener('playing', () => v.classList.add('on'), { once: true }); v.src = u; s.append(v); v.play().catch(() => {}); }); };   // se il telefono blocca i video resta l'immagine
    addEventListener('touchend', () => { const v = strato && strato.querySelector('video'); if (v && v.paused) v.play().catch(() => {}); }, { passive: true });
    document.addEventListener('visibilitychange', () => { const v = strato && strato.querySelector('video'); if (v && !document.hidden) v.play().catch(() => {}); });
    setTimeout(() => A.forEach(a => { if (a.dataset.altoi) new Image().src = a.dataset.altoi; }), 4000);   // le immagini, leggere, sono già pronte quando si scorre
    const disegna = () => { raf = 0; const su = Math.round(Math.max(0, Math.min(N - 1, main.scrollTop / PS)));
      if (su !== chi) { chi = su; testa.classList.toggle('su', !su); items.forEach((li, i) => li.classList.toggle('su', i + 1 === su)); clearTimeout(tm); tm = setTimeout(sfondo, 160, su); } };
    const misura = () => { const h = main.clientHeight, tot = 26 + 10 + items.length * (H - 1), y0 = Math.max(12, (h - tot) / 2); top = Math.round(y0 + 26 + 10); A.forEach((a, i) => { a.style.transform = `translate(0, ${top + i * (H - 1)}px)`; });
      main.style.setProperty('--sy', y0 + 'px'); main.style.setProperty('--sh', h + (N - 1) * PS + 'px'); disegna(); };
    main.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(disegna); }, { passive: true });
    testa.addEventListener('click', () => main.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' }));
    misura(); addEventListener('resize', misura); addEventListener('load', misura); new ResizeObserver(misura).observe(main);
    return { cima: li => Math.abs(main.scrollTop / PS - items.indexOf(li) - 1) < .06,
      vai: (li, subito) => { main.scrollTo({ top: (items.indexOf(li) + 1) * PS, behavior: subito || reduce ? 'instant' : 'smooth' }); if (subito) disegna(); } };
  })();
  let cur = null, anim = [], closing = false, asked = false;      // closing: si sta richiudendo; asked: "indietro" già chiesto (un doppio clic non esce dal sito)
  const stop = () => { anim.forEach(a => { a.onfinish = null; a.cancel(); }); anim = []; };
  const row = li => li.querySelector(':scope > a').getBoundingClientRect();
  const posto = () => parseFloat(getComputedStyle(bar).top);
  const band = r => `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px)`;
  const fill = li => {
    const a = li.querySelector(':scope > a');
    tit.replaceChildren(...[...a.querySelectorAll('.c1, .c2, .c3, .c4')].map(s => s.cloneNode(true)));
    lay.setAttribute('aria-label', a.querySelector('.c1').textContent);
    const c = li.querySelector('.wd-in'); box.replaceChildren(c); li._c = c;
    c.querySelectorAll('[data-rv]').forEach(e => e.classList.add('in'));
    lay.scrollTop = box.scrollTop = 0;
  };
  const empty = li => {                                                // il contenuto torna nella sua riga; video e film si fermano
    box.querySelectorAll('video').forEach(v => { if (!v.paused) { v._autoPause = true; v.pause(); } });
    box.querySelectorAll('.yt iframe').forEach(f => f.remove());
    li.querySelector('.wd').append(li._c);
  };
  const lock = on => {                                                 // la lista sotto resta ferma dov'era, senza saltare di lato quando sparisce la barra di scorrimento
    if (on) root.style.setProperty('--sb', (fin() ? 0 : innerWidth - root.clientWidth) + 'px');
    root.classList.toggle('wly-on', on); lay.inert = !on; main.inert = on; if (stage) stage.inert = on;
    if (stage) stage.classList.toggle('shut', on && !fin());
    if (mont && !(on && fin())) {                                      // dietro la finestra il montaggio si vede ancora: continua ad andare
      if (on) { if (!mont.paused) { mont._autoPause = true; mont.pause(); } } else if (!mont._userPaused && !stage.classList.contains('coperto')) mont.play().catch(() => {}); }
    dispatchEvent(new Event('wly'));                                   // il menu torna ai suoi colori normali (non c'è più il video dietro)
  };
  const show = (li, instant, passo) => {                               // passo: da un progetto al successivo, la finestra resta ferma e cambia solo il contenuto
    stop(); asked = false; root.classList.remove('wly-via');
    if (closing) { closing = false; if (cur === li) { if (vive()) box.animate([{ opacity: 0 }, { opacity: 1 }], 300); return; } }          // riaperto mentre si chiudeva: torna intero
    const salto = !!cur;
    if (cur) { const o = cur; empty(o); o.classList.remove('open'); o.querySelector(':scope > a').setAttribute('aria-expanded', 'false'); } else lock(true);
    if (table.classList.contains('mini') && fin()) items.forEach(q => q.classList.toggle('hov', q === li));   // dietro la finestra resta aperta la riga di questo progetto
    if (scala) scala.vai(li, true);
    cur = li; gioca(); li.classList.add('open'); if (giu) items.forEach(q => q.classList.toggle('blu', q === li)); li.querySelector(':scope > a').setAttribute('aria-expanded', 'true');
    const r = row(li); fuori(); fill(li); lay.classList.add('on');
    if (!passo) back.focus({ preventScroll: true });
    if (reduce) return;
    if (instant) { comparse(200); return; }
    if (vive()) {
      if (salto) { comparse(0); return; }
      const cs = getComputedStyle(lay), blu = cs.borderTopColor, o = { duration: 820, easing: 'cubic-bezier(.6, 0, .1, 1)' };
      anim = [lay.animate([{ clipPath: riga(li) }, { clipPath: INTERA }], o), lay.animate([{ backgroundColor: blu }, { backgroundColor: blu, offset: .25 }, { backgroundColor: cs.backgroundColor }], o)];   // parte blu dalla riga e schiarisce aprendosi
      comparse(480); return;
    }
    if (salto) { anim = [box, tit].map(e => e.animate([{ opacity: 0, transform: 'translateX(36px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2, .7, .1, 1)' })); return; }
    if (fin()) { anim = [lay.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2, .7, .1, 1)' })]; return; }
    const o = { duration: 620, easing: EASE };
    anim = [lay.animate([{ clipPath: band(r) }, { clipPath: 'inset(0px)' }], o),
            bar.animate([{ transform: `translateY(${r.top - posto()}px)` }, { transform: 'none' }], o),
            box.animate([{ transform: `translateY(${Math.min(r.top, innerHeight) * .5 + 60}px)` }, { transform: 'none' }], { duration: 780, easing: 'cubic-bezier(.3, .7, .1, 1)' })];
  };
  const hide = () => {
    const li = cur; if (!li || closing) return; const k0 = getComputedStyle(lay).clipPath; stop(); closing = true;
    const a = li.querySelector(':scope > a'); if (scala) scala.vai(li, true); let r = row(li);
    if (giu) {}
    else if (r.top < 60 || r.bottom > innerHeight - 20) { scrollTo({ top: scrollY + r.top - innerHeight * .5, behavior: 'instant' }); r = row(li); }   // la riga era fuori schermo
    const end = () => {
      stop(); fuori(); box.style.opacity = ''; root.classList.remove('wly-via'); empty(li); cur = null; closing = asked = false; lay.classList.remove('on'); lock(false);
      li.classList.remove('open', 'blu'); a.setAttribute('aria-expanded', 'false');
      a.focus({ preventScroll: true });
      if (!li.matches(':hover')) li.classList.remove('hov');
      gioca();
    };
    if (reduce) { end(); return; }
    if (vive()) {                                                      // si richiude nella sua riga, intanto la lista torna
      root.classList.add('wly-via'); const o = { duration: 560, easing: 'cubic-bezier(.6, 0, .1, 1)', fill: 'forwards' };
      anim = [lay.animate([{ clipPath: /^inset/.test(k0) && k0 !== 'inset(0px)' ? k0 : INTERA }, { clipPath: riga(li) }], o),
              ...[box, tit].map(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease', fill: 'forwards' })),
              lay.animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], o)];
      anim[0].onfinish = end; return;
    }
    if (fin()) { anim = [lay.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(18px)' }], { duration: 280, easing: 'ease-in', fill: 'forwards' })]; anim[0].onfinish = end; return; }
    const o = { duration: 480, easing: EASE, fill: 'forwards' };
    anim = [lay.animate([{ clipPath: 'inset(0px)' }, { clipPath: band(r) }], o),
            bar.animate([{ transform: 'none' }, { transform: `translateY(${r.top - posto()}px)` }], o)];
    anim[0].onfinish = end;
  };
  // indirizzo: aprendo si aggiunge un passo alla cronologia, così anche il tasto "indietro" (e il gesto sul telefono) riporta alla lista
  const open = li => { if (cur === li) return; history.pushState({ wly: 1 }, '', '#' + li.id); show(li); };
  const close = () => { if (!cur || closing || asked) return; asked = true; if (history.state && history.state.wly) history.back(); else { history.replaceState(null, '', location.pathname); hide(); } };
  const sync = () => { const li = items.find(o => '#' + o.id === location.hash); if (li) { if (li !== cur || closing) show(li); } else if (cur) hide(); };
  addEventListener('popstate', sync); addEventListener('hashchange', sync);

  items.forEach(li => {
    li.querySelector(':scope > a').addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault();
      if (!vive()) { open(li); return; }
      if (cur || tocco) return; tocco = true; li.classList.add('blu'); const t0 = performance.now(), su = scala.cima(li); if (!su) scala.vai(li);
      const pronto = () => { if (!scala.cima(li) && performance.now() - t0 < 1100) { requestAnimationFrame(pronto); return; } setTimeout(() => { tocco = false; if (!cur) open(li); }, su ? 260 : 140); }; pronto(); });   // il blu scorre fino al progetto toccato, che poi si apre
    li.querySelector('[data-close]')?.addEventListener('click', close);
  });
  back.addEventListener('click', close); vel.addEventListener('click', close);
  // successivo: prende il posto di questo nella cronologia, così "indietro" riporta sempre alla lista
  lay.querySelector('.wly-n').addEventListener('click', () => { if (!cur || closing || asked || cambia) return; const li = items[(items.indexOf(cur) + 1) % items.length];
    const vai = () => { history.replaceState(history.state, '', '#' + li.id); show(li, false, true); };
    if (!vive()) { vai(); return; }
    cambia = true; const c = cur, via = [box, tit].map(e => e.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -18px' }], { duration: 240, easing: 'ease-in', fill: 'forwards' }));   // il progetto di prima esce verso l'alto, poi entra il nuovo
    setTimeout(() => { cambia = false; if (cur === c && !closing && !asked) vai(); via.forEach(x => x.cancel()); }, 250); });
  document.querySelector('.hd a[aria-current="page"]')?.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (cur) { e.preventDefault(); close(); } else if (innerWidth > 900) { e.preventDefault(); e.stopPropagation(); document.querySelector('.hd:not(.hd-inv) .brand').click(); } });   // schermo diviso: un altro clic su Work richiude la lista e torna alla home
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur && !document.querySelector('dialog[open]')) close(); });
  const first = items.find(o => '#' + o.id === location.hash); if (first) show(first, true);
})();

/* Montaggio a schermo intero: cliccando sul riquadro in alto il montaggio si apre su tutto lo schermo
   (Fullscreen API dove c'è, altrimenti un pannello fisso che copre la finestra). Si chiude con clic, × o Esc. */
(() => {
  const box = document.querySelector('.wbox'), mont = box && box.querySelector('.wmont');
  if (!box || !mont) return;
  let lb = null;
  const close = () => {
    if (!lb) return;
    const el = lb; lb = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    el.classList.remove('on');
    document.documentElement.classList.remove('wfs-open');
    setTimeout(() => el.remove(), 450);
    box.focus({ preventScroll: true });
  };
  const open = () => {
    if (lb) return;
    lb = document.createElement('div');
    lb.className = 'wfs';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Montage');
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, autoplay: true, playsInline: true, poster: mont.poster, src: mont.currentSrc || mont.src });
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'wfs-x'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
    lb.append(v, x);
    document.body.append(lb);
    document.documentElement.classList.add('wfs-open');
    v.addEventListener('loadedmetadata', () => { try { v.currentTime = mont.currentTime; } catch (e) {} }, { once: true });   // riprende da dove era l'anteprima
    v.play().catch(() => {});
    requestAnimationFrame(() => lb && lb.classList.add('on'));
    lb.addEventListener('click', close);
    x.focus({ preventScroll: true });
    if (lb.requestFullscreen) lb.requestFullscreen().catch(() => {});
  };
  box.addEventListener('click', open);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && lb) { e.stopImmediatePropagation(); close(); } }, true);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && lb) close(); });   // Esc del browser esce dallo schermo intero: si chiude anche il pannello
})();

/* Work: misure del riquadro salvate per questa finestra (la home le usa per far arrivare l'anteprima nel posto esatto);
   il montaggio parte sempre dall'inizio */
(() => {
  if (!document.body.classList.contains('is-work')) return;
  const box = document.querySelector('.wbox'), v = document.querySelector('.wmont');
  if (!box) return;
  const hh = () => { const h = document.querySelector('.hd'); if (h) document.documentElement.style.setProperty('--hdh', h.offsetHeight + 'px'); };
  hh(); addEventListener('resize', hh); addEventListener('load', hh);
  // schermo diviso: le voci del menu stanno dove sono nella home e il taglio fra video e lista è subito a destra di "Work" (style5.css)
  const wdx = () => { const w = document.querySelector('.hd:not(.hd-inv)')?.children[1]; if (!w || innerWidth <= 900) return; const R = document.documentElement;
    R.style.setProperty('--wl', w.offsetLeft + w.offsetWidth + (parseFloat(getComputedStyle(R).getPropertyValue('--pad')) || 18) + 'px'); };
  wdx(); addEventListener('resize', wdx); addEventListener('load', wdx);
  const save = () => { if (scrollY > 2) return; const r = box.getBoundingClientRect();
    try { localStorage.setItem('wbox7:' + innerWidth + 'x' + innerHeight, JSON.stringify({ x: r.left, y: r.top, w: r.width, h: r.height })); } catch (e) {} };
  save(); addEventListener('load', save); addEventListener('resize', save);
  let from = null; try { const j = JSON.parse(sessionStorage.getItem('wpre-t')); if (j && typeof j.t === 'number' && Date.now() - j.at < 8000) from = { t: j.t, at: j.at }; } catch (e) {}
  try { sessionStorage.removeItem('wpre-t'); } catch (e) {}
  // dalla home: sopra il video resta l'ultimo fotogramma visto, finché il video è arrivato allo stesso punto (niente scatto sulla prima immagine)
  let fr = null; try { fr = sessionStorage.getItem('wpre-f'); sessionStorage.removeItem('wpre-f'); } catch (e) {}
  if (v && from && fr) {
    const im = new Image(); im.alt = ''; im.className = 'wfr'; im.src = fr; v.after(im);
    const via = () => { im.remove(); };
    const pronto = () => { v.requestVideoFrameCallback ? v.requestVideoFrameCallback(via) : setTimeout(via, 80); };
    v.addEventListener('seeked', pronto, { once: true }); setTimeout(via, 4000);
  }
  if (v && window.__spa) return;                                          // aperta dalla home senza cambiare pagina: il video è quello di prima e sta già andando
  if (v) { const z = () => { try { const d = v.duration || 0;                       // dalla home: riprende dal punto in cui era l'anteprima; altrimenti dall'inizio
      v.currentTime = from && d ? (from.t + (Date.now() - from.at) / 1000) % d : 0; } catch (e) {} if (!document.querySelector('.wstage.shut')) v.play().catch(() => {}); };
    if (v.readyState >= 1) z(); else v.addEventListener('loadedmetadata', z, { once: true });
    // telefono: qui il video è solo sfondo e nessuno può fermarlo, quindi ogni pausa viene dal browser e si riparte sempre. Se il browser rifiuta di farlo partire
    // (iPhone in risparmio energetico) al suo posto va la stessa sequenza come immagine animata, finché il video non parte davvero, al primo tocco.
    const tel = matchMedia('(hover: none) and (max-width: 900px)').matches; let mos = null;
    // telefono: si comincia dal grigio chiaro del sito, vuoto, mentre il video si scarica tutto; quando è pronto il suo primo fotogramma (la ragazza con gli occhiali) affiora piano dal grigio e il video parte da lì: mai un'immagine ferma ad aspettare (richiesta dell'utente, 31/12/2026)
    const stage = document.querySelector('.wstage'), ini = new Image(); ini.alt = ''; ini.className = 'wini';
    const pieno = () => document.body.classList.add('w-pieno'), pronto = () => { pieno(); stage.classList.add('pronto'); };   // w-pieno: dietro non c'è più il grigio, il menu diventa bianco (style5.css, fx.js)
    const affiora = () => !v.dataset.ini || matchMedia('(orientation: landscape)').matches ? null
      : new Promise(ok => { ini.onload = () => { v.before(ini); ini.offsetWidth; ini.classList.add('on'); pieno(); setTimeout(ok, 1500); }; ini.onerror = ok; ini.src = v.dataset.ini; });
    const carica = async () => {
      const lista = (matchMedia('(orientation: portrait)').matches ? [v.canPlayType('video/mp4; codecs="hvc1.1.6.L120.90"') === 'probably' && v.dataset.vh, v.dataset.v] : [v.dataset.m]).filter(Boolean);
      const metti = src => { v.src = src; v.load(); parti(); };
      v.addEventListener('error', () => { lista.shift(); if (lista[0]) metti(lista[0]); });      // formato non letto da questo telefono: il successivo
      try {
        if (v.dataset.ini) new Image().src = v.dataset.ini; const r = await fetch(lista[0]); if (!r.ok) throw 0;
        const b = await r.blob(); await affiora(); metti(URL.createObjectURL(new Blob([b], { type: 'video/mp4' })));
      } catch (e) { metti(lista[0]); }
    };
    const riserva = () => { if (mos || !v.paused || !v.dataset.mosso) return; mos = new Image(); mos.alt = ''; mos.className = 'wfr wmos'; mos.onload = pronto; mos.src = v.dataset.mosso; v.after(mos); };
    const parti = () => { if (!v.paused || stage.classList.contains('coperto') || document.hidden || (tel && !v.src)) return; v._userPaused = false; v.muted = true; const p = v.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') riserva(); }); };
    if (tel) { v.addEventListener('playing', pronto); carica(); v.addEventListener('playing', () => { if (mos) { mos.remove(); mos = null; } }); v.addEventListener('pause', () => setTimeout(parti, 60));
      ['loadeddata', 'canplaythrough', 'stalled'].forEach(t => v.addEventListener(t, parti)); ['touchend', 'click'].forEach(t => addEventListener(t, parti, { passive: true, capture: true }));
      addEventListener('pageshow', parti); setInterval(parti, 1200); }
    // telefono: se il browser blocca l'avvio automatico, riprova appena possibile e al primo tocco
    const kick = () => { if (tel) { parti(); return; } if (v.paused && !v._userPaused && !document.querySelector('.wstage.shut')) v.play().catch(() => {}); };
    v.addEventListener('canplay', kick); setTimeout(kick, 500); setTimeout(kick, 1500);
    ['touchstart', 'pointerdown', 'scroll'].forEach(t => addEventListener(t, kick, { passive: true, once: true }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); }); }
})();

/* Menu sopra il video: niente fascia grigia; finché sotto c'è il video i testi hanno i colori invertiti, fuori dal video tornano normali.
   Una copia del menu in "difference" sta dietro a quello vero: la copia si vede solo fin dove arriva il video (--vb), quello vero solo oltre (--vc). */
(() => {
  const hd = document.querySelector('.hd'), stage = document.querySelector('.wstage'), box = document.querySelector('.wbox');
  if (!hd || !stage || !box || !document.body.classList.contains('is-work')) return;
  if (matchMedia('(hover: none) and (max-width: 900px)').matches) return;   // telefono: menu in basso, bianco (style5.css)
  const c = hd.cloneNode(true); c.classList.add('hd-inv'); c.setAttribute('aria-hidden', 'true'); c.inert = true;
  c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); hd.after(c);
  // la voce sotto il mouse è un riquadro vuoto: la sua copia invertita si nasconde, altrimenti si vedrebbe attraverso
  [...hd.children].forEach((d, i) => { const k = c.children[i]; d.addEventListener('mouseenter', () => { k.style.visibility = 'hidden'; }); d.addEventListener('mouseleave', () => { k.style.visibility = ''; }); });
  const items = [...hd.querySelectorAll(':scope > .dd')]; let last = null;
  const upd = () => {
    const b = document.documentElement.classList.contains('wly-on') ? 0 : Math.max(0, Math.min(stage.getBoundingClientRect().bottom, box.getBoundingClientRect().bottom)), v = Math.min(b, 400);
    if (v === last) return; last = v;
    c.style.setProperty('--vb', v + 'px');
    items.forEach(d => d.style.setProperty('--vc', Math.max(0, v - d.getBoundingClientRect().top) + 'px'));
  };
  upd(); addEventListener('wly', upd); addEventListener('scroll', upd, { passive: true }); addEventListener('load', () => { last = null; upd(); });
  addEventListener('resize', () => { last = null; upd(); }); new ResizeObserver(upd).observe(stage);
})();

/* Film completo su YouTube: il player si carica solo al clic (prima c'è una nostra immagine, nessuna richiesta a YouTube). */
document.querySelectorAll('.yt').forEach(b => {
  b.querySelector('button').addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.yt + '?autoplay=1&rel=0&playsinline=1';
    f.title = b.dataset.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    b.append(f); f.focus({ preventScroll: true });
  });
});
