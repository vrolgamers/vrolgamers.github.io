// Eseguito nel <head>: sito solo in inglese; tema chiaro/scuro scelto dal visitatore (ricordato nel browser).
(function () {
  var d = document.documentElement;
  d.lang = 'en';
  d.dataset.lang = 'en';
  var th = null;
  try { th = localStorage.getItem('theme'); } catch (e) {}
  if (th === 'dark' || th === 'day') d.dataset.theme = th;
  // arrivo con la transizione del menu (fx.js): i contenuti entrano piano
  // arrivo da una pagina accanto nella barra: i contenuti entrano dal lato da cui si arriva
  // pagina Work: gli elementi entrano sempre con la loro transizione (style5.css, html.w-in), da qualunque pagina si arrivi
  var isWork = /\/work\.html$/.test(location.pathname);
  if (isWork) {
    try { sessionStorage.removeItem('slidein'); sessionStorage.removeItem('hdslide'); } catch (e) {}
    d.classList.add('w-in'); setTimeout(function () { d.classList.remove('w-in', 'w-from-home'); }, 2400);
    try { if (sessionStorage.getItem('wpre-t') !== null) d.classList.add('w-from-home'); } catch (e) {}   // arrivo dalla home con l'anteprima già al suo posto
  }
  try { var sd = sessionStorage.getItem('slidein'); if (sd) { sessionStorage.removeItem('slidein'); d.style.setProperty('--sd', sd); d.classList.add('arrive-x'); setTimeout(function () { d.classList.remove('arrive-x'); }, 1200); } } catch (e) {}
  try { if (sessionStorage.getItem('hdslide')) { sessionStorage.removeItem('hdslide'); d.classList.add('arrive'); setTimeout(function () { d.classList.remove('arrive'); }, 1600); } } catch (e) {}
})();
