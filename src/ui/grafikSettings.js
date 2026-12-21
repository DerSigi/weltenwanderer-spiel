// Grafik-Einstellungen: Qualitätsstufe wählen (Auto, Niedrig, Mittel, Hoch, Ultra) und aktuelle Bildrate sehen.
// Fenster wird per Knopf in der Lobby-Leiste (Bildschirm) oder im Spiel mit F4 geöffnet.
// Die Wahl speichert grafik.setStufe() selbst (localStorage `ww-grafik`). Aussehen: .einst in index.template.html.
import { STUFEN } from '../render/grafik.js';

const TEXT = {
  auto: 'Beginnt mit „Hoch“ und geht eine Stufe herunter, sobald die Bildrate dauerhaft unter 45 fällt.',
  niedrig: 'Geringere Auflösung, wenig Gras, einfache Schatten, keine Spiegelungen. Für ältere Rechner.',
  mittel: 'Volle Auflösung mit Spiegelungen, Umgebungsschatten und mittlerer Grasdichte.',
  hoch: 'Feinere Schatten und Spiegelungen, dichtes Gras, Bewegungsunschärfe. Empfohlen für aktuelle Macs.',
  ultra: 'Höhere Auflösung als der Bildschirm, größte Schattenweite, dichtestes Gras. Braucht eine starke Grafikkarte.',
};
const ICON = '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3.5" width="18" height="12" rx="1"/><path d="M7.5 19h7M11 15.5V19"/></svg>';

/** grafik = Rückgabe von createGrafik ({ wahl, stufe, setStufe(w) }). */
export function createGrafikSettings({ grafik }) {
  const el = document.createElement('div'); el.id = 'grafikSet'; el.className = 'einst'; el.hidden = true;
  const namen = { auto: 'Auto', ...Object.fromEntries(Object.entries(STUFEN).map(([k, s]) => [k, s.name])) };
  el.innerHTML = `<div class="box" role="dialog" aria-label="Grafik-Einstellungen"><h2>Grafik</h2>
    <div class="wahl" role="radiogroup" aria-label="Qualität">${Object.entries(namen).map(([k, n]) => `<button type="button" role="radio" data-w="${k}">${n}</button>`).join('')}</div>
    <p></p><div class="werte"><span>Aktive Stufe <b data-v="stufe"></b></span><span>Bildrate <b data-v="fps">–</b></span></div>
    <div class="foot"><button type="button" data-a="close">Fertig</button></div></div>`;
  document.body.appendChild(el);
  const wert = (k) => el.querySelector(`[data-v=${k}]`);
  let bilder = 0, seit = 0, lauf = 0;

  function fill() {
    for (const b of el.querySelectorAll('[data-w]')) b.setAttribute('aria-checked', String(b.dataset.w === grafik.wahl));
    el.querySelector('p').textContent = TEXT[grafik.wahl] || ''; wert('stufe').textContent = namen[grafik.stufe] || grafik.stufe;
  }
  function messen(t) {
    if (el.hidden) { lauf = 0; return; }
    lauf = requestAnimationFrame(messen); if (!seit) { seit = t; return; } bilder++;
    if (t - seit >= 500) { wert('fps').textContent = `${Math.round(bilder * 1000 / (t - seit))} pro Sekunde`; bilder = 0; seit = t; wert('stufe').textContent = namen[grafik.stufe] || grafik.stufe; }
  }
  el.addEventListener('click', (e) => {
    const w = e.target.closest('[data-w]')?.dataset.w;
    if (w) { grafik.setStufe(w); fill(); bilder = 0; seit = 0; }
    if (e.target === el || e.target.closest('[data-a=close]')) close();
  });
  el.addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'F4') { e.preventDefault(); e.stopPropagation(); close(); } });
  function open() {
    fill(); el.hidden = false; if (document.pointerLockElement) document.exitPointerLock(); el.querySelector('[aria-checked=true]')?.focus();
    bilder = 0; seit = 0; if (!lauf) lauf = requestAnimationFrame(messen);
  }
  function close() { el.hidden = true; document.activeElement?.blur(); }

  // Knopf in der Lobby-Leiste (vor der Stufenanzeige, neben Ton)
  const top = document.querySelector('#intro .lb-top');
  if (top) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'grafikBtn'; b.className = 'lb-icon'; b.title = 'Grafik-Einstellungen (F4)'; b.setAttribute('aria-label', b.title); b.innerHTML = ICON;
    b.addEventListener('click', open); top.insertBefore(b, document.getElementById('lbLevel'));
  }
  return { open, close, toggle: () => (el.hidden ? open() : close()), isOpen: () => !el.hidden };
}
