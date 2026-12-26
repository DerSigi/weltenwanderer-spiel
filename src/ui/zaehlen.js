// Zahlen zählen von 0 (oder data-von) auf ihren Wert hoch: zaehlHoch(el.querySelectorAll('[data-zahl]')). data-vor steht vor der Zahl, zum Beispiel „+“.
const ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export function zaehlHoch(liste, { dauer = 900, abstand = 90, ab = 0 } = {}) {
  [...liste].forEach((el, i) => {
    const ziel = +el.dataset.zahl, von = +el.dataset.von || 0, vor = el.dataset.vor || '', setze = (n) => { el.textContent = vor + Math.round(n).toLocaleString('de-DE'); };
    if (ruhig() || document.hidden || ziel === von) { setze(ziel); return; }
    setze(von); const start = performance.now() + ab + i * abstand; let letzter = 0;
    const lauf = (t) => {
      if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (t - start) / dauer)); setze(von + (ziel - von) * (1 - (1 - k) ** 3));
      if (k > 0 && k < 1 && t - letzter > 70) { letzter = t; dispatchEvent(new CustomEvent('ww-klang', { detail: { was: 'zaehlen', anteil: k } })); }
      if (k < 1) requestAnimationFrame(lauf); else if (ziel > von) { el.classList.add('voll'); }
    };
    requestAnimationFrame(lauf); setTimeout(() => { if (el.isConnected) setze(ziel); }, ab + i * abstand + dauer + 1500); // falls das Bild steht
  });
}
