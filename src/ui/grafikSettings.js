// Grafik-Einstellungen: Qualitätsstufe wählen (Auto, Niedrig, Mittel, Hoch, Ultra) und aktuelle Bildrate sehen.
// Bereich „Grafik“ im Menü (src/ui/menue.js), im Spiel direkt mit F4.
// Die Wahl speichert grafik.setStufe() selbst (localStorage `ww-grafik`).
import { STUFEN } from '../render/grafik.js';
import { schalter } from './menue.js';

const TEXT = {
  auto: 'Beginnt mit „Hoch“ und geht eine Stufe herunter, sobald die Bildrate dauerhaft unter 45 fällt.',
  niedrig: 'Geringere Auflösung, wenig Gras, einfache Schatten, keine Spiegelungen. Für ältere Rechner.',
  mittel: 'Volle Auflösung mit Spiegelungen, Umgebungsschatten und mittlerer Grasdichte.',
  hoch: 'Feinere Schatten und Spiegelungen, dichtes Gras, Bewegungsunschärfe. Empfohlen für aktuelle Rechner.',
  ultra: 'Höhere Auflösung als der Bildschirm, größte Schattenweite, dichtestes Gras. Braucht eine starke Grafikkarte.',
};

/** grafik = Rückgabe von createGrafik ({ wahl, stufe, setStufe(w) }), menue = Rückgabe von createMenue, fps = Rückgabe von createFps, killcam = { isOn(), setze(an) }. */
export function createGrafikSettings({ grafik, menue, fps, killcam }) {
  const el = document.createElement('section'); el.id = 'grafikSet';
  const namen = { auto: 'Auto', ...Object.fromEntries(Object.entries(STUFEN).map(([k, s]) => [k, s.name])) };
  el.innerHTML = `<h2>Grafik</h2>
    <div class="me-stufen" role="radiogroup" aria-label="Qualität">${Object.entries(namen).map(([k, n]) => `<button type="button" role="radio" data-w="${k}">${n}</button>`).join('')}</div>
    <p class="me-text"></p><div class="zahlen"><div><b data-v="stufe"></b><small>aktive Stufe</small></div><div><b data-v="fps">–</b><small>Bilder pro Sekunde</small></div></div>
    ${schalter('fps', 'Bildrate anzeigen', 'Kleine Zahl oben links, in der Lobby und im Spiel.')}
    ${schalter('killcam', 'Killcam', 'Zeigt nach dem Tod kurz, wie dich der Gegner erwischt hat.')}`;
  const wert = (k) => el.querySelector(`[data-v=${k}]`);
  let bilder = 0, seit = 0, lauf = 0;

  function fill() {
    for (const b of el.querySelectorAll('[data-w]')) b.setAttribute('aria-checked', String(b.dataset.w === grafik.wahl));
    el.querySelector('[data-c=fps]').checked = fps.isOn(); el.querySelector('[data-c=killcam]').checked = killcam.isOn();
    el.querySelector('p').textContent = TEXT[grafik.wahl] || ''; wert('stufe').textContent = namen[grafik.stufe] || grafik.stufe;
  }
  el.addEventListener('input', (e) => { if (e.target.dataset.c === 'fps') fps.setze(e.target.checked); if (e.target.dataset.c === 'killcam') killcam.setze(e.target.checked); });
  function messen(t) {
    if (el.hidden) { lauf = 0; return; }
    lauf = requestAnimationFrame(messen); if (!seit) { seit = t; return; } bilder++;
    if (t - seit >= 500) { wert('fps').textContent = Math.round(bilder * 1000 / (t - seit)); bilder = 0; seit = t; wert('stufe').textContent = namen[grafik.stufe] || grafik.stufe; }
  }
  el.addEventListener('click', (e) => { const w = e.target.closest('[data-w]')?.dataset.w; if (w) { grafik.setStufe(w); fill(); bilder = 0; seit = 0; } });
  return menue.bereich({ id: 'grafik', name: 'Grafik', taste: 'F4', el, auf() { fill(); bilder = 0; seit = 0; if (!lauf) lauf = requestAnimationFrame(messen); } });
}
