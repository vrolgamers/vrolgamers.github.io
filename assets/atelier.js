/* Atelier: mosaico ordinato. I lavori (dal più recente) vanno uno alla volta nella colonna più corta,
   così l'ordine si legge da sinistra a destra come un feed. Il numero di colonne segue la larghezza dello schermo.
   Passandoci sopra: bordo blu, didascalia blu dal basso, i video partono. */
(() => {
  const box = document.querySelector('[data-ig]');
  if (!box) return;
  const tiles = [...box.querySelectorAll('.ig-t')];
  const cols = () => innerWidth < 480 ? 2 : innerWidth < 760 ? 3 : innerWidth < 1000 ? 4 : innerWidth < 1600 ? 5 : 6;
  let n = 0;
  const lay = () => {
    const k = cols(); if (k === n) return; n = k;
    const cs = [...Array(k)].map(() => { const c = document.createElement('div'); c.className = 'igc'; return c; });
    const h = new Array(k).fill(0);
    tiles.forEach((t, i) => {
      let j = 0; for (let q = 1; q < k; q++) if (h[q] < h[j] - .02) j = q;     // colonna più corta (a parità, quella più a sinistra)
      h[j] += 1 / (parseFloat(t.style.getPropertyValue('--r')) || 1);
      t.style.setProperty('--d', `${Math.min(i, 24) * 0.035}s`);
      cs[j].append(t);
    });
    box.classList.remove('nojs');
    box.replaceChildren(...cs);
  };
  lay();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(lay, 150); });

  tiles.forEach(t => {
    const v = t.querySelector('video'); if (!v) return;
    const on = () => v.play().catch(() => {}), off = () => v.pause();
    t.addEventListener('mouseenter', on); t.addEventListener('focus', on);
    t.addEventListener('mouseleave', off); t.addEventListener('blur', off);
  });
})();
