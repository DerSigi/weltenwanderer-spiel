// Steuerung: Mausempfindlichkeit und Tastenliste. Bereich „Steuerung“ im Menü (src/ui/menue.js), im Spiel direkt mit F1.
// Werte liegen in localStorage `ww-steuerung`. Die Tastenliste (#help) steht in index.template.html, neue Tasten dort eintragen.
import { regler, schalter, setzeRegler } from './menue.js';

/** Aktuelle Werte: maus und zielen als Faktor (1 = Standard), umkehren = Blick hoch/runter tauschen */
export const steuerung = { maus: 1, zielen: 1, umkehren: false };
const zahl = (v) => (Number.isFinite(v) ? Math.max(0.1, Math.min(3, v)) : 1);
try { const s = JSON.parse(localStorage.getItem('ww-steuerung') || '{}'); Object.assign(steuerung, { maus: zahl(s.maus), zielen: zahl(s.zielen), umkehren: !!s.umkehren }); } catch (e) {}

export function createSteuerung({ menue }) {
  const el = document.createElement('section'); el.id = 'steuerungSet';
  el.innerHTML = `<h2>Steuerung</h2>${regler('maus', 'Mausempfindlichkeit', '', 0.1, 3, 0.05)}${regler('zielen', 'Beim Zielen', 'Zusätzlich zur Vergrößerung des Visiers', 0.1, 3, 0.05)}${schalter('umkehren', 'Mausachse umkehren', 'Maus nach vorn blickt nach unten')}`;
  el.appendChild(document.getElementById('help'));
  const setze = (k) => setzeRegler(el, k, steuerung[k], steuerung[k].toFixed(2).replace('.', ','));
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (k) { steuerung[k] = zahl(+e.target.value); setze(k); } else if (e.target.dataset.c) steuerung.umkehren = e.target.checked;
    try { localStorage.setItem('ww-steuerung', JSON.stringify(steuerung)); } catch (err) {}
  });
  return menue.bereich({ id: 'steuerung', name: 'Steuerung', taste: 'F1', el, auf() { setze('maus'); setze('zielen'); el.querySelector('[data-c]').checked = steuerung.umkehren; } });
}
