/* Work: passando su un progetto si apre un'immagine del lavoro sotto la lista (croppato, dall'alto verso il basso).
   Fra la lista e l'anteprima c'è una riga di simboli, cugina della stella della home: segue il mouse in orizzontale,
   ha raggi a sinistra e a destra di lunghezza organica (nuovo "seed" ogni secondo), una piccola esplosione quando
   si passa a un nuovo progetto, i caratteri che cambiano a ritmo fisso (~9,5 al secondo) e sfuma quando si esce. */
/* Tendine: cliccando su un progetto si apre sotto la riga tutto il suo contenuto (testo, scheda, video, still).
   Una aperta alla volta; l'indirizzo prende #slug, così i link della home (work.html#slug) aprono quella giusta. */
(() => {
  const items = [...document.querySelectorAll('.table li.wp')];
  if (!items.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.7, 0, .2, 1)';                       // parte piano, scorre, si posa piano
  // apre / chiude una tendina animando l'altezza vera del contenuto (niente scatti con le tendine molto lunghe)
  const slide = (li, on, instant) => {
    const d = li.querySelector('.wd'), inn = d.firstElementChild;
    d._a?.cancel(); inn._a?.cancel();
    const from = d.getBoundingClientRect().height, to = on ? inn.scrollHeight : 0;
    const end = () => { d.style.height = on ? 'auto' : '0px'; };
    if (instant || reduce || Math.abs(to - from) < 2) { end(); return; }
    const ms = on ? Math.min(1100, 520 + to * .12) : Math.min(750, 380 + from * .08);
    d.style.height = to + 'px';
    d._a = d.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: ms, easing: EASE });
    d._a.onfinish = () => { d._a = null; end(); };
    inn._a = inn.animate(on ? [{ opacity: 0, transform: 'translateY(-28px)' }, { opacity: 1, transform: 'none' }]
                            : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-16px)' }],
                         { duration: on ? ms * 1.1 : ms * .7, delay: on ? ms * .12 : 0, easing: on ? 'cubic-bezier(.2, .8, .2, 1)' : EASE, fill: 'backwards' });
  };
  const set = (o, on, instant) => {
    if (o.classList.contains('open') === on) return;
    const d = o.querySelector('.wd');
    o.classList.toggle('open', on);
    o.querySelector(':scope > a').setAttribute('aria-expanded', String(on));
    d.inert = !on;
    if (on) d.querySelectorAll('[data-rv]').forEach(e => e.classList.add('in'));
    else d.querySelectorAll('video').forEach(v => { if (!v.paused) { v._autoPause = true; v.pause(); } });   // pausa del sito, non di chi guarda
    if (!on) d.querySelectorAll('.yt iframe').forEach(f => f.remove());   // film YouTube: chiudendo la tendina si ferma e torna la copertina
    slide(o, on, instant);
  };
  /* Montaggio in alto: aprendo un progetto si chiude a tendina e sotto il menu resta "Selected work" con la lista e il progetto aperto;
     richiudendo il progetto si riapre e la pagina torna dov'era. Altezza del montaggio e posizione della riga vanno insieme, fotogramma per fotogramma. */
  const stage = document.querySelector('.wstage'), mont = stage && stage.querySelector('.wmont');
  const hdh = () => { const h = document.querySelector('.hd'); return h ? h.getBoundingClientRect().bottom : 42; };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const head = document.querySelector('.work-head h1');
  // dove si ferma la riga aperta: con "Selected work" subito sotto il menu; se così finirebbe troppo in basso (telefono: righe alte) va lei sotto il menu
  const goal = li => { const m = hdh(), y = head ? m + 16 + li.getBoundingClientRect().top - head.getBoundingClientRect().top : m; return y > innerHeight * .75 ? m : y; };
  // con il montaggio chiuso sopra "Selected work" resta il posto per il menu, altrimenti il titolo ci finirebbe sotto
  const hs = head && head.closest('.work-head'); let gap = 0;
  const setGap = g => { gap = g; if (hs) { if (g) hs.style.marginTop = g + 'px'; else hs.style.removeProperty('margin-top'); } };
  let run = 0, free = false, backY = 0;                             // free: chi guarda sta già scorrendo, la pagina non si muove più da sola
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(k => addEventListener(k, () => { free = true; }, { passive: true, capture: true }));
  const stageH = () => stage.classList.contains('shut') || stage.style.height ? stage.scrollHeight : stage.offsetHeight;
  const setH = h => { if (h === null) { stage.style.removeProperty('height'); stage.style.removeProperty('overflow'); }
    else { stage.style.setProperty('height', h + 'px', 'important'); stage.style.overflow = 'hidden'; } };
  const move = (li, to, shut, ms, before) => {                       // porta la riga a "to" px dall'alto mentre il montaggio si apre o si chiude
    const my = ++run, full = stage ? stageH() : 0, h0 = stage ? stage.getBoundingClientRect().height : 0, h1 = shut ? 0 : full, g0 = gap, g1 = shut ? hdh() : 0;
    free = false; document.documentElement.style.overflowAnchor = 'none';
    if (stage) { stage.classList.toggle('shut', shut); stage.inert = shut; if (!shut && mont && !mont._userPaused) mont.play().catch(() => {}); }
    const put = k => {
      if (stage) { setH(h0 + (h1 - h0) * k); setGap(g0 + (g1 - g0) * k); }
      if (!free) scrollBy({ top: li.getBoundingClientRect().top - (before + (to - before) * k), behavior: 'instant' });
    };
    const done = () => { put(1); if (stage && !shut) { setH(null); if (mont && !mont._userPaused) mont.play().catch(() => {}); } if (shut && mont && !mont.paused) { mont._autoPause = true; mont.pause(); } document.documentElement.style.overflowAnchor = ''; };
    if (!ms || reduce) { done(); return; }
    put(0); const t0 = performance.now();
    const f = now => { if (my !== run) return; const k = Math.max(0, Math.min(1, (now - t0) / ms)); if (k < 1) { put(ease(k)); requestAnimationFrame(f); } else done(); };
    requestAnimationFrame(f);
  };
  const toggle = (li, open, jump) => {
    const before = li.getBoundingClientRect().top, k = items.indexOf(li);
    if (open && !items.some(o => o.classList.contains('open'))) backY = scrollY;
    // una tendina aperta più in alto si chiude di colpo (e la riga cliccata resta dov'era); una più in basso si chiude scorrendo
    items.forEach((o, n) => { if (o !== li) set(o, false, n < k); });
    set(li, open, jump);
    if (open) move(li, goal(li), true, jump ? 0 : 850, before);
    if (open && jump) {                                                // arrivo da un link: finché la pagina finisce di caricarsi la riga resta al suo posto
      const fix = () => { if (!free && li.classList.contains('open')) scrollBy({ top: li.getBoundingClientRect().top - goal(li), behavior: 'instant' }); };
      document.fonts && document.fonts.ready.then(fix); addEventListener('load', fix, { once: true }); [150, 500, 1000].forEach(ms => setTimeout(fix, ms));
    }
    if (!open) {                                                       // dove starà la riga con il montaggio riaperto e la pagina all'altezza di prima
      const y = li.getBoundingClientRect().top + scrollY + (stage ? stageH() - stage.getBoundingClientRect().height : 0) - gap - backY;
      move(li, Math.max(hdh() + 20, Math.min(innerHeight - 80, y)), false, 800, before);
    }
    history.replaceState(null, '', open ? '#' + li.id : location.pathname);
  };
  items.forEach(li => {
    li.querySelector('.wd').style.height = '0px';
    li.querySelector(':scope > a').addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      toggle(li, !li.classList.contains('open'));
    });
    li.querySelector('[data-close]')?.addEventListener('click', () => toggle(li, false));
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { const li = items.find(o => o.classList.contains('open')); if (li) toggle(li, false); }
  });
  const fromHash = () => { const li = items.find(o => '#' + o.id === location.hash); if (li && !li.classList.contains('open')) toggle(li, true, true); };
  addEventListener('hashchange', fromHash);
  fromHash();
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

(() => {
  const stage = document.querySelector('.wstage'), wv = stage && stage.querySelector('.wv');
  if (!stage || !wv || !matchMedia('(hover: hover)').matches) return;
  let cur = null, token = 0;

  /* ---- anteprima ---- */
  const table = document.querySelector('.table');
  const metas = [...stage.querySelectorAll('.wm')];
  const clear = () => {
    token++; cur = null; metas.forEach(m => m.classList.remove('on'));
    stage.classList.remove('live'); wv.classList.remove('on'); wv.replaceChildren();
  };
  // all'arrivo in Work in alto c'è solo il video: l'anteprima di un progetto si apre (e si scarica) solo dopo che il mouse si muove sopra una riga,
  // non perché il puntatore è rimasto fermo lì sotto durante il caricamento o la transizione
  const t0 = performance.now(); let armed = false;
  document.querySelectorAll('.table a[data-wpv]').forEach((a, n) => {
    a.addEventListener('mouseenter', e => {
      if (!armed || stage.classList.contains('shut')) return;             // montaggio chiuso: niente anteprima
      if (cur === a) return;
      metas.forEach((m, k) => m.classList.toggle('on', k === n));     // a sinistra: titolo, cliente, anno e logo del progetto
      cur = a; const my = ++token;
      const v = new Image(); v.alt = ''; v.decoding = 'async';            // anteprima: un'immagine grande, non il video
      v.src = a.dataset.wpv;
      wv.classList.remove('on'); wv.replaceChildren(v);
      setTimeout(() => {
        if (my !== token) return;
        stage.classList.add('live');
        setTimeout(() => wv.classList.add('on'), 20);
      }, 90);
    });
  });
  table.addEventListener('mouseleave', clear);
  document.querySelectorAll('.table .wd').forEach(d => d.addEventListener('mouseenter', clear));   // dentro una tendina aperta niente anteprima
  table.addEventListener('mousemove', function arm(e) {                // primo movimento vero (dopo l'entrata della pagina): da qui le anteprime funzionano
    if (armed || performance.now() - t0 < 1200) return;
    armed = true;
    const a = e.target.closest && e.target.closest('.table a[data-wpv]');
    if (a) a.dispatchEvent(new MouseEvent('mouseenter', { clientX: e.clientX, clientY: e.clientY }));
  });
  addEventListener('scroll', () => { if (cur) { const a = cur; cur = null; a.dispatchEvent(new MouseEvent('mouseenter')); } }, { passive: true });
})();

/* Work: misure del riquadro salvate per questa finestra (la home le usa per far arrivare l'anteprima nel posto esatto);
   il montaggio parte sempre dall'inizio */
(() => {
  if (!document.body.classList.contains('is-work')) return;
  const box = document.querySelector('.wbox'), v = document.querySelector('.wmont');
  if (!box) return;
  const hh = () => { const h = document.querySelector('.hd'); if (h) document.documentElement.style.setProperty('--hdh', h.offsetHeight + 'px'); };
  hh(); addEventListener('resize', hh); addEventListener('load', hh);
  const save = () => { if (scrollY > 2) return; const r = box.getBoundingClientRect();
    try { localStorage.setItem('wbox5:' + innerWidth + 'x' + innerHeight, JSON.stringify({ x: r.left, y: r.top, w: r.width, h: r.height })); } catch (e) {} };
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
  if (v) { const z = () => { try { const d = v.duration || 0;                       // dalla home: riprende dal punto in cui era l'anteprima; altrimenti dall'inizio
      v.currentTime = from && d ? (from.t + (Date.now() - from.at) / 1000) % d : 0; } catch (e) {} if (!document.querySelector('.wstage.shut')) v.play().catch(() => {}); };
    if (v.readyState >= 1) z(); else v.addEventListener('loadedmetadata', z, { once: true });
    // telefono: se il browser blocca l'avvio automatico, riprova appena possibile e al primo tocco
    const kick = () => { if (v.paused && !v._userPaused && !document.querySelector('.wstage.shut')) v.play().catch(() => {}); };
    v.addEventListener('canplay', kick); setTimeout(kick, 500); setTimeout(kick, 1500);
    ['touchstart', 'pointerdown', 'scroll'].forEach(t => addEventListener(t, kick, { passive: true, once: true }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); }); }
})();

/* Menu sopra il video: niente fascia grigia; finché sotto c'è il video i testi hanno i colori invertiti, fuori dal video tornano normali.
   Una copia del menu in "difference" sta dietro a quello vero: la copia si vede solo fin dove arriva il video (--vb), quello vero solo oltre (--vc). */
(() => {
  const hd = document.querySelector('.hd'), stage = document.querySelector('.wstage'), box = document.querySelector('.wbox');
  if (!hd || !stage || !box || !document.body.classList.contains('is-work')) return;
  const c = hd.cloneNode(true); c.classList.add('hd-inv'); c.setAttribute('aria-hidden', 'true'); c.inert = true;
  c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); hd.after(c);
  const items = [...hd.querySelectorAll(':scope > .dd')]; let last = null;
  const upd = () => {
    const b = Math.max(0, Math.min(stage.getBoundingClientRect().bottom, box.getBoundingClientRect().bottom)), v = Math.min(b, 400);
    if (v === last) return; last = v;
    c.style.setProperty('--vb', v + 'px');
    items.forEach(d => d.style.setProperty('--vc', Math.max(0, v - d.getBoundingClientRect().top) + 'px'));
  };
  upd(); addEventListener('scroll', upd, { passive: true }); addEventListener('load', () => { last = null; upd(); });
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
