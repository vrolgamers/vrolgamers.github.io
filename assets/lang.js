// Eseguito nel <head>: sito solo in inglese, tema chiaro.
(function () {
  // Cloudflare toglie ".html" dagli indirizzi: lo rimetto, perché gli script riconoscono la pagina da lì (Work, Atelier, transizioni)
  try { if (!/\.html$|\/$/.test(location.pathname)) history.replaceState(history.state, '', location.pathname + '.html' + location.search + location.hash); } catch (e) {}
  var d = document.documentElement;
  d.lang = 'en';
  d.dataset.lang = 'en';
  // arrivo con la transizione del menu (fx.js): i contenuti entrano piano
  // arrivo da una pagina accanto nella barra: i contenuti entrano dal lato da cui si arriva
  // pagina Work: gli elementi entrano sempre con la loro transizione (style5.css, html.w-in), da qualunque pagina si arrivi
  var isWork = /\/work\.html$/.test(location.pathname);
  if (isWork) {
    try { sessionStorage.removeItem('slidein'); sessionStorage.removeItem('hdslide'); } catch (e) {}
    d.classList.add('w-in'); setTimeout(function () { d.classList.remove('w-in', 'w-from-home'); }, matchMedia('(hover: none) and (max-width: 900px)').matches ? 3600 : 2400);
    try { if (sessionStorage.getItem('wpre-t') !== null) d.classList.add('w-from-home'); } catch (e) {}   // arrivo dalla home con l'anteprima già al suo posto
  }
  try { var sd = sessionStorage.getItem('slidein'); if (sd) { sessionStorage.removeItem('slidein'); d.style.setProperty('--sd', sd); d.classList.add('arrive-x'); setTimeout(function () { d.classList.remove('arrive-x'); }, 1200); } } catch (e) {}
  try { if (sessionStorage.getItem('hdslide')) { sessionStorage.removeItem('hdslide'); d.classList.add('arrive'); setTimeout(function () { d.classList.remove('arrive'); }, 1600); } } catch (e) {}
  // prima apertura del sito (una volta per visita): in home le voci del menu compaiono una alla volta (fx.js); se lo script non parte, dopo 6 s si vedono comunque
  try {
    var primo = !sessionStorage.getItem('visto'); sessionStorage.setItem('visto', '1');
    if (primo && /\/(index\.html)?$/.test(location.pathname) && !matchMedia('(prefers-reduced-motion: reduce)').matches) { d.classList.add('intro'); setTimeout(function () { d.classList.add('intro-ok'); }, 6000); }
  } catch (e) {}
  // Home: registro degli ascoltatori globali. Quando si apre Work senza cambiare pagina (home.js), quelli della home vanno tolti prima di caricare gli script di Work
  if (/\/(index\.html)?$/.test(location.pathname)) {
    var reg = [], bersagli = [window, document, d];
    bersagli.forEach(function (o) { var f = o.addEventListener; o.addEventListener = function (t, h, c) { reg.push([o, t, h, c]); return f.call(o, t, h, c); }; });
    window.__svuota = function () { bersagli.forEach(function (o) { delete o.addEventListener; }); reg.forEach(function (r) { r[0].removeEventListener(r[1], r[2], r[3]); }); reg = []; };
  }
})();
