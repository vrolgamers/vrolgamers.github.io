const root = document.documentElement;
const dataEl = document.getElementById('media-data');
const media = dataEl ? JSON.parse(dataEl.textContent) : null;

// Lingua
const buttons = document.querySelectorAll('[data-set-lang]');
function setLang(lang) {
  root.lang = root.dataset.lang = lang;
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
  try { localStorage.setItem('lang', lang); } catch (e) {}
}
buttons.forEach(b => b.addEventListener('click', () => setLang(b.dataset.setLang)));
setLang(root.dataset.lang);

document.querySelector('[data-top]')?.addEventListener('click', () => scrollTo({ top: 0 }));

// Video di apertura e testata trasparente sopra di esso
const hero = document.getElementById('hero');
if (hero) {
  const header = document.querySelector('.top');
  const over = () => header.classList.toggle('over', scrollY < hero.parentElement.offsetHeight - header.offsetHeight);
  addEventListener('scroll', over, { passive: true });
  addEventListener('resize', over);
  over();

  const portrait = matchMedia('(max-aspect-ratio: 4/5)');
  const toggle = document.getElementById('hero-toggle');
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = () => {
    toggle.innerHTML = paused
      ? '<span lang="en">Play</span><span lang="it">Avvia</span>'
      : '<span lang="en">Pause</span><span lang="it">Pausa</span>';
  };
  const play = () => hero.play().catch(e => {
    if (e.name === 'NotAllowedError') { paused = true; label(); }
  });
  const load = () => {
    const kind = portrait.matches ? 'Tall' : 'Wide';
    hero.poster = hero.dataset['poster' + kind];
    hero.src = hero.dataset[kind.toLowerCase()];
    if (!paused) play();
  };
  portrait.addEventListener('change', load);
  toggle.addEventListener('click', () => {
    paused = !paused;
    if (paused) hero.pause(); else play();
    label();
  });
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) hero.pause(); else if (!paused) play();
  }).observe(hero);
  label();
  load();
}

// Anteprime: solo con mouse/penna o focus da tastiera
const float = document.querySelector('.float');
function startPreview(el) {
  const client = el.closest('.client');
  const box = client || float;
  if (!box) return;
  const video = box.querySelector('video');
  if (video.getAttribute('src') !== el.dataset.preview) {
    video.poster = el.dataset.poster;
    video.src = el.dataset.preview;
  }
  if (client) client.classList.add('peeking');
  else {
    const r = el.getBoundingClientRect();
    float.style.top = r.top + r.height / 2 + 'px';
    float.classList.add('on');
  }
  video.play().catch(() => {});
}
function stopPreview(el) {
  const client = el.closest('.client');
  const box = client || float;
  if (!box) return;
  if (client) client.classList.remove('peeking'); else float.classList.remove('on');
  box.querySelector('video').pause();
}
document.querySelectorAll('[data-preview]').forEach(el => {
  el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') startPreview(el); });
  el.addEventListener('pointerleave', () => stopPreview(el));
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) startPreview(el); });
  el.addEventListener('blur', () => stopPreview(el));
});

// Tendine dei clienti: una aperta alla volta
const clients = [...document.querySelectorAll('.client')];
function setOpen(target, open) {
  clients.forEach(c => {
    const on = c === target && open;
    c.classList.toggle('open', on);
    c.querySelector('h3 button').setAttribute('aria-expanded', String(on));
    c.querySelector('.drawer').inert = !on;
  });
}
clients.forEach(c => c.querySelector('h3 button').addEventListener('click', () => {
  const open = !c.classList.contains('open');
  // se si chiude una tendina più in alto, il nome cliccato resta dov'era
  const before = c.getBoundingClientRect().top;
  clients.forEach(o => { if (o !== c) o.querySelector('.drawer').style.transition = 'none'; });
  setOpen(c, open);
  scrollBy({ top: c.getBoundingClientRect().top - before, behavior: 'instant' });
  requestAnimationFrame(() => clients.forEach(o => { o.querySelector('.drawer').style.transition = ''; }));
}));
const fromHash = () => {
  const c = clients.find(x => '#' + x.id === location.hash);
  if (c) { setOpen(c, true); c.scrollIntoView(); scrollBy({ top: -60, behavior: 'instant' }); }
};
addEventListener('hashchange', fromHash);
fromHash();

// I video delle pagine progetto partono da soli (gestito in feed.js)

// Visore: video e immagini di un progetto
let viewer, list = [], index = 0, title = '';
function buildViewer() {
  viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.innerHTML =
    '<button type="button" class="close">Esc ✕</button><div class="stage"></div><div class="bar">' +
    '<button type="button" class="prev" aria-label="Previous">←</button>' +
    '<span class="count" aria-live="polite"></span>' +
    '<button type="button" class="nextitem" aria-label="Next">→</button></div>';
  document.body.append(viewer);
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.prev').addEventListener('click', () => show(index - 1));
  viewer.querySelector('.nextitem').addEventListener('click', () => show(index + 1));
  viewer.addEventListener('close', () => {
    if (!viewer.open) viewer.querySelector('.stage').replaceChildren();
  });
  viewer.addEventListener('keydown', e => {
    if (e.target.tagName === 'VIDEO') return;
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
}
function show(n) {
  index = (n + list.length) % list.length;
  const item = list[index];
  const isVideo = item.src.endsWith('.mp4');
  const el = document.createElement(isVideo ? 'video' : 'img');
  if (isVideo) {
    el.controls = el.autoplay = el.playsInline = true;
    if (item.poster) el.poster = media.base + item.poster;
  } else {
    el.alt = `${title} — ${index + 1}`;
  }
  el.src = media.base + item.src;
  viewer.querySelector('.stage').replaceChildren(el);
  viewer.querySelector('.count').textContent =
    `${title} (${index + 1}/${list.length})` + (isVideo ? ` ${item.fmt}` : '');
}
document.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const [slug, kind, n] = el.dataset.open.split(':');
  list = media.projects[slug][kind];
  title = media.projects[slug].title;
  if (!viewer) buildViewer();
  stopPreview(el);
  document.querySelectorAll('video').forEach(v => v.pause());
  hero?.pause();
  show(Number(n));
  viewer.showModal();
}));

// Scorciatoie: 1–5 apre un cliente, Esc chiude / torna all'elenco
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || viewer?.open) return;
  const c = clients[Number(e.key) - 1];
  if (c) {
    setOpen(c, !c.classList.contains('open'));
    c.querySelector('h3 button').focus();
  }
  if (e.key === 'Escape') {
    if (clients.length) setOpen(null, false);
    else if (!document.fullscreenElement) document.querySelector('[data-back]')?.click();
  }
});


/* Precaricamento a pagina ferma (non su telefono, connessione lenta o risparmio dati):
   pagine principali, video del montaggio, miniature leggere di Atelier. Le anteprime dei singoli lavori no: restano all'hover. */
(function () {
  const c = navigator.connection || {};
  if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || innerWidth < 800 || matchMedia('(pointer: coarse)').matches) return;
  const run = () => {
    const here = location.pathname.split('/').pop() || 'index.html', jobs = [];
    ['work.html', 'personal.html', 'contact.html', 'index.html'].forEach(p => { if (p !== here) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = p; l.as = 'document'; document.head.appendChild(l); } });
    const v = document.querySelector('video[data-src*="work_montage"], video[src*="work_montage"]');
    const vu = v && (v.getAttribute('data-src') || v.getAttribute('src'));
    if (vu && here !== 'work.html') jobs.push(() => fetch(vu).then(r => r.blob()));       // il montaggio resta in cache per la transizione Home → Work
    if (here !== 'personal.html') jobs.push(() => fetch('personal.html').then(r => r.text()).then(t => {
      const u = [...t.matchAll(/<img src="(sft\/[^"]+)"/g)].map(m => m[1]);
      return u.reduce((p, s) => p.then(() => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = s; })), Promise.resolve());
    }));
    jobs.reduce((p, j) => p.then(() => j().catch(() => {})), Promise.resolve());
  };
  const go = () => (window.requestIdleCallback || (f => setTimeout(f, 1500)))(run, { timeout: 4000 });
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
})();
