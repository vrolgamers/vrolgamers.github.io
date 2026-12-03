// Eseguito nel <head>: imposta la lingua prima di disegnare la pagina.
(function () {
  var q = new URLSearchParams(location.search).get('lang');
  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  var lang = (q || saved) === 'it' ? 'it' : 'en';
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  if (q) { try { localStorage.setItem('lang', lang); } catch (e) {} }
})();
