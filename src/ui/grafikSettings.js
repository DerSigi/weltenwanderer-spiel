// Grafik-Einstellungen, Bereich „Grafik“ im Menü (src/ui/menue.js), im Spiel direkt mit F4.
// Oben die Qualitätsstufe, darunter alle Werte einzeln in fünf Reitern. Die Zeilen entstehen aus src/render/grafikWerte.js, neue Werte nur dort eintragen.
// Gespeichert wird in grafik.js: `ww-grafik` (Stufe), `ww-grafik-eigen` (Stufe „Eigene“), `ww-bild` (Bildfarben, Kamera, Bildrate).
import { STUFEN, QUALITAET, PERSOENLICH, STANDARD, textZu } from '../render/grafikWerte.js';
import { regler, schalter, setzeRegler, auswahl } from './menue.js';

const TEXT = {
  auto: 'Beginnt mit „Hoch“ und geht eine Stufe herunter, sobald das Spiel dauerhaft zu langsam läuft.',
  niedrig: 'Geringere Auflösung, wenig Gras, einfache Schatten, keine Spiegelungen. Für ältere Rechner.',
  mittel: 'Volle Auflösung mit Spiegelungen, Umgebungsschatten und mittlerer Grasdichte.',
  hoch: 'Feinere Schatten und Spiegelungen, dichtes Gras. Empfohlen für aktuelle Rechner.',
  ultra: 'Höhere Auflösung als der Bildschirm, größte Schattenweite, dichtestes Gras. Braucht eine starke Grafikkarte.',
  eigene: 'Deine eigene Mischung. Sie bleibt gespeichert, auch wenn du zwischendurch eine andere Stufe wählst.',
};
const REITER = { leistung: 'Leistung', licht: 'Licht und Schatten', welt: 'Welt', bild: 'Bild', kamera: 'Kamera' };
const NAMEN = { auto: 'Auto', ...Object.fromEntries(Object.entries(STUFEN).map(([k, s]) => [k, s.name])), eigene: 'Eigene' };

const istSchalter = (w) => Array.isArray(w) && w.length === 2 && !w[0][0] && w[1][0] === 1;
const zeile = ([k, name, hinweis, w]) => (istSchalter(w) ? schalter(k, name, hinweis) : Array.isArray(w) ? auswahl(k, name, hinweis, w) : regler(k, name, hinweis, w.min, w.max, w.step));

/** grafik = Rückgabe von createGrafik, menue = Rückgabe von createMenue, fps = Rückgabe von createFps, bilder() = Zähler der gezeichneten Bilder,
 *  inLobby() → true, solange die Lobby das Spiel verdeckt, killcam = { isOn(), setze(an) }. */
export function createGrafikSettings({ grafik, menue, fps, bilder, inLobby, killcam }) {
  const el = document.createElement('section'); el.id = 'grafikSet';
  const vollbild = !!document.documentElement.requestFullscreen && !/Electron/.test(navigator.userAgent); // die Desktop-App hat dafür F11 und merkt es sich
  const quali = new Set(Object.values(QUALITAET).flat().map(([k]) => k)), werte = new Map([...Object.values(QUALITAET), ...Object.values(PERSOENLICH)].flat().map((e) => [e[0], e[3]]));
  const inhalt = (r) => (QUALITAET[r] || []).map(zeile).join('') + (r === 'leistung' ? '<h3>Bildrate und Anzeige</h3>' : '') + (PERSOENLICH[r] || []).map(zeile).join('')
    + (r === 'leistung' ? schalter('fps', 'Bildrate anzeigen', 'Kleine Zahl oben links, in der Lobby und im Spiel.') + (vollbild ? schalter('vollbild', 'Vollbild', 'Esc beendet es wieder.') : '') + schalter('killcam', 'Killcam', 'Zeigt nach dem Tod kurz, wie dich der Gegner erwischt hat.') : '')
    + (PERSOENLICH[r] && !QUALITAET[r] ? '<p><button type="button" class="knopf" data-standard>Standard wiederherstellen</button></p>' : '');
  el.innerHTML = `<h2>Grafik</h2>
    <div class="me-stufen" role="radiogroup" aria-label="Qualität">${Object.entries(NAMEN).map(([k, n]) => `<button type="button" role="radio" data-w="${k}">${n}</button>`).join('')}</div>
    <p class="me-text"></p><div class="zahlen"><div><b data-v="stufe"></b><small>aktive Stufe</small></div><div><b data-v="fps">–</b><small>Bilder pro Sekunde</small></div><div><b data-v="punkte">–</b><small>Bildpunkte</small></div></div>
    <div class="me-reiter" role="tablist" aria-label="Einstellungen">${Object.entries(REITER).map(([k, n]) => `<button type="button" role="tab" id="gr-t-${k}" aria-controls="gr-${k}" data-r="${k}">${n}</button>`).join('')}<button type="button" class="durchblick" aria-pressed="false">Spiel zeigen</button></div>
    <p class="me-text me-lobbyhinweis">Bildfarben und Kamera wirken in der Runde und am Übungsplatz, nicht im Bild der Lobby.</p>
    ${Object.keys(REITER).map((k) => `<div role="tabpanel" id="gr-${k}" aria-labelledby="gr-t-${k}" data-p="${k}">${inhalt(k)}</div>`).join('')}`;
  for (const o of el.querySelectorAll('[data-k=msaa] option')) if (+o.value > grafik.msaaMax) o.remove(); // kann diese Grafikkarte nicht
  const wert = (k) => el.querySelector(`[data-v=${k}]`), durchblick = el.querySelector('.durchblick'), grund = () => document.getElementById('menue');
  let start = 0, seit = 0, lauf = 0, reiter = 'leistung', uhr = 0;

  const holen = (k) => (quali.has(k) ? k === 'msaa' ? Math.min(grafik.qualitaet.msaa, grafik.msaaMax) : grafik.qualitaet[k] : grafik.bildwerte[k]);
  function setzeFeld(k, v = holen(k)) {
    const w = werte.get(k), f = el.querySelector(`[data-k=${k}],[data-c=${k}]`);
    if (f.type === 'checkbox') f.checked = !!v; else if (f.type === 'range') setzeRegler(el, k, v, textZu(k, v)); else f.value = String(Array.isArray(w) ? w.reduce((a, [x]) => (Math.abs(x - v) < Math.abs(a - v) ? x : a), w[0][0]) : v);
  }
  function zahlen() { wert('stufe').textContent = NAMEN[grafik.stufe] || grafik.stufe; const [b, h] = grafik.aufloesung; wert('punkte').textContent = b ? `${b} × ${h}` : '–'; }
  function fill() {
    for (const b of el.querySelectorAll('[data-w]')) b.setAttribute('aria-checked', String(b.dataset.w === grafik.wahl));
    for (const b of el.querySelectorAll('[data-r]')) { b.setAttribute('aria-selected', String(b.dataset.r === reiter)); b.tabIndex = b.dataset.r === reiter ? 0 : -1; }
    for (const p of el.querySelectorAll('[data-p]')) p.hidden = p.dataset.p !== reiter;
    for (const k of werte.keys()) setzeFeld(k);
    el.querySelector('[data-c=fps]').checked = fps.isOn(); el.querySelector('[data-c=killcam]').checked = killcam.isOn(); if (vollbild) el.querySelector('[data-c=vollbild]').checked = !!document.fullscreenElement;
    el.querySelector('.me-text').textContent = TEXT[grafik.wahl] || ''; zahlen();
    durchblick.hidden = inLobby(); el.querySelector('.me-lobbyhinweis').hidden = !inLobby() || QUALITAET[reiter] !== undefined;
  }
  /** Menü durchsichtig: Das Spiel dahinter zeigt, was der Regler bewirkt. */
  const zeigeSpiel = (an) => grund().classList.toggle('durchblick', an && !inLobby());
  const fest = () => durchblick.getAttribute('aria-pressed') === 'true';
  function setze(k, v) { if (quali.has(k)) { grafik.setWert(k, v); fill(); neuZaehlen(); } else { grafik.setBild(k, v); setzeFeld(k); } }
  const neuZaehlen = () => { seit = 0; };

  el.addEventListener('input', (e) => {
    const { k, c } = e.target.dataset;
    if (c === 'fps') fps.setze(e.target.checked); else if (c === 'killcam') killcam.setze(e.target.checked);
    else if (c === 'vollbild') (e.target.checked ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => fill());
    else if (c) setze(c, +e.target.checked);
    else if (k && quali.has(k) && e.target.type === 'range') setzeFeld(k, +e.target.value); // teure Werte erst beim Loslassen anwenden
    else if (k) setze(k, +e.target.value);
  });
  el.addEventListener('change', (e) => { const { k } = e.target.dataset; if (k && quali.has(k) && e.target.type === 'range') setze(k, +e.target.value); });
  document.addEventListener('fullscreenchange', () => { if (!el.hidden) fill(); });
  el.addEventListener('pointerdown', (e) => { if (e.target.type === 'range') { clearTimeout(uhr); zeigeSpiel(true); } });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (el.hidden || fest()) return; clearTimeout(uhr); uhr = setTimeout(() => zeigeSpiel(false), 500); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b === durchblick) { durchblick.setAttribute('aria-pressed', String(!fest())); clearTimeout(uhr); zeigeSpiel(fest()); return; }
    if (b.dataset.w) { grafik.setStufe(b.dataset.w); neuZaehlen(); } else if (b.dataset.r) reiter = b.dataset.r;
    else if ('standard' in b.dataset) for (const [k] of PERSOENLICH[reiter]) grafik.setBild(k, STANDARD[k]);
    fill();
  });
  el.querySelector('.me-reiter').addEventListener('keydown', (e) => {
    const l = Object.keys(REITER), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d || !e.target.dataset.r) return;
    reiter = l[(l.indexOf(reiter) + d + l.length) % l.length]; fill(); el.querySelector(`[data-r=${reiter}]`).focus();
  });
  function messen(t) {
    if (el.hidden) { lauf = 0; return; }
    lauf = requestAnimationFrame(messen); if (!seit) { seit = t; start = bilder(); return; }
    if (t - seit >= 500) { wert('fps').textContent = Math.round((bilder() - start) * 1000 / (t - seit)); start = bilder(); seit = t; zahlen(); }
  }
  return menue.bereich({ id: 'grafik', name: 'Grafik', taste: 'F4', el, auf() { fill(); neuZaehlen(); if (!lauf) lauf = requestAnimationFrame(messen); }, zu() { clearTimeout(uhr); durchblick.setAttribute('aria-pressed', 'false'); zeigeSpiel(false); } });
}
