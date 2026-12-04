// Eseguito nel <head>: sito solo in inglese; tema chiaro/scuro scelto dal visitatore (ricordato nel browser).
(function () {
  var d = document.documentElement;
  d.lang = 'en';
  d.dataset.lang = 'en';
  var th = null;
  try { th = localStorage.getItem('theme'); } catch (e) {}
  if (th === 'dark' || th === 'day') d.dataset.theme = th;
})();
